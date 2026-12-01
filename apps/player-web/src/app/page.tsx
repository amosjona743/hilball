import Link from "next/link";
import { tokens } from "@hilball/ui";

const ctaPrimary = {
  padding: "0.9rem 1.3rem",
  borderRadius: 10,
  border: "1px solid rgba(212, 175, 55, 0.75)",
  background: "linear-gradient(180deg, #f0d978 0%, var(--hb-gold) 48%, #b8922a 100%)",
  color: "#120e05",
  fontFamily: "var(--hb-font-display)",
  fontWeight: 700,
  letterSpacing: "0.06em",
  textTransform: "uppercase" as const,
  boxShadow: "inset 0 1px 0 rgba(255,255,255,0.4), 0 8px 18px rgba(154,123,34,0.28)",
};

const ctaGhost = {
  padding: "0.9rem 1.3rem",
  borderRadius: 10,
  border: "1px solid rgba(212, 175, 55, 0.34)",
  background: "linear-gradient(165deg, rgba(24,30,42,0.9), rgba(10,14,22,0.95))",
  color: tokens.color.gold,
  fontFamily: "var(--hb-font-display)",
  fontWeight: 700,
  letterSpacing: "0.06em",
  boxShadow: "inset 0 1px 0 rgba(255,245,220,0.06)",
};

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
      <div
        style={{
          textAlign: "center",
          maxWidth: 560,
          animation: "hb-fade-up 500ms ease-out both",
          padding: "2rem 1.5rem",
          borderRadius: 18,
          border: "1px solid rgba(212, 175, 55, 0.3)",
          background:
            "linear-gradient(165deg, rgba(24,30,42,0.92) 0%, rgba(8,11,16,0.96) 100%)",
          boxShadow: "0 24px 48px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,245,220,0.07)",
        }}
      >
        <p
          style={{
            fontFamily: "var(--hb-font-display)",
            letterSpacing: "0.3em",
            marginBottom: "0.85rem",
            fontWeight: 700,
            fontSize: "1.2rem",
            background: "linear-gradient(180deg, #f4e3a1 0%, #d4af37 55%, #9a7b22 100%)",
            WebkitBackgroundClip: "text",
            backgroundClip: "text",
            WebkitTextFillColor: "transparent",
          }}
        >
          {tokens.brand.name}
        </p>
        <h1
          style={{
            fontFamily: "var(--hb-font-display)",
            fontSize: "clamp(2rem, 5vw, 2.75rem)",
            margin: "0 0 0.85rem",
            fontWeight: 500,
            letterSpacing: "0.02em",
          }}
        >
          {tokens.brand.slogan}
        </h1>
        <p style={{ opacity: 0.8, margin: "0 0 1.85rem", lineHeight: 1.5 }}>
          FREE DEMO with isolated virtual credits is ready. Real-money wagering stays disabled until
          licences and certifications are complete.
        </p>
        <div style={{ display: "flex", gap: "0.75rem", justifyContent: "center", flexWrap: "wrap" }}>
          <Link href="/play" style={ctaPrimary}>
            Play FREE DEMO
          </Link>
          <Link href="/register" style={ctaGhost}>
            Create account
          </Link>
          <Link href="/login" style={ctaGhost}>
            Sign in
          </Link>
          <Link href="/history" style={ctaGhost}>
            History
          </Link>
          <Link href="/responsible-gaming" style={ctaGhost}>
            Responsible gaming
          </Link>
        </div>
      </div>
    </main>
  );
}
