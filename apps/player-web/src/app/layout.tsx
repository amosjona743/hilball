import type { ReactNode } from "react";
import { tokens } from "@hilball/ui";
import "./globals.css";

export const metadata = {
  title: "HILBALL",
  description: "One Ball. Endless Momentum.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          href="https://fonts.googleapis.com/css2?family=Cinzel:wght@500;600;700&family=Cormorant+Garamond:wght@500;600;700&family=Figtree:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body
        style={{
          margin: 0,
          background: tokens.color.bg,
          color: tokens.color.text,
        }}
      >
        {children}
      </body>
    </html>
  );
}
