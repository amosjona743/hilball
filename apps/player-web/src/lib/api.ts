const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

export type AuthResponse = {
  user: {
    id: string;
    email: string;
    displayName: string | null;
    isDemoAccount: boolean;
  };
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

export async function apiPost<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify(body),
  });

  const data = (await res.json().catch(() => ({}))) as T & ApiError;
  if (!res.ok) {
    const details = data.errors?.join("; ");
    throw new Error(details || data.message || `Request failed (${res.status})`);
  }
  return data;
}

export { API_URL };
