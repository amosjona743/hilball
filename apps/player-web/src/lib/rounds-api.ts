import type { PlaceBetRequest, RoundPublic } from "@hilball/shared-types";
import { API_URL } from "./api";

export type ApiFailure = {
  ok: false;
  status: number;
  error: string;
  message: string;
  stub: boolean;
};

export type ApiSuccess<T> = { ok: true; data: T };

async function parseJson(res: Response): Promise<Record<string, unknown>> {
  return (await res.json().catch(() => ({}))) as Record<string, unknown>;
}

function authHeaders(): HeadersInit {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (typeof window !== "undefined") {
    const token = window.sessionStorage.getItem("hilball_access");
    if (token) headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

export async function fetchCurrentRound(): Promise<RoundPublic | null> {
  const res = await fetch(`${API_URL}/rounds/current`, {
    credentials: "include",
    headers: authHeaders(),
  });
  if (!res.ok) return null;
  const data = await parseJson(res);
  if (!data || typeof data !== "object" || !("id" in data)) return null;
  return data as unknown as RoundPublic;
}

export async function fetchRoundHistory(limit = 20): Promise<RoundPublic[]> {
  const res = await fetch(`${API_URL}/rounds/history?limit=${limit}`, {
    credentials: "include",
    headers: authHeaders(),
  });
  if (!res.ok) return [];
  const data = await res.json().catch(() => []);
  return Array.isArray(data) ? (data as RoundPublic[]) : [];
}

export type PlaceBetResult =
  | ApiSuccess<{ betId: string; stubPreview: false }>
  | (ApiFailure & { stubPreview?: boolean });

/**
 * Place bet via API. Phase 3 stubs return 501 — callers may open a local preview.
 */
export async function placeBetRequest(
  body: PlaceBetRequest,
): Promise<PlaceBetResult> {
  const res = await fetch(`${API_URL}/rounds/bets`, {
    method: "POST",
    credentials: "include",
    headers: authHeaders(),
    body: JSON.stringify(body),
  });
  const data = await parseJson(res);
  if (res.status === 501) {
    return {
      ok: false,
      status: 501,
      error: String(data.error ?? "betting_not_enabled"),
      message: String(
        data.message ?? "Bet placement API stub — local preview available.",
      ),
      stub: true,
    };
  }
  if (!res.ok) {
    return {
      ok: false,
      status: res.status,
      error: String(data.error ?? "place_bet_failed"),
      message: String(data.message ?? `Place bet failed (${res.status})`),
      stub: false,
    };
  }
  const betId = typeof data.id === "string" ? data.id : null;
  if (!betId) {
    return {
      ok: false,
      status: res.status,
      error: "invalid_response",
      message: "Place bet response missing bet id",
      stub: false,
    };
  }
  return { ok: true, data: { betId, stubPreview: false } };
}

export type CashOutResult =
  | ApiSuccess<{ multiplierBp: number; payoutMinor: number; stubPreview: false }>
  | ApiFailure;

export async function cashOutRequest(
  betId: string,
  observedMultiplierBp?: number,
): Promise<CashOutResult> {
  const res = await fetch(`${API_URL}/rounds/bets/${encodeURIComponent(betId)}/cashout`, {
    method: "POST",
    credentials: "include",
    headers: authHeaders(),
    body: JSON.stringify({ observedMultiplierBp }),
  });
  const data = await parseJson(res);
  if (res.status === 501) {
    return {
      ok: false,
      status: 501,
      error: String(data.error ?? "cashout_not_enabled"),
      message: String(
        data.message ?? "Cash-out API stub — local preview available.",
      ),
      stub: true,
    };
  }
  if (!res.ok) {
    return {
      ok: false,
      status: res.status,
      error: String(data.error ?? "cashout_failed"),
      message: String(data.message ?? `Cash out failed (${res.status})`),
      stub: false,
    };
  }
  const multiplierBp = Number(data.multiplierBp);
  const payoutMinor = Number(data.payoutMinor);
  if (!Number.isInteger(multiplierBp) || !Number.isInteger(payoutMinor)) {
    return {
      ok: false,
      status: res.status,
      error: "invalid_response",
      message: "Cash-out response missing integer fields",
      stub: false,
    };
  }
  return {
    ok: true,
    data: { multiplierBp, payoutMinor, stubPreview: false },
  };
}
