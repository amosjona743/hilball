"use client";

/**
 * Strict Canvas 1:1 play surface.
 * Embeds the uploaded HTML Canvas implementation byte-for-byte — no Three.js / R3F.
 * Virtual credits only; no WebSocket / real-money backend in this PR.
 */
export function PlayScreen() {
  return (
    <iframe
      src="/hilball-reference.html"
      title="HILBALL play (Canvas 1:1)"
      style={{
        border: 0,
        width: "100vw",
        height: "100vh",
        display: "block",
        background: "#101217",
      }}
      allow="autoplay"
    />
  );
}
