const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

export type AdminPermission =
  | "rounds:read"
  | "rounds:pause"
  | "finance:read"
  | "compliance:read"
  | "compliance:write"
  | "admins:manage"
  | "users:read"
  | "kyc:read"
  | "kyc:write"
  | "records:read"
  | "support:read"
  | "support:write"
  | "audit:read"
  | "settings:read"
  | "settings:write"
  | "health:read";

export type AdminRole =
  | "SUPER_ADMIN"
  | "OPERATIONS"
  | "FINANCE_READ"
  | "COMPLIANCE"
  | "SUPPORT_READ";

export type PublicAdmin = {
  id: string;
  email: string;
  displayName: string | null;
  role: AdminRole;
  permissions: AdminPermission[];
  createdAt: string;
};

export type AdminAuthResponse = {
  admin: PublicAdmin;
  tokens: {
    accessToken: string;
    refreshToken: string;
    accessTokenExpiresAt: string;
    tokenType: "Bearer";
  };
};

export type ApiError = {
  message?: string;
  errors?: string[];
  statusCode?: number;
};

const TOKEN_KEY = "hilball_admin_access";

export function getStoredAdminToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(TOKEN_KEY);
}

export function storeAdminToken(token: string | null): void {
  if (typeof window === "undefined") return;
  if (!token) {
    window.localStorage.removeItem(TOKEN_KEY);
    return;
  }
  window.localStorage.setItem(TOKEN_KEY, token);
}

export async function apiRequest<T>(
  path: string,
  init: RequestInit = {},
  token?: string | null,
): Promise<T> {
  const headers = new Headers(init.headers);
  if (!headers.has("Content-Type") && init.body) {
    headers.set("Content-Type", "application/json");
  }
  const access = token === undefined ? getStoredAdminToken() : token;
  if (access) {
    headers.set("Authorization", `Bearer ${access}`);
  }

  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    headers,
    credentials: "include",
  });

  const data = (await res.json().catch(() => ({}))) as T & ApiError;
  if (!res.ok) {
    const details = data.errors?.join("; ");
    throw new Error(details || data.message || `Request failed (${res.status})`);
  }
  return data;
}

export { API_URL };
