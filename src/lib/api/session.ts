import { AUTH_STORAGE_KEY, useAuthStore } from "@/stores/auth";

function readPersistedToken() {
  if (typeof window === "undefined") return null;

  try {
    const raw = window.localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;

    const parsed = JSON.parse(raw) as { state?: { token?: unknown } };
    return typeof parsed.state?.token === "string" ? parsed.state.token : null;
  } catch {
    return null;
  }
}

export function getAccessToken() {
  const token = useAuthStore.getState().token;
  if (token || useAuthStore.persist.hasHydrated()) return token;
  return readPersistedToken();
}

export function clearAccessToken() {
  useAuthStore.getState().clearSession();
}
