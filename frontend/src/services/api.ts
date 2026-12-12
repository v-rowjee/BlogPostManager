import type { AuthenticationResponse } from "@/features/auth/auth.types";
import { useAuthStore } from "@/stores/auth.store";

const API_BASE_URL = (import.meta.env.VITE_API_URL ?? "").replace(/\/$/, "");

interface RequestOptions extends RequestInit {
  token?: string | null;
}

export class ApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

let refreshInFlight: Promise<string> | null = null;

const getErrorMessage = async (response: Response) => {
  const body = await response.json().catch(() => null) as {
    message?: string;
    title?: string;
    errors?: Record<string, string[]>;
  } | null;
  const validation = body?.errors
    ? Object.values(body.errors).flat().join(" ")
    : undefined;

  return body?.message ?? validation ?? body?.title ?? `Request failed (${response.status})`;
};

const sendRequest = (
  path: string,
  init: RequestInit,
  token: string | null | undefined,
  headers?: HeadersInit,
) => {
  const requestHeaders = new Headers();
  if (init.body) requestHeaders.set("Content-Type", "application/json");
  if (token) requestHeaders.set("Authorization", `Bearer ${token}`);
  new Headers(headers).forEach((value, name) => requestHeaders.set(name, value));

  return fetch(`${API_BASE_URL}/api${path}`, {
    ...init,
    headers: requestHeaders,
  });
};

const refreshAccessToken = async () => {
  if (refreshInFlight) return refreshInFlight;

  const pending = (async () => {
    const { user, refreshToken, logout, setSession } = useAuthStore.getState();
    if (!user || !refreshToken) {
      logout();
      throw new Error("Your session expired. Please sign in again.");
    }

    const response = await fetch(`${API_BASE_URL}/api/Auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId: user.userId, refreshToken }),
    });

    if (response.status === 401) {
      logout();
      throw new Error("Your session expired. Please sign in again.");
    }
    if (!response.ok) {
      throw new Error(await getErrorMessage(response));
    }

    const session = await response.json() as AuthenticationResponse;
    setSession(session);
    return session.token;
  })();
  refreshInFlight = pending;
  try {
    return await pending;
  } finally {
    if (refreshInFlight === pending) refreshInFlight = null;
  }
};

const parseResponse = async <T>(response: Response): Promise<T> => {
  if (!response.ok) {
    throw new ApiError(await getErrorMessage(response), response.status);
  }
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
};

export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const { token, headers, ...init } = options;
  const response = await sendRequest(path, init, token, headers);

  if (response.status !== 401 || !token) {
    return parseResponse<T>(response);
  }

  const latestToken = useAuthStore.getState().token;
  const retryToken = latestToken && latestToken !== token
    ? latestToken
    : await refreshAccessToken();
  const retryResponse = await sendRequest(path, init, retryToken, headers);

  return parseResponse<T>(retryResponse);
}
