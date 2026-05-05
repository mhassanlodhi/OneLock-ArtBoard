import { create } from "zustand";
import type { AuthUser } from "../types/user";
import { setAuthToken } from "../api/http";

const STORAGE_KEY = "cge_token";

type AuthState = {
  token: string | null;
  user: AuthUser | null;
  hydrated: boolean;
  setAuth: (token: string, user: AuthUser) => void;
  setUser: (user: AuthUser) => void;
  logout: () => void;
  hydrate: () => void;
};

export const useAuthStore = create<AuthState>((set) => ({
  token: null,
  user: null,
  hydrated: false,
  setAuth: (token, user) => {
    localStorage.setItem(STORAGE_KEY, token);
    setAuthToken(token);
    set({ token, user, hydrated: true });
  },
  setUser: (user) => set({ user }),
  logout: () => {
    localStorage.removeItem(STORAGE_KEY);
    setAuthToken(null);
    set({ token: null, user: null, hydrated: true });
  },
  hydrate: () => {
    const token = localStorage.getItem(STORAGE_KEY);
    if (token) {
      setAuthToken(token);
      set({ token, hydrated: true });
    } else {
      setAuthToken(null);
      set({ token: null, hydrated: true });
    }
  },
}));
