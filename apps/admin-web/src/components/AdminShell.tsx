"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { useAdminAuth } from "../lib/auth";
import type { AdminPermission } from "../lib/api";

const NAV: { href: string; label: string; permission?: AdminPermission }[] = [
  { href: "/", label: "Overview" },
  { href: "/rounds", label: "Rounds", permission: "rounds:read" },
  { href: "/finance", label: "Finance", permission: "finance:read" },
  { href: "/compliance", label: "Compliance", permission: "compliance:read" },
];

export function AdminShell({ children }: { children: ReactNode }) {
  const { admin, loading, logout, hasPermission } = useAdminAuth();
  const pathname = usePathname();

  if (loading) {
    return (
      <main style={styles.center}>
        <p style={{ color: "#D4AF37", letterSpacing: "0.2em" }}>HILBALL</p>
        <p style={{ opacity: 0.7 }}>Loading admin session…</p>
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
        <div style={{ marginBottom: "2rem" }}>
          <p style={styles.brand}>HILBALL</p>
          <p style={styles.asideSub}>Admin console</p>
        </div>
        <nav style={{ display: "grid", gap: "0.35rem" }}>
          {links.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                style={{
                  ...styles.navLink,
                  background: active ? "rgba(212,175,55,0.12)" : "transparent",
                  color: active ? "#D4AF37" : "#F5F5F5",
                }}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div style={styles.asideFooter}>
          <p style={{ margin: "0 0 0.35rem", fontSize: "0.85rem" }}>{admin.email}</p>
          <p style={{ margin: "0 0 0.85rem", fontSize: "0.75rem", opacity: 0.65 }}>{admin.role}</p>
          <button type="button" onClick={() => void logout()} style={styles.buttonGhost}>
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
    gridTemplateColumns: "240px 1fr",
  },
  aside: {
    borderRight: "1px solid rgba(212,175,55,0.28)",
    background: "linear-gradient(180deg, #10151E 0%, #080B10 100%)",
    padding: "1.5rem 1.1rem",
    display: "flex",
    flexDirection: "column",
  },
  brand: {
    margin: 0,
    letterSpacing: "0.22em",
    color: "#D4AF37",
    fontWeight: 700,
  },
  asideSub: {
    margin: "0.35rem 0 0",
    opacity: 0.65,
    fontSize: "0.85rem",
  },
  navLink: {
    padding: "0.65rem 0.75rem",
    borderRadius: 8,
    textDecoration: "none",
    fontSize: "0.95rem",
  },
  asideFooter: {
    marginTop: "auto",
    paddingTop: "1.5rem",
    borderTop: "1px solid rgba(212,175,55,0.18)",
  },
  buttonGhost: {
    background: "transparent",
    border: "1px solid rgba(212,175,55,0.35)",
    color: "#D4AF37",
    borderRadius: 8,
    padding: "0.45rem 0.75rem",
    cursor: "pointer",
  },
  main: {
    padding: "1.75rem",
    background:
      "radial-gradient(ellipse at top right, rgba(212,175,55,0.08), transparent 45%), #080B10",
  },
};
