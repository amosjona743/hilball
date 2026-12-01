"use client";

import { useState } from "react";
import { PageShell, Panel, PrimaryButton, Field, inputStyle } from "../../components/shell/PageShell";

export default function DepositPage() {
  const [amount, setAmount] = useState("50");
  const [msg, setMsg] = useState<string | null>(null);

  return (
    <PageShell
      title="Deposit"
      subtitle="Real-money deposits are unavailable until licensing and compliance gates are complete."
      backHref="/wallet"
    >
      <Panel>
        <p style={{ marginTop: 0, color: "var(--hb-muted)", fontSize: "0.9rem", lineHeight: 1.45 }}>
          No payment methods are connected. This form will not create a successful real-money deposit or credit any
          production wallet.
        </p>
        <Field label="Amount (preview only)">
          <input
            style={inputStyle}
            inputMode="decimal"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
        </Field>
        <PrimaryButton
          type="button"
          onClick={() =>
            setMsg(
              "Deposit unavailable — real-money payments are disabled. Use FREE DEMO virtual credits on Play.",
            )
          }
        >
          Continue
        </PrimaryButton>
        {msg ? (
          <p style={{ margin: "0.75rem 0 0", color: "var(--hb-accent)", fontSize: "0.88rem" }}>{msg}</p>
        ) : null}
      </Panel>
    </PageShell>
  );
}
