import Link from "next/link";
import { PageShell, Panel } from "../../components/shell/PageShell";

export default function FairnessPage() {
  return (
    <PageShell
      title="Fairness"
      subtitle="Transparency for the FREE DEMO visual prototype and the planned live system."
    >
      <Panel>
        <h2 style={{ marginTop: 0, fontSize: "1rem" }}>Current DEMO</h2>
        <p style={{ color: "var(--hb-muted)", fontSize: "0.9rem", lineHeight: 1.5 }}>
          The approved Canvas arena generates local crash points with <code>crypto.getRandomValues</code> for
          entertainment only. It is not a certified provably-fair production RNG, and the animation never decides
          real-money outcomes.
        </p>
      </Panel>
      <Panel>
        <h2 style={{ marginTop: 0, fontSize: "1rem" }}>Planned live rounds</h2>
        <p style={{ color: "var(--hb-muted)", fontSize: "0.9rem", lineHeight: 1.5 }}>
          Production rounds will publish a server seed hash before betting opens, reveal the seed after the round, and
          allow independent verification of the crash multiplier. That pipeline is owned by the backend / admin workstream
          and is not claimed complete here.
        </p>
        <p style={{ marginBottom: 0 }}>
          <Link href="/how-to-play">How to play</Link> · <Link href="/legal">Legal drafts</Link>
        </p>
      </Panel>
    </PageShell>
  );
}
