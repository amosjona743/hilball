"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  Bell,
  CircleHelp,
  LogOut,
  Scale,
  Settings,
  Shield,
  User,
  Volume2,
  VolumeX,
  Wallet,
} from "lucide-react";
import { formatCredits } from "../../lib/format";
import type { DemoMode } from "../../lib/demo/types";

export function PlayHeader({
  mode,
  balance,
  soundMuted,
  onToggleSound,
  onResetDemo,
  onToggleMode,
  displayName,
  menuOpen,
  onMenuOpenChange,
}: {
  mode: DemoMode;
  balance: number;
  soundMuted: boolean;
  onToggleSound: () => void;
  onResetDemo: () => void;
  onToggleMode: () => void;
  displayName?: string | null;
  menuOpen?: boolean;
  onMenuOpenChange?: (open: boolean) => void;
}) {
  const [internalOpen, setInternalOpen] = useState(false);
  const open = menuOpen ?? internalOpen;
  const setOpen = onMenuOpenChange ?? setInternalOpen;
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onDoc(e: MouseEvent) {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  return (
    <header className="hb-topbar">
      <div className="hb-topbar__brand">
        <Link href="/" className="hb-topbar__logo">
          HILBALL
        </Link>
        <button
          type="button"
          className={mode === "DEMO" ? "hb-topbar__mode" : "hb-topbar__mode hb-topbar__mode--real"}
          onClick={onToggleMode}
          title={mode === "DEMO" ? "Switch indicator to Real (wagering disabled)" : "Back to Demo"}
        >
          {mode}
        </button>
      </div>
      <div className="hb-topbar__right">
        <div className="hb-topbar__balance" title="Virtual credits only in Demo">
          <span>{mode === "DEMO" ? "Demo balance" : "Real balance"}</span>
          <strong>{mode === "DEMO" ? formatCredits(balance) : "—"}</strong>
        </div>
        <Link href="/wallet" className="hb-icon-btn" aria-label="Wallet">
          <Wallet size={16} />
        </Link>
        <button
          type="button"
          className="hb-icon-btn"
          aria-label={soundMuted ? "Unmute sound" : "Mute sound"}
          onClick={onToggleSound}
        >
          {soundMuted ? <VolumeX size={16} /> : <Volume2 size={16} />}
        </button>
        <div className="hb-menu" ref={ref}>
          <button
            type="button"
            className="hb-icon-btn"
            aria-label="Account menu"
            aria-expanded={open}
            onClick={() => setOpen(!open)}
          >
            <User size={16} />
          </button>
          {open ? (
            <div className="hb-menu__panel" role="menu">
              <Link href="/account" onClick={() => setOpen(false)}>
                <User size={14} /> My Account
              </Link>
              <Link href="/wallet" onClick={() => setOpen(false)}>
                <Wallet size={14} /> Wallet
              </Link>
              <Link href="/notifications" onClick={() => setOpen(false)}>
                <Bell size={14} /> Notifications
              </Link>
              <Link href="/support" onClick={() => setOpen(false)}>
                <CircleHelp size={14} /> Help / Support
              </Link>
              <Link href="/settings" onClick={() => setOpen(false)}>
                <Settings size={14} /> Settings
              </Link>
              <Link href="/responsible-gaming" onClick={() => setOpen(false)}>
                <Shield size={14} /> Responsible Gaming
              </Link>
              <Link href="/legal" onClick={() => setOpen(false)}>
                <Scale size={14} /> Legal
              </Link>
              <button type="button" onClick={onResetDemo}>
                Reset demo
              </button>
              <Link href="/login" onClick={() => setOpen(false)}>
                <LogOut size={14} /> {displayName ? "Switch account" : "Sign in"}
              </Link>
            </div>
          ) : null}
        </div>
      </div>
    </header>
  );
}
