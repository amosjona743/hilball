"use client";

import { useState } from "react";
import { PageShell, Panel, PrimaryButton, Field, inputStyle } from "../../components/shell/PageShell";

export default function VerifyPage() {
  const [emailCode, setEmailCode] = useState("");
  const [phoneCode, setPhoneCode] = useState("");
  const [msg, setMsg] = useState<string | null>(null);

  return (
    <PageShell
      title="Verify"
      subtitle="Email and phone verification UI. Delivery providers are not connected in this build."
      backHref="/account"
    >
      <Panel>
        <Field label="Email code">
          <input style={inputStyle} value={emailCode} onChange={(e) => setEmailCode(e.target.value)} placeholder="6-digit code" />
        </Field>
        <PrimaryButton
          type="button"
          onClick={() => setMsg("Email verification service unavailable in this demo build.")}
        >
          Verify email
        </PrimaryButton>
      </Panel>
      <Panel>
        <Field label="SMS code">
          <input style={inputStyle} value={phoneCode} onChange={(e) => setPhoneCode(e.target.value)} placeholder="6-digit code" />
        </Field>
        <PrimaryButton
          type="button"
          onClick={() => setMsg("Phone verification service unavailable in this demo build.")}
        >
          Verify phone
        </PrimaryButton>
        {msg ? <p style={{ color: "var(--hb-accent)", fontSize: "0.88rem" }}>{msg}</p> : null}
      </Panel>
    </PageShell>
  );
}
