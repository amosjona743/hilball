"use client";

import Link from "next/link";
import { tokens } from "@hilball/ui";
import { formatMinorUnits } from "../../lib/format";

export function PlayHeader({
  balanceMinor,
  displayName,
}: {
  balanceMinor: number;
  displayName?: string | null;
}) {
  return (
    <header className="hb-play-header">
      <div className="hb-play-header__brand">
        <Link href="/" className="hb-play-header__logo">
          {tokens.brand.name}
        </Link>
        <span className="hb-play-header__demo">DEMO</span>
      </div>
      <div className="hb-play-header__meta">
        <div className="hb-play-header__balance" title="Demo credits only">
          <span className="hb-play-header__chip" aria-hidden />
          <div className="hb-play-header__balance-copy">
            <span className="hb-play-header__balance-label">Credits</span>
            <strong>{formatMinorUnits(balanceMinor)}</strong>
          </div>
        </div>
        {displayName ? (
          <span className="hb-play-header__user">{displayName}</span>
        ) : (
          <Link href="/login" className="hb-play-header__signin">
            Sign in
          </Link>
        )}
      </div>
      <p className="hb-play-header__gate">Real-money wagering disabled</p>
    </header>
  );
}
