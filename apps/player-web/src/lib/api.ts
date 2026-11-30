import { getAccessToken } from "./session";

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
  error?: string;
};

export type WalletPublic = {
  walletId: string;
  mode: "DEMO";
  currency: string;
  availableMinor: number;
  heldMinor: number;
  creditKind: "VIRTUAL_DEMO";
  realMoneyEnabled: false;
};

export type BetPublic = {
  id: string;
  roundId: string;
  panelIndex: number;
  stakeMinor: number;
  status: string;
  autoCashOutBp: number | null;
  cashOut: { multiplierBp: number; payoutMinor: number; createdAt: string } | null;
  createdAt: string;
  walletMode: "DEMO";
};

export type RoundPublic = {
  id: string;
  status: string;
  crashMultiplierBp: number | null;
  mathConfigVersion: string;
  bettingOpenedAt: string | null;
  startedAt: string | null;
  crashedAt: string | null;
  createdAt: string;
};

async function parseJson<T>(res: Response): Promise<T> {
  const data = (await res.json().catch(() => ({}))) as T & ApiError;
  if (!res.ok) {
    const details = data.errors?.join("; ");
    throw new Error(details || data.message || data.error || `Request failed (${res.status})`);
  }
  return data;
}

export async function apiPost<T>(path: string, body: unknown, auth = false): Promise<T> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (auth) {
    const token = getAccessToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }
  const res = await fetch(`${API_URL}${path}`, {
    method: "POST",
    headers,
    credentials: "include",
    body: JSON.stringify(body),
  });
  return parseJson<T>(res);
}

export async function apiGet<T>(path: string, auth = false): Promise<T> {
  const headers: Record<string, string> = {};
  if (auth) {
    const token = getAccessToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }
  const res = await fetch(`${API_URL}${path}`, {
    method: "GET",
    headers,
    credentials: "include",
  });
  return parseJson<T>(res);
}

export function wsSyncUrl(accessToken: string): string {
  const base = API_URL.replace(/^http/, "ws");
  const url = new URL(`${base}/rounds/sync`);
  url.searchParams.set("access_token", accessToken);
  return url.toString();
}

export { API_URL };
