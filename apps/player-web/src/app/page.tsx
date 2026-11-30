import Link from "next/link";
import { tokens } from "@hilball/ui";

export default function HomePage() {
  return (
    <main
      style={{
        minHeight: "100vh",
        display: "grid",
        placeItems: "center",
        padding: "2rem",
      }}
    >
      <div style={{ textAlign: "center", maxWidth: 560, animation: "hb-fade-up 500ms ease-out both" }}>
        <p
          style={{
            fontFamily: "var(--hb-font-display)",
            letterSpacing: "0.28em",
            color: tokens.color.gold,
            marginBottom: "0.75rem",
            fontWeight: 700,
            fontSize: "1.1rem",
          }}
        >
          {tokens.brand.name}
        </p>
        <h1
          style={{
            fontFamily: "var(--hb-font-display)",
            fontSize: "clamp(2rem, 5vw, 2.75rem)",
            margin: "0 0 0.75rem",
            fontWeight: 500,
          }}
        >
          {tokens.brand.slogan}
        </h1>
        <p style={{ opacity: 0.8, margin: "0 0 1.75rem" }}>
          FREE DEMO with isolated virtual credits is ready. Real-money wagering stays disabled until
          licences and certifications are complete.
        </p>
        <div style={{ display: "flex", gap: "0.75rem", justifyContent: "center", flexWrap: "wrap" }}>
          <Link
            href="/play"
            style={{
              padding: "0.85rem 1.25rem",
              borderRadius: 8,
              border: "1px solid var(--hb-gold)",
              background: "linear-gradient(180deg, #e0c15a 0%, var(--hb-gold) 100%)",
              color: "#120e05",
              fontFamily: "var(--hb-font-display)",
              fontWeight: 700,
              letterSpacing: "0.04em",
            }}
          >
            Play FREE DEMO
          </Link>
          <Link
            href="/register"
            style={{
              padding: "0.85rem 1.25rem",
              borderRadius: 8,
              border: "1px solid var(--hb-border)",
              background: "transparent",
              color: tokens.color.gold,
              fontFamily: "var(--hb-font-display)",
              fontWeight: 700,
              letterSpacing: "0.04em",
            }}
          >
            Create account
          </Link>
          <Link
            href="/login"
            style={{
              padding: "0.85rem 1.25rem",
              borderRadius: 8,
              border: "1px solid var(--hb-border)",
              background: "transparent",
              color: tokens.color.gold,
              fontFamily: "var(--hb-font-display)",
              fontWeight: 700,
              letterSpacing: "0.04em",
            }}
          >
            Sign in
          </Link>
          <Link
            href="/history"
            style={{
              padding: "0.85rem 1.25rem",
              borderRadius: 8,
              border: "1px solid var(--hb-border)",
              background: "transparent",
              color: tokens.color.gold,
              fontFamily: "var(--hb-font-display)",
              fontWeight: 700,
              letterSpacing: "0.04em",
            }}
          >
            History
          </Link>
          <Link
            href="/responsible-gaming"
            style={{
              padding: "0.85rem 1.25rem",
              borderRadius: 8,
              border: "1px solid var(--hb-border)",
              background: "transparent",
              color: tokens.color.gold,
              fontFamily: "var(--hb-font-display)",
              fontWeight: 700,
              letterSpacing: "0.04em",
            }}
          >
            Responsible gaming
          </Link>
        </div>
      </div>
    </main>
  );
}
