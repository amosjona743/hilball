"use client";

import { useState } from "react";
import { PageShell, Panel, PrimaryButton, Field, inputStyle } from "../../components/shell/PageShell";

export default function WithdrawPage() {
  const [amount, setAmount] = useState("20");
  const [msg, setMsg] = useState<string | null>(null);

  return (
    <PageShell
      title="Withdraw"
      subtitle="Real-money withdrawals are unavailable. Demo credits cannot be cashed out."
      backHref="/wallet"
    >
      <Panel>
        <p style={{ marginTop: 0, color: "var(--hb-muted)", fontSize: "0.9rem", lineHeight: 1.45 }}>
          No payout rails are enabled. Submitting will not move real funds or convert demo credits.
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
            setMsg("Withdrawal unavailable — real-money payouts are disabled for this build.")
          }
        >
          Request withdrawal
        </PrimaryButton>
        {msg ? (
          <p style={{ margin: "0.75rem 0 0", color: "var(--hb-accent)", fontSize: "0.88rem" }}>{msg}</p>
        ) : null}
      </Panel>
    </PageShell>
  );
}
