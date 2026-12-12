import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { AuthenticationResponse, LoginRequest, RegisterRequest, User } from "@/features/auth/auth.types";
import { authService } from "@/services/auth.service";

interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  login: (data: LoginRequest) => Promise<void>;
  register: (data: RegisterRequest) => Promise<void>;
  logout: () => void;
}

const setSession = (response: AuthenticationResponse, set: (state: Partial<AuthState>) => void) => {
  const { token, userId, firstName, lastName, email } = response;
  set({ token, user: { userId, firstName, lastName, email }, isAuthenticated: true });
};

export const useAuthStore = create<AuthState>()(persist((set) => ({
  user: null,
  token: null,
  isAuthenticated: false,
  login: async (data) => setSession(await authService.login(data), set),
  register: async (data) => setSession(await authService.register(data), set),
  logout: () => set({ user: null, token: null, isAuthenticated: false }),
}), {
  name: "fintrellis-auth",
  storage: createJSONStorage(() => localStorage),
  partialize: ({ user, token, isAuthenticated }) => ({ user, token, isAuthenticated }),
}));
