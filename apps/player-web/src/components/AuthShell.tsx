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
        background:
          "radial-gradient(ellipse 70% 40% at 50% 0%, rgba(245,196,81,0.1), transparent 55%), var(--hb-bg)",
      }}
    >
      <div style={{ width: "100%", maxWidth: 420, animation: "hb-fade-up 360ms ease-out both" }}>
        <div style={{ textAlign: "center", marginBottom: "1.5rem" }}>
          <Link
            href="/"
            style={{
              fontFamily: "var(--hb-font-display)",
              letterSpacing: "0.08em",
              color: tokens.color.accent,
              fontSize: "1.35rem",
              fontWeight: 800,
            }}
          >
            {tokens.brand.name}
          </Link>
          <h1
            style={{
              fontFamily: "var(--hb-font-display)",
              fontSize: "1.45rem",
              margin: "0.85rem 0 0.4rem",
              fontWeight: 600,
            }}
          >
            {title}
          </h1>
          <p style={{ margin: 0, color: "var(--hb-muted)", fontSize: "0.92rem" }}>{subtitle}</p>
        </div>
        <div
          style={{
            background: "var(--hb-panel)",
            border: "1px solid var(--hb-border)",
            borderRadius: "var(--hb-radius)",
            padding: "1.2rem",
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
  background: "var(--hb-input)",
  color: "var(--hb-text)",
  fontSize: "1rem",
};

export const labelStyle: CSSProperties = {
  display: "block",
  marginBottom: "0.35rem",
  fontSize: "0.78rem",
  letterSpacing: "0.06em",
  textTransform: "uppercase",
  color: "var(--hb-muted)",
};

export const buttonStyle: CSSProperties = {
  width: "100%",
  padding: "0.85rem 1rem",
  borderRadius: 8,
  border: 0,
  background: "var(--hb-accent)",
  color: "#1a1406",
  fontWeight: 700,
  letterSpacing: "0.04em",
  cursor: "pointer",
  fontSize: "0.95rem",
};
