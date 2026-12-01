/** Stable idempotency keys for wallet / settlement mutations. */

export function betHoldKey(betId: string): string {
  return `bet:${betId}:hold`;
}

export function betCancelKey(betId: string): string {
  return `bet:${betId}:cancel`;
}

export function betWinKey(betId: string): string {
  return `bet:${betId}:win`;
}

export function betLossKey(betId: string): string {
  return `bet:${betId}:loss`;
}

/** Pre-alignment API keys — still recognized so settlement stays idempotent. */
export function legacyBetWinKey(betId: string): string {
  return `bet_win:${betId}`;
}

export function legacyBetLossKey(betId: string): string {
  return `bet_lose:${betId}`;
}

export function demoTopUpKey(walletId: string, nonce: string): string {
  return `wallet:${walletId}:demo-top-up:${nonce}`;
}

export function roundSettlementKey(roundId: string): string {
  return `round:${roundId}:settlement`;
}
