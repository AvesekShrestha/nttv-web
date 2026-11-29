import { create } from "zustand";

export interface Toast {
  id: string;
  title: string;
  message?: string;
  /** Optional in-app route to open when the toast is clicked. */
  href?: string;
  variant?: "info" | "success" | "error";
}

interface ToastState {
  toasts: Toast[];
  push: (toast: Omit<Toast, "id">) => void;
  dismiss: (id: string) => void;
}

const TOAST_DURATION_MS = 6000;
const MAX_TOASTS = 4;

export const useToastStore = create<ToastState>((set, get) => ({
  toasts: [],

  push: (toast) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    set((state) => ({
      toasts: [...state.toasts, { ...toast, id }].slice(-MAX_TOASTS),
    }));
    window.setTimeout(() => get().dismiss(id), TOAST_DURATION_MS);
  },

  dismiss: (id) => {
    set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) }));
  },
}));
