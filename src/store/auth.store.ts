import { create } from "zustand";

import type {
  AuthUser,
  LoginCredentials,
  RegisterCredentials,
} from "@/types/auth.type";

import {
  login,
  register,
  logout,
  refresh,
} from "@/api/auth.api";

import { fetchCurrentUser } from "@/api/user.api";

interface AuthState {
  user: AuthUser | null;
  accessToken: string | null;

  isAuthenticated: boolean;
  isLoading: boolean;
  initialized: boolean;

  login: (credentials: LoginCredentials) => Promise<void>;
  register: (credentials: RegisterCredentials) => Promise<void>;
  logout: () => Promise<void>;

  initialize: () => Promise<void>;

  updateUser: (partial: Partial<AuthUser>) => void;
  setAccessToken: (token: string) => void;
  clearAuth: () => void;
}

let initializationPromise: Promise<void> | null = null;

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  accessToken: null,

  isAuthenticated: false,
  isLoading: false,
  initialized: false,

  // ==================== LOGIN ====================

  login: async (credentials) => {
    set({ isLoading: true });

    try {
      const response = await login(credentials);

      set({
        user: response.user,
        accessToken: response.access_token,
        isAuthenticated: true,
        initialized: true,
      });
    } finally {
      set({ isLoading: false });
    }
  },

  // ==================== REGISTER ====================

  register: async (credentials) => {
    set({ isLoading: true });

    try {
      await register(credentials);
    } finally {
      set({ isLoading: false });
    }
  },

  // ==================== LOGOUT ====================

  logout: async () => {
    set({ isLoading: true });

    try {
      await logout();
    } finally {
      set({
        user: null,
        accessToken: null,
        isAuthenticated: false,
        initialized: true,
        isLoading: false,
      });
    }
  },

  // ==================== INITIALIZE ====================

  initialize: async () => {
    if (get().initialized) return;

    if (initializationPromise) {
      return initializationPromise;
    }

    initializationPromise = (async () => {
      set({ isLoading: true });

      try {
        const response = await refresh();

        set({
          accessToken: response.access_token,
        });

        const user = await fetchCurrentUser();

        set({
          user,
          isAuthenticated: true,
        });
      } catch {
        set({
          user: null,
          accessToken: null,
          isAuthenticated: false,
        });
      } finally {
        set({
          isLoading: false,
          initialized: true,
        });
      }
    })();

    try {
      await initializationPromise;
    } finally {
      initializationPromise = null;
    }
  },

  // ==================== USER ====================

  updateUser: (partial) => {
    set((state) => ({
      user: state.user ? { ...state.user, ...partial } : null,
    }));
  },

  // ==================== TOKEN ====================

  setAccessToken: (token) => {
    set({ accessToken: token });
  },

  // ==================== CLEAR AUTH ====================

  clearAuth: () => {
    set({
      user: null,
      accessToken: null,
      isAuthenticated: false,
    });
  },
}));
