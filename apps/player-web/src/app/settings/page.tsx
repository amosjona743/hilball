"use client";

import { useEffect, useState } from "react";
import { PageShell, Panel, Field, inputStyle } from "../../components/shell/PageShell";
import {
  getLang,
  isReducedMotion,
  isSoundMuted,
  setLang,
  setReducedMotion,
  setSoundMuted,
} from "../../lib/demo/storage";

export default function SettingsPage() {
  const [muted, setMuted] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [lang, setLangState] = useState<"EN" | "SW" | "LG">("EN");

  useEffect(() => {
    setMuted(isSoundMuted());
    setReduced(isReducedMotion());
    setLangState(getLang());
    document.documentElement.classList.toggle("hb-reduced-motion", isReducedMotion());
  }, []);

  return (
    <PageShell title="Settings" subtitle="Client preferences for demo play. Language packs for SW/LG are prepared stubs.">
      <Panel>
        <label style={{ display: "flex", alignItems: "center", gap: "0.55rem", marginBottom: "0.85rem" }}>
          <input
            type="checkbox"
            checked={muted}
            onChange={(e) => {
              setMuted(e.target.checked);
              setSoundMuted(e.target.checked);
            }}
          />
          Mute sound effects
        </label>
        <label style={{ display: "flex", alignItems: "center", gap: "0.55rem", marginBottom: "0.85rem" }}>
          <input
            type="checkbox"
            checked={reduced}
            onChange={(e) => {
              setReduced(e.target.checked);
              setReducedMotion(e.target.checked);
              document.documentElement.classList.toggle("hb-reduced-motion", e.target.checked);
            }}
          />
          Reduced motion
        </label>
        <Field label="Language">
          <select
            style={inputStyle}
            value={lang}
            onChange={(e) => {
              const v = e.target.value as "EN" | "SW" | "LG";
              setLangState(v);
              setLang(v);
            }}
          >
            <option value="EN">English (EN)</option>
            <option value="SW">Kiswahili (SW) — prep</option>
            <option value="LG">Luganda (LG) — prep</option>
          </select>
        </Field>
        <p style={{ margin: 0, color: "var(--hb-muted)", fontSize: "0.85rem" }}>
          SW and LG strings are reserved for a future localization pass; the UI remains English for now.
        </p>
      </Panel>
    </PageShell>
  );
}
