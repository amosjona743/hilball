const ACCESS_KEY = "hilball_access_token";
const REFRESH_KEY = "hilball_refresh_token";
const USER_KEY = "hilball_user";

/** Keys also used by Phase 5–6 PlayScreen (sessionStorage). */
const LEGACY_ACCESS = "hilball_access";
const LEGACY_DISPLAY = "hilball_display_name";

export type StoredUser = {
  id: string;
  email: string;
  displayName: string | null;
  isDemoAccount: boolean;
};

export function saveSession(input: {
  accessToken: string;
  refreshToken: string;
  user: StoredUser;
}): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(ACCESS_KEY, input.accessToken);
  window.localStorage.setItem(REFRESH_KEY, input.refreshToken);
  window.localStorage.setItem(USER_KEY, JSON.stringify(input.user));
  // Keep Phase 5–6 PlayScreen auth headers working.
  window.sessionStorage.setItem(LEGACY_ACCESS, input.accessToken);
  window.sessionStorage.setItem(
    LEGACY_DISPLAY,
    input.user.displayName || input.user.email,
  );
}

export function clearSession(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(ACCESS_KEY);
  window.localStorage.removeItem(REFRESH_KEY);
  window.localStorage.removeItem(USER_KEY);
  window.sessionStorage.removeItem(LEGACY_ACCESS);
  window.sessionStorage.removeItem(LEGACY_DISPLAY);
}

export function getAccessToken(): string | null {
  if (typeof window === "undefined") return null;
  return (
    window.localStorage.getItem(ACCESS_KEY) ??
    window.sessionStorage.getItem(LEGACY_ACCESS)
  );
}

export function getStoredUser(): StoredUser | null {
  if (typeof window === "undefined") return null;
  const raw = window.localStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as StoredUser;
  } catch {
    return null;
  }
}
