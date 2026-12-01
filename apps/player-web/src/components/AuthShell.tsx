import type { CSSProperties, ReactNode } from "react";
import { tokens } from "@hilball/ui";
import Link from "next/link";

export function AuthShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  return (
    <main
      style={{
        minHeight: "100vh",
        display: "grid",
        placeItems: "center",
        padding: "1.5rem",
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: 420,
          animation: "hb-fade-up 420ms ease-out both",
        }}
      >
        <div style={{ textAlign: "center", marginBottom: "1.75rem" }}>
          <Link
            href="/"
            style={{
              fontFamily: "var(--hb-font-display)",
              letterSpacing: "0.28em",
              color: tokens.color.gold,
              fontSize: "1.4rem",
              fontWeight: 700,
              background: "linear-gradient(180deg, #f4e3a1 0%, #d4af37 55%, #9a7b22 100%)",
              WebkitBackgroundClip: "text",
              backgroundClip: "text",
              WebkitTextFillColor: "transparent",
            }}
          >
            {tokens.brand.name}
          </Link>
          <h1
            style={{
              fontFamily: "var(--hb-font-display)",
              fontSize: "1.7rem",
              margin: "0.95rem 0 0.45rem",
              fontWeight: 500,
              letterSpacing: "0.04em",
            }}
          >
            {title}
          </h1>
          <p style={{ margin: 0, color: "var(--hb-muted)", fontSize: "0.95rem" }}>{subtitle}</p>
        </div>
        <div
          style={{
            background:
              "linear-gradient(165deg, rgba(24,30,42,0.98) 0%, rgba(10,14,22,0.98) 55%, rgba(12,16,24,0.96) 100%)",
            border: "1px solid rgba(212, 175, 55, 0.34)",
            borderRadius: "calc(var(--hb-radius) + 2px)",
            padding: "1.45rem",
            boxShadow:
              "0 18px 40px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,245,220,0.08)",
            animation: "hb-glow 4.5s ease-in-out infinite",
          }}
        >
          {children}
        </div>
        <p
          style={{
            marginTop: "1rem",
            textAlign: "center",
            fontSize: "0.8rem",
            color: "var(--hb-muted)",
          }}
        >
          Demo accounts only — real-money wagering is disabled.
        </p>
      </div>
    </main>
  );
}

export const fieldStyle: CSSProperties = {
  width: "100%",
  padding: "0.8rem 0.9rem",
  borderRadius: 9,
  border: "1px solid rgba(212, 175, 55, 0.28)",
  background: "linear-gradient(180deg, rgba(16,21,30,0.9), rgba(6,9,14,0.95))",
  boxShadow: "inset 0 2px 6px rgba(0,0,0,0.4)",
  color: "var(--hb-text)",
  fontFamily: "var(--hb-font-body)",
  fontSize: "1rem",
};

export const labelStyle: CSSProperties = {
  display: "block",
  marginBottom: "0.35rem",
  fontSize: "0.78rem",
  letterSpacing: "0.08em",
  textTransform: "uppercase",
  color: "var(--hb-muted)",
};

export const buttonStyle: CSSProperties = {
  width: "100%",
  padding: "0.9rem 1rem",
  borderRadius: 10,
  border: "1px solid rgba(212, 175, 55, 0.75)",
  background: "linear-gradient(180deg, #f0d978 0%, var(--hb-gold) 48%, #b8922a 100%)",
  color: "#120e05",
  fontFamily: "var(--hb-font-display)",
  fontWeight: 700,
  letterSpacing: "0.08em",
  textTransform: "uppercase",
  cursor: "pointer",
  fontSize: "0.92rem",
  boxShadow: "inset 0 1px 0 rgba(255,255,255,0.4), 0 8px 18px rgba(154,123,34,0.28)",
};
