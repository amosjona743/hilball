import type { ReactNode } from "react";
import "./globals.css";

export const metadata = {
  title: "HILBALL",
  description: "One Ball. Endless Momentum.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, background: "#101217", color: "#fff" }}>{children}</body>
    </html>
  );
}
