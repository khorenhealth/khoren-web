import { create } from "zustand";
import { persist } from "zustand/middleware";

export const AUTH_STORAGE_KEY = "khoren.auth";

export type AuthUser = {
  id: number;
  name: string;
  email: string;
  email_verified_at: string | null;
};

type AuthSession = {
  token: string;
  user: AuthUser;
  completed_steps?: number[];
};

type AuthState = {
  token: string | null;
  user: AuthUser | null;
  completed_steps: number[];
  setSession: (session: AuthSession) => void;
  clearSession: () => void;
};

type PersistedAuth = {
  token: string | null;
  user: AuthUser | null;
  completed_steps: number[];
};

function writePersistedAuth(session: PersistedAuth | null) {
  if (typeof window === "undefined") return;

  if (!session?.token) {
    window.localStorage.removeItem(AUTH_STORAGE_KEY);
    return;
  }

  window.localStorage.setItem(
    AUTH_STORAGE_KEY,
    JSON.stringify({
      state: {
        token: session.token,
        user: session.user,
        completed_steps: session.completed_steps,
      },
      version: 0,
    }),
  );
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      token: null,
      user: null,
      completed_steps: [],
      setSession: ({ token, user, completed_steps }) => {
        const session = {
          token,
          user: user ?? null,
          completed_steps: completed_steps ?? [],
        };
        set(session);
        writePersistedAuth(session);
      },
      clearSession: () => {
        set({ token: null, user: null, completed_steps: [] });
        writePersistedAuth(null);
      },
    }),
    {
      name: AUTH_STORAGE_KEY,
      skipHydration: true,
      partialize: (state) => ({
        token: state.token,
        user: state.user,
        completed_steps: state.completed_steps,
      }),
      merge: (persisted, current) => {
        const stored = (persisted ?? {}) as Partial<PersistedAuth>;
        if (current.token && !stored.token) return current;

        return {
          ...current,
          token: stored.token ?? current.token,
          user: stored.user ?? current.user,
          completed_steps: stored.completed_steps ?? current.completed_steps,
        };
      },
    },
  ),
);
