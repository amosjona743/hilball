import Link from "next/link";
import { PageShell, Panel } from "../../components/shell/PageShell";

export default function HowToPlayPage() {
  return (
    <PageShell title="How to Play" subtitle="Quick guide for the HILBALL FREE DEMO.">
      <Panel>
        <ol style={{ margin: 0, paddingLeft: "1.15rem", color: "var(--hb-muted)", lineHeight: 1.55 }}>
          <li>Wait for <strong style={{ color: "var(--hb-text)" }}>Place Your Bets</strong> (15 seconds).</li>
          <li>Set stake with ± or quick chips (100 / 500 / 1,000 / 5,000). Defaults: Bet 1 = 1,000, Bet 2 = 2,000.</li>
          <li>Optional: enable auto cash-out (suggested 2.00x) on each independent panel.</li>
          <li>After a short countdown the ball moves. Cash out before it disappears to collect virtual credits.</li>
          <li>Results show for 5 seconds, then the next round starts.</li>
        </ol>
      </Panel>
      <Panel>
        <p style={{ margin: 0, color: "var(--hb-muted)", fontSize: "0.9rem", lineHeight: 1.5 }}>
          Demo balance starts at 100,000 virtual credits and can be reset from the account menu. Real-money wagering is
          disabled. See <Link href="/fairness">Fairness</Link> and{" "}
          <Link href="/responsible-gaming">Responsible Gaming</Link>.
        </p>
      </Panel>
    </PageShell>
  );
}
