"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { BottomNav } from "../play/BottomNav";
import "../../app/play.css";

export function PageShell({
  title,
  subtitle,
  children,
  backHref = "/play",
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
  backHref?: string;
}) {
  return (
    <div className="hb-shell" style={{ paddingBottom: "calc(var(--hb-nav-h) + var(--hb-safe-bottom) + 0.5rem)" }}>
      <header className="hb-topbar">
        <div className="hb-topbar__brand">
          <Link href={backHref} className="hb-icon-btn" aria-label="Back">
            <ArrowLeft size={16} />
          </Link>
          <Link href="/" className="hb-topbar__logo">
            HILBALL
          </Link>
        </div>
        <Link href="/play" className="hb-icon-btn" style={{ width: "auto", padding: "0 0.7rem", fontSize: "0.8rem" }}>
          Play
        </Link>
      </header>
      <main style={{ padding: "1rem 0.9rem 1.5rem", maxWidth: 720, margin: "0 auto", width: "100%" }}>
        <h1 style={{ margin: "0 0 0.35rem", fontFamily: "var(--hb-font-display)", fontSize: "1.45rem" }}>{title}</h1>
        {subtitle ? (
          <p style={{ margin: "0 0 1rem", color: "var(--hb-muted)", fontSize: "0.92rem", lineHeight: 1.45 }}>
            {subtitle}
          </p>
        ) : null}
        {children}
      </main>
      <BottomNav />
    </div>
  );
}

export function Panel({ children }: { children: ReactNode }) {
  return (
    <section
      style={{
        background: "var(--hb-panel)",
        border: "1px solid var(--hb-border)",
        borderRadius: "var(--hb-radius)",
        padding: "0.9rem",
        marginBottom: "0.75rem",
      }}
    >
      {children}
    </section>
  );
}

export function PrimaryButton(props: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...props}
      style={{
        width: "100%",
        minHeight: "2.8rem",
        border: 0,
        borderRadius: 8,
        background: "var(--hb-accent)",
        color: "#1a1406",
        fontWeight: 700,
        ...(props.style || {}),
      }}
    />
  );
}

export function GhostButton(props: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...props}
      style={{
        width: "100%",
        minHeight: "2.6rem",
        border: "1px solid var(--hb-border)",
        borderRadius: 8,
        background: "var(--hb-secondary)",
        color: "var(--hb-text)",
        fontWeight: 600,
        ...(props.style || {}),
      }}
    />
  );
}

export function Field({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <label style={{ display: "grid", gap: "0.35rem", marginBottom: "0.75rem", fontSize: "0.85rem" }}>
      <span style={{ color: "var(--hb-muted)", letterSpacing: "0.04em" }}>{label}</span>
      {children}
    </label>
  );
}

export const inputStyle: React.CSSProperties = {
  width: "100%",
  padding: "0.7rem 0.75rem",
  borderRadius: 8,
  border: "1px solid var(--hb-border)",
  background: "var(--hb-input)",
  color: "var(--hb-text)",
};
