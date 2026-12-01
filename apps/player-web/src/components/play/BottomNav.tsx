"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CircleHelp, Gamepad2, History, User, Wallet } from "lucide-react";

const ITEMS = [
  { href: "/play", label: "Play", icon: Gamepad2 },
  { href: "/wallet", label: "Wallet", icon: Wallet },
  { href: "/my-bets", label: "History", icon: History },
  { href: "/support", label: "Support", icon: CircleHelp },
  { href: "/account", label: "Account", icon: User },
] as const;

export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav className="hb-bottom-nav" aria-label="Primary">
      {ITEMS.map((item) => {
        const active =
          item.href === "/play"
            ? pathname === "/play"
            : pathname === item.href || pathname.startsWith(`${item.href}/`);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            className={active ? "hb-bottom-nav__item hb-bottom-nav__item--active" : "hb-bottom-nav__item"}
          >
            <Icon aria-hidden />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
