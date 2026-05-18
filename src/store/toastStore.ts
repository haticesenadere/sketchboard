import { create } from "zustand";

export type ToastType = "success" | "error" | "info" | "warning";

export interface Toast {
  id: string;
  message: string;
  type: ToastType;
  duration?: number;
}

interface ToastState {
  toasts: Toast[];
  addToast: (message: string, type: ToastType, duration?: number) => void;
  removeToast: (id: string) => void;
  clearToasts: () => void;
}

let toastId = 0;

// Track auto-dismiss timers so manual removeToast/clearToasts can cancel
// them. Without this, pending setTimeout callbacks fire after the toast is
// already gone and trigger redundant store updates (Bug TS-1).
const dismissTimers = new Map<string, ReturnType<typeof setTimeout>>();

function cancelTimer(id: string) {
  const timer = dismissTimers.get(id);
  if (timer !== undefined) {
    clearTimeout(timer);
    dismissTimers.delete(id);
  }
}

export const useToastStore = create<ToastState>((set) => ({
  toasts: [],

  addToast: (message, type, duration = 3000) => {
    const id = `toast-${toastId++}`;
    set((state) => {
      // Cap to last 4 toasts (oldest dropped) so the screen never floods.
      const next = [...state.toasts, { id, message, type, duration }];
      if (next.length > 4) {
        // The dropped toast also needs its timer cancelled.
        for (const dropped of next.slice(0, next.length - 4)) {
          cancelTimer(dropped.id);
        }
        return { toasts: next.slice(next.length - 4) };
      }
      return { toasts: next };
    });

    if (duration > 0) {
      const timer = setTimeout(() => {
        dismissTimers.delete(id);
        set((state) => ({
          toasts: state.toasts.filter((t) => t.id !== id),
        }));
      }, duration);
      dismissTimers.set(id, timer);
    }
  },

  removeToast: (id) => {
    cancelTimer(id);
    set((state) => ({
      toasts: state.toasts.filter((t) => t.id !== id),
    }));
  },

  clearToasts: () => {
    for (const timer of dismissTimers.values()) clearTimeout(timer);
    dismissTimers.clear();
    set({ toasts: [] });
  },
}));
