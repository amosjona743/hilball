import type { ReactNode } from "react";

export const metadata = {
  title: "HILBALL Admin",
  description: "HILBALL operations console (scaffold).",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, background: "#080B10", color: "#F5F5F5", fontFamily: "Georgia, serif" }}>
        {children}
      </body>
    </html>
  );
}
