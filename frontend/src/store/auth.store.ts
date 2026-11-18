import { create } from "zustand";
import type { AuthStatus, AuthUser } from "../types/auth.types";

export interface AuthStoreState {
  user: AuthUser | null;
  status: AuthStatus;
  setAuth: (user: AuthUser) => void;
  clearAuth: () => void;
}

export const useAuthStore = create<AuthStoreState>((set) => ({
  user: null,
  status: "unknown",

  setAuth: (user) =>
    set({
      user,
      status: "authenticated",
    }),

  clearAuth: () =>
    set({
      user: null,
      status: "guest",
    }),
}));
