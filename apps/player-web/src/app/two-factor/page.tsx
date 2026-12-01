"use client";

import { useState } from "react";
import { PageShell, Panel, PrimaryButton, GhostButton, Field, inputStyle } from "../../components/shell/PageShell";

export default function TwoFactorPage() {
  const [code, setCode] = useState("");
  const [enabled, setEnabled] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  return (
    <PageShell
      title="Two-factor authentication"
      subtitle="2FA setup UI. Authenticator enrollment is stubbed until account security services ship."
      backHref="/account"
    >
      <Panel>
        <p style={{ marginTop: 0, color: "var(--hb-muted)", fontSize: "0.9rem" }}>
          Status: {enabled ? "Enabled (local UI flag)" : "Not enabled"}
        </p>
        <Field label="Authenticator code">
          <input style={inputStyle} value={code} onChange={(e) => setCode(e.target.value)} placeholder="123456" />
        </Field>
        <div style={{ display: "grid", gap: "0.45rem" }}>
          <PrimaryButton
            type="button"
            onClick={() => {
              setEnabled(true);
              setMsg("2FA marked enabled in local UI only — backend enrollment is not connected.");
            }}
          >
            Enable 2FA
          </PrimaryButton>
          <GhostButton
            type="button"
            onClick={() => {
              setEnabled(false);
              setMsg("2FA disabled in local UI.");
            }}
          >
            Disable 2FA
          </GhostButton>
        </div>
        {msg ? <p style={{ color: "var(--hb-accent)", fontSize: "0.88rem" }}>{msg}</p> : null}
      </Panel>
    </PageShell>
  );
}
