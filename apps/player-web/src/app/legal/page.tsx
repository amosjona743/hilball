import { PageShell, Panel } from "../../components/shell/PageShell";

export default function LegalPage() {
  return (
    <PageShell
      title="Legal"
      subtitle="Draft documents for review — not final counsel-approved terms."
    >
      <Panel>
        <p
          style={{
            marginTop: 0,
            padding: "0.55rem 0.65rem",
            borderRadius: 8,
            background: "rgba(245,196,81,0.1)",
            border: "1px solid rgba(245,196,81,0.35)",
            color: "var(--hb-accent)",
            fontSize: "0.85rem",
          }}
        >
          Marked for legal review. Do not treat these drafts as binding Terms, Privacy, or licensing statements.
        </p>
        <h2 style={{ fontSize: "1rem" }}>Terms of Use (draft)</h2>
        <p style={{ color: "var(--hb-muted)", fontSize: "0.9rem", lineHeight: 1.5 }}>
          HILBALL provides a FREE DEMO with virtual credits for entertainment. Real-money wagering is disabled until
          required licences, certifications, and provider approvals are complete. Draft only — for legal review.
        </p>
        <h2 style={{ fontSize: "1rem" }}>Privacy (draft)</h2>
        <p style={{ color: "var(--hb-muted)", fontSize: "0.9rem", lineHeight: 1.5 }}>
          Demo activity may be stored locally in your browser. Authenticated API sessions, when enabled, will follow a
          reviewed privacy notice. Draft only — for legal review.
        </p>
        <h2 style={{ fontSize: "1rem" }}>Responsible marketing (draft)</h2>
        <p style={{ marginBottom: 0, color: "var(--hb-muted)", fontSize: "0.9rem", lineHeight: 1.5 }}>
          No fabricated licences, certifications, or payment success claims appear in this build. Draft only — for legal
          review.
        </p>
      </Panel>
    </PageShell>
  );
}
