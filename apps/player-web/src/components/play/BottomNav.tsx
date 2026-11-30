"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/play", label: "Play" },
  { href: "/play#history", label: "History" },
  { href: "/play#wallet", label: "Wallet" },
  { href: "/login", label: "Account" },
] as const;

export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav className="hb-bottom-nav" aria-label="Primary">
      {ITEMS.map((item) => {
        const active = item.href === "/play" && pathname === "/play";
        return (
          <Link
            key={item.href}
            href={item.href}
            className={active ? "hb-bottom-nav__item hb-bottom-nav__item--active" : "hb-bottom-nav__item"}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
