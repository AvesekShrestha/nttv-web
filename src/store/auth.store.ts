import { create } from "zustand";

import type {
  AuthUser,
  LoginCredentials,
  RegisterCredentials,
} from "../types/auth.type";

import { authService } from "../api/auth.api";
import { fetchCurrentUser } from "@/api/user.api";
import { refreshAccessToken } from "@/lib/axios";
import { getErrorCode } from "@/lib/errors";
import { queryClient } from "@/lib/queryClient";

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

  setAccessToken: (token: string) => void;
  clearAuth: () => void;
}

let initializationPromise: Promise<void> | null = null;

/**
 * Uses the httpOnly refresh-token cookie to obtain a fresh access token and
 * loads the current user. Throws if there is no valid session.
 */
async function restoreSession(): Promise<AuthUser> {
  await refreshAccessToken();
  return fetchCurrentUser();
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  accessToken: null,

  isAuthenticated: false,
  isLoading: false,
  initialized: false,

  login: async (credentials) => {
    set({ isLoading: true });

    try {
      try {
        const response = await authService.login(credentials);

        set({
          user: response.user,
          accessToken: response.access_token,
          isAuthenticated: true,
          initialized: true,
        });
      } catch (error) {
        // The auth service allows a single active session per user. If this
        // browser still holds a valid refresh cookie, resume that session
        // instead of failing.
        if (getErrorCode(error) !== "ALREADY_LOGGED_IN") throw error;

        let user: AuthUser;
        try {
          user = await restoreSession();
        } catch {
          set({ accessToken: null });
          throw error;
        }

        if (user.email.toLowerCase() !== credentials.email.trim().toLowerCase()) {
          set({ accessToken: null });
          throw error;
        }

        set({ user, isAuthenticated: true, initialized: true });
      }
    } finally {
      set({ isLoading: false });
    }
  },

  register: async (credentials) => {
    set({ isLoading: true });

    try {
      await authService.register(credentials);
    } finally {
      set({ isLoading: false });
    }
  },

  logout: async () => {
    try {
      if (get().accessToken) {
        await authService.logout();
      }
    } catch {
      // Even if the server call fails, clear the local session.
    } finally {
      set({
        user: null,
        accessToken: null,
        isAuthenticated: false,
        initialized: true,
      });
      queryClient.clear();
    }
  },

  initialize: async () => {
    if (get().initialized) return;

    if (initializationPromise) {
      return initializationPromise;
    }

    initializationPromise = (async () => {
      set({ isLoading: true });

      try {
        const user = await restoreSession();

        set({
          user,
          isAuthenticated: true,
        });
      } catch {
        // No valid session: the user simply needs to log in.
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

  setAccessToken: (token) => {
    set({ accessToken: token });
  },

  clearAuth: () => {
    set({
      user: null,
      accessToken: null,
      isAuthenticated: false,
    });
    queryClient.clear();
  },
}));
