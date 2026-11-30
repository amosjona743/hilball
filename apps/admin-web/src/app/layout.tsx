import type { ReactNode } from "react";
import { AdminAuthProvider } from "../lib/auth";
import { AdminShell } from "../components/AdminShell";
import "./globals.css";

export const metadata = {
  title: "HILBALL Admin",
  description: "HILBALL operations console — RBAC shell. Real-money disabled.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <AdminAuthProvider>
          <AdminShell>{children}</AdminShell>
        </AdminAuthProvider>
      </body>
    </html>
  );
}
