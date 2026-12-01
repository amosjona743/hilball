"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { useAdminAuth } from "../lib/auth";
import type { AdminPermission } from "../lib/api";

const NAV: { href: string; label: string; permission?: AdminPermission }[] = [
  { href: "/", label: "Overview" },
  { href: "/users", label: "Users", permission: "users:read" },
  { href: "/kyc", label: "KYC / verification", permission: "kyc:read" },
  { href: "/records", label: "Records", permission: "records:read" },
  { href: "/rounds", label: "Rounds", permission: "rounds:read" },
  { href: "/finance", label: "Financial reports", permission: "finance:read" },
  { href: "/support", label: "Support tickets", permission: "support:read" },
  { href: "/compliance", label: "Responsible gaming", permission: "compliance:read" },
  { href: "/health", label: "System health", permission: "health:read" },
  { href: "/audit", label: "Security / Audit", permission: "audit:read" },
  { href: "/settings", label: "Settings", permission: "settings:read" },
];

export function AdminShell({ children }: { children: ReactNode }) {
  const { admin, loading, logout, hasPermission } = useAdminAuth();
  const pathname = usePathname();

  if (loading) {
    return (
      <main style={styles.center}>
        <p style={{ color: "var(--hb-accent)", letterSpacing: "0.2em" }}>HILBALL</p>
        <p style={{ color: "var(--hb-muted)" }}>Loading admin session…</p>
      </main>
    );
  }

  if (!admin) {
    return <>{children}</>;
  }

  const links = NAV.filter((item) => !item.permission || hasPermission(item.permission));

  return (
    <div style={styles.layout}>
      <aside style={styles.aside}>
        <div style={{ marginBottom: "1.5rem" }}>
          <p style={styles.brand}>HILBALL</p>
          <p style={styles.asideSub}>Admin console</p>
          <p style={{ margin: "0.5rem 0 0", fontSize: "0.75rem", color: "var(--hb-muted)" }}>
            Real money: DISABLED
          </p>
        </div>
        <nav style={{ display: "grid", gap: "0.25rem", overflowY: "auto" }}>
          {links.map((item) => {
            const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                style={{
                  ...styles.navLink,
                  background: active ? "rgba(245,196,81,0.12)" : "transparent",
                  color: active ? "var(--hb-accent)" : "var(--hb-text)",
                }}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div style={styles.asideFooter}>
          <p style={{ margin: "0 0 0.35rem", fontSize: "0.85rem" }}>{admin.email}</p>
          <p style={{ margin: "0 0 0.85rem", fontSize: "0.75rem", color: "var(--hb-muted)" }}>
            {admin.role}
          </p>
          <button type="button" onClick={() => void logout()} className="hb-button">
            Sign out
          </button>
        </div>
      </aside>
      <main style={styles.main}>{children}</main>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  center: {
    minHeight: "100vh",
    display: "grid",
    placeItems: "center",
    padding: "2rem",
    textAlign: "center",
  },
  layout: {
    minHeight: "100vh",
    display: "grid",
    gridTemplateColumns: "minmax(200px, 250px) 1fr",
  },
  aside: {
    borderRight: "1px solid var(--hb-border)",
    background: "linear-gradient(180deg, #161920 0%, #0e1015 100%)",
    padding: "1.5rem 1.1rem",
    display: "flex",
    flexDirection: "column",
    maxHeight: "100vh",
    position: "sticky",
    top: 0,
  },
  brand: {
    margin: 0,
    letterSpacing: "0.22em",
    color: "var(--hb-accent)",
    fontWeight: 700,
  },
  asideSub: {
    margin: "0.35rem 0 0",
    color: "var(--hb-muted)",
    fontSize: "0.85rem",
  },
  navLink: {
    padding: "0.55rem 0.75rem",
    borderRadius: 8,
    textDecoration: "none",
    fontSize: "0.9rem",
  },
  asideFooter: {
    marginTop: "auto",
    paddingTop: "1.5rem",
    borderTop: "1px solid rgba(245,196,81,0.18)",
  },
  main: {
    padding: "1.75rem",
    background:
      "radial-gradient(ellipse at top right, rgba(245,196,81,0.07), transparent 45%), var(--hb-bg)",
    minWidth: 0,
  },
};
