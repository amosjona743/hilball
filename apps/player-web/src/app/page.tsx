import Link from "next/link";
import { tokens } from "@hilball/ui";

export default function HomePage() {
  return (
    <main
      style={{
        minHeight: "100vh",
        display: "grid",
        placeItems: "center",
        padding: "1.5rem",
        background:
          "radial-gradient(ellipse 70% 45% at 50% 0%, rgba(245,196,81,0.12), transparent 60%), var(--hb-bg)",
      }}
    >
      <div style={{ textAlign: "center", maxWidth: 480, animation: "hb-fade-up 420ms ease-out both" }}>
        <p
          style={{
            fontFamily: "var(--hb-font-display)",
            fontSize: "clamp(2.2rem, 8vw, 3.2rem)",
            fontWeight: 800,
            letterSpacing: "0.06em",
            color: tokens.color.accent,
            margin: "0 0 0.5rem",
          }}
        >
          {tokens.brand.name}
        </p>
        <h1
          style={{
            fontFamily: "var(--hb-font-display)",
            fontSize: "clamp(1.15rem, 3.5vw, 1.45rem)",
            fontWeight: 600,
            margin: "0 0 0.85rem",
          }}
        >
          {tokens.brand.slogan}
        </h1>
        <p style={{ color: "var(--hb-muted)", margin: "0 0 1.5rem", lineHeight: 1.5 }}>
          Professional player platform with the approved Canvas arena. FREE DEMO uses isolated virtual credits.
          Real-money wagering stays unavailable.
        </p>
        <div style={{ display: "flex", gap: "0.6rem", justifyContent: "center", flexWrap: "wrap" }}>
          <Link
            href="/play"
            style={{
              padding: "0.85rem 1.2rem",
              borderRadius: 8,
              background: "var(--hb-accent)",
              color: "#1a1406",
              fontWeight: 700,
            }}
          >
            Play FREE DEMO
          </Link>
          <Link
            href="/login"
            style={{
              padding: "0.85rem 1.2rem",
              borderRadius: 8,
              background: "var(--hb-secondary)",
              border: "1px solid var(--hb-border)",
              color: "var(--hb-text)",
              fontWeight: 600,
            }}
          >
            Sign in
          </Link>
          <Link
            href="/how-to-play"
            style={{
              padding: "0.85rem 1.2rem",
              borderRadius: 8,
              background: "transparent",
              border: "1px solid var(--hb-border)",
              color: "var(--hb-muted)",
              fontWeight: 600,
            }}
          >
            How to play
          </Link>
        </div>
      </div>
    </main>
  );
}
