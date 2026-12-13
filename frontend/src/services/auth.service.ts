import type {
  AuthenticationResponse,
  LoginRequest,
  RegisterRequest,
  CurrentUser,
} from "@/features/auth/auth.types";
import { apiRequest } from "@/services/api";

export const authService = {
  register: (data: RegisterRequest) =>
    apiRequest<AuthenticationResponse>("/auth/register", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  login: (data: LoginRequest) =>
    apiRequest<AuthenticationResponse>("/auth/login", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  googleLogin: (credential: string) =>
    apiRequest<AuthenticationResponse>("/auth/google", {
      method: "POST",
      body: JSON.stringify({ credential }),
    }),
  getCurrentUser: (token: string) => apiRequest<CurrentUser>("/Auth/me", { token }),
};
