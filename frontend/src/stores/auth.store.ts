import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { AuthenticationResponse, LoginRequest, RegisterRequest, User } from "@/features/auth/auth.types";
import { authService } from "@/services/auth.service";

interface AuthState {
  user: User | null;
  token: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
  setSession: (response: AuthenticationResponse) => void;
  login: (data: LoginRequest) => Promise<void>;
  googleLogin: (credential: string) => Promise<void>;
  register: (data: RegisterRequest) => Promise<void>;
  logout: () => void;
}

const getSessionState = (response: AuthenticationResponse) => {
  const { token, userId, firstName, lastName, email } = response;
  return {
    token,
    refreshToken: response.refreshToken,
    user: { userId, firstName, lastName, email },
    isAuthenticated: true,
  };
};

export const useAuthStore = create<AuthState>()(persist((set) => ({
  user: null,
  token: null,
  refreshToken: null,
  isAuthenticated: false,
  setSession: (response) => set(getSessionState(response)),
  login: async (data) => {
    set(getSessionState(await authService.login(data)));
  },
  googleLogin: async (credential) => {
    set(getSessionState(await authService.googleLogin(credential)));
  },
  register: async (data) => {
    set(getSessionState(await authService.register(data)));
  },
  logout: () => set({ user: null, token: null, refreshToken: null, isAuthenticated: false }),
}), {
  name: "fintrellis-auth",
  storage: createJSONStorage(() => localStorage),
  partialize: ({ user, token, refreshToken, isAuthenticated }) => ({ user, token, refreshToken, isAuthenticated }),
}));
