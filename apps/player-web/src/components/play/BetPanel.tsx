"use client";

import type { VirtualBetPanel, VirtualPhase } from "../../lib/virtual/types";
import { VIRTUAL_STAKE_MIN, VIRTUAL_STAKE_STEP } from "../../lib/virtual/types";

function fmt(n: number): string {
  return Math.floor(n).toLocaleString();
}

export function BetPanel({
  index,
  panel,
  phase,
  multiplier,
  onNudge,
  onStake,
  onAuto,
  onAction,
}: {
  index: 0 | 1;
  panel: VirtualBetPanel;
  phase: VirtualPhase;
  multiplier: number;
  onNudge: (delta: number) => void;
  onStake: (stake: number) => void;
  onAuto: (enabled: boolean, target: number) => void;
  onAction: () => void;
}) {
  const edit = phase === "bet" && panel.state === 0;
  const canAct =
    (phase === "bet" && panel.state < 2) || (phase === "run" && panel.state === 1);
  const cashMode = phase === "run" && panel.state === 1;

  let label = "WAITING";
  if (panel.state === 2) label = `COLLECTED ${fmt(panel.paid)}`;
  else if (panel.state === 3) label = "ROUND LOST";
  else if (phase === "bet") label = panel.state ? "CANCEL" : "PLACE BET";
  else if (cashMode) label = `CASH OUT ${fmt(panel.stake * multiplier)}`;

  let result = "Independent bet";
  if (panel.state === 1) result = "Bet accepted";
  else if (panel.state === 2) result = "Virtual credits collected";
  else if (panel.state === 3) result = "Ball disappeared";

  return (
    <section className="hb-ref__panel" aria-label={`Bet ${index + 1}`}>
      <h2 className="hb-ref__panel-title">BET {index + 1}</h2>
      <div className="hb-ref__stake">
        <button
          type="button"
          disabled={!edit}
          aria-label="Decrease stake"
          onClick={() => onNudge(-VIRTUAL_STAKE_STEP)}
        >
          −
        </button>
        <input
          type="number"
          min={VIRTUAL_STAKE_MIN}
          disabled={!edit}
          value={panel.stake}
          onChange={(e) => onStake(Number(e.target.value))}
        />
        <button
          type="button"
          disabled={!edit}
          aria-label="Increase stake"
          onClick={() => onNudge(VIRTUAL_STAKE_STEP)}
        >
          +
        </button>
      </div>
      <label className="hb-ref__auto">
        <input
          type="checkbox"
          checked={panel.autoEnabled}
          disabled={!edit}
          onChange={(e) =>
            onAuto(e.target.checked, panel.target ?? 2)
          }
        />
        Auto cash-out
        <input
          type="number"
          min={1.01}
          step={0.1}
          disabled={!edit}
          value={panel.target ?? 2}
          onChange={(e) => onAuto(panel.autoEnabled, Number(e.target.value))}
        />
        ×
      </label>
      <button
        type="button"
        className={cashMode ? "hb-ref__action hb-ref__action--cash" : "hb-ref__action"}
        disabled={!canAct}
        onClick={onAction}
      >
        {label}
      </button>
      <div className="hb-ref__result">{result}</div>
    </section>
  );
}
