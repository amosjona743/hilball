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
              fontSize: "1.35rem",
              fontWeight: 700,
            }}
          >
            {tokens.brand.name}
          </Link>
          <h1
            style={{
              fontFamily: "var(--hb-font-display)",
              fontSize: "1.65rem",
              margin: "0.85rem 0 0.4rem",
              fontWeight: 500,
            }}
          >
            {title}
          </h1>
          <p style={{ margin: 0, color: "var(--hb-muted)", fontSize: "0.95rem" }}>{subtitle}</p>
        </div>
        <div
          style={{
            background: "var(--hb-bg-elevated)",
            border: "1px solid var(--hb-border)",
            borderRadius: "var(--hb-radius)",
            padding: "1.35rem",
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
  padding: "0.75rem 0.85rem",
  borderRadius: 8,
  border: "1px solid var(--hb-border)",
  background: "#0a0e15",
  color: "var(--hb-text)",
  fontFamily: "var(--hb-font-body)",
  fontSize: "1rem",
};

export const labelStyle: CSSProperties = {
  display: "block",
  marginBottom: "0.35rem",
  fontSize: "0.85rem",
  color: "var(--hb-muted)",
};

export const buttonStyle: CSSProperties = {
  width: "100%",
  padding: "0.85rem 1rem",
  borderRadius: 8,
  border: "1px solid var(--hb-gold)",
  background: "linear-gradient(180deg, #e0c15a 0%, var(--hb-gold) 100%)",
  color: "#120e05",
  fontFamily: "var(--hb-font-display)",
  fontWeight: 700,
  letterSpacing: "0.06em",
  cursor: "pointer",
  fontSize: "0.95rem",
};
