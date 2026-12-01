"use client";

import { BetPanelMode, PanelBetPhase } from "@hilball/shared-types";
import {
  STAKE_CHIPS_MINOR,
  STAKE_MAX_MINOR,
  STAKE_MIN_MINOR,
  STAKE_STEP,
  canCancelBet,
  canCashOut,
  canEditStake,
  canPlaceBet,
  type PanelAction,
  type PanelUiState,
} from "../../lib/betting/panel-state";
import { formatCredits, formatMultiplierBp, minorToMajorString, parseAutoCashOutToBp } from "../../lib/format";

export function BetPanel({
  panel,
  roundBettingOpen,
  roundRunning,
  liveMultiplier,
  dispatch,
  onPlace,
  onCancel,
  onCashOut,
  onCollapse,
  realBlocked,
}: {
  panel: PanelUiState;
  roundBettingOpen: boolean;
  roundRunning: boolean;
  liveMultiplier: number;
  dispatch: (action: PanelAction) => void;
  onPlace: () => void;
  onCancel: () => void;
  onCashOut: () => void;
  onCollapse?: () => void;
  realBlocked?: boolean;
}) {
  const editable = canEditStake(panel.phase) && !realBlocked;
  const placeEnabled = canPlaceBet(panel.phase, roundBettingOpen) && !realBlocked;
  const cancelEnabled = canCancelBet(panel.phase, roundBettingOpen) && !realBlocked;
  const cashEnabled = canCashOut(panel.phase, roundRunning) && !realBlocked;
  const label = panel.panelIndex === 0 ? "Bet 1" : "Bet 2";
  const open = panel.phase === PanelBetPhase.OPEN;

  return (
    <article className="hb-bet" data-panel={panel.panelIndex} aria-label={label}>
      <div className="hb-bet__top">
        <div style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}>
          <h2 className="hb-bet__title">{label}</h2>
          {onCollapse ? (
            <button type="button" className="hb-bet__collapse" aria-label="Collapse panel" onClick={onCollapse}>
              ✕
            </button>
          ) : null}
        </div>
        <div className="hb-bet__modes" role="tablist" aria-label={`${label} mode`}>
          {[BetPanelMode.MANUAL, BetPanelMode.AUTO].map((mode) => (
            <button
              key={mode}
              type="button"
              role="tab"
              aria-selected={panel.mode === mode}
              className={panel.mode === mode ? "hb-bet__mode hb-bet__mode--active" : "hb-bet__mode"}
              disabled={!editable}
              onClick={() => dispatch({ type: "SET_MODE", mode })}
            >
              {mode === BetPanelMode.MANUAL ? "Manual" : "Auto"}
            </button>
          ))}
        </div>
      </div>

      <div className="hb-bet__stake-row">
        <button type="button" disabled={!editable} onClick={() => dispatch({ type: "NUDGE_STAKE", delta: -STAKE_STEP })}>
          −
        </button>
        <input
          type="number"
          inputMode="numeric"
          min={STAKE_MIN_MINOR}
          max={STAKE_MAX_MINOR}
          step={STAKE_STEP}
          disabled={!editable}
          value={panel.stakeMinor}
          onChange={(e) => {
            const n = Math.floor(Number(e.target.value));
            if (!Number.isFinite(n)) return;
            dispatch({ type: "SET_STAKE", stakeMinor: n });
          }}
          aria-label={`${label} stake`}
        />
        <button type="button" disabled={!editable} onClick={() => dispatch({ type: "NUDGE_STAKE", delta: STAKE_STEP })}>
          +
        </button>
      </div>

      <div className="hb-bet__chips" aria-label="Quick stakes">
        {STAKE_CHIPS_MINOR.map((chip) => (
          <button
            key={chip}
            type="button"
            disabled={!editable}
            className={panel.stakeMinor === chip ? "hb-bet__chip hb-bet__chip--active" : "hb-bet__chip"}
            onClick={() => dispatch({ type: "SET_STAKE", stakeMinor: chip })}
          >
            {formatCredits(chip)}
          </button>
        ))}
      </div>

      <label className="hb-bet__auto">
        <input
          type="checkbox"
          checked={panel.autoEnabled}
          disabled={panel.phase === PanelBetPhase.PENDING || panel.phase === PanelBetPhase.CASHING_OUT}
          onChange={(e) => dispatch({ type: "SET_AUTO_ENABLED", enabled: e.target.checked })}
        />
        Auto cash-out
        <input
          type="text"
          inputMode="decimal"
          disabled={!panel.autoEnabled}
          defaultValue={panel.autoCashOutBp == null ? "2.00" : minorToMajorString(panel.autoCashOutBp)}
          key={`auto-${panel.panelIndex}-${panel.autoCashOutBp ?? "x"}`}
          onBlur={(e) => {
            const bp = parseAutoCashOutToBp(e.target.value);
            if (bp == null) {
              e.target.value = panel.autoCashOutBp == null ? "2.00" : minorToMajorString(panel.autoCashOutBp);
              return;
            }
            dispatch({ type: "SET_AUTO_CASHOUT", autoCashOutBp: bp });
          }}
          aria-label="Auto cash-out multiplier"
        />
        ×
      </label>

      <div className="hb-bet__status" aria-live="polite">
        {realBlocked ? (
          <span>Real wagering unavailable</span>
        ) : open && roundRunning ? (
          <span>
            Live {formatCredits(Math.floor(panel.stakeMinor * liveMultiplier))} @ {liveMultiplier.toFixed(2)}x
          </span>
        ) : panel.phase === PanelBetPhase.CASHED_OUT && !roundBettingOpen ? (
          <span>
            Collected {formatCredits(panel.payoutMinor ?? 0)}
            {panel.cashOutMultiplierBp != null ? ` @ ${formatMultiplierBp(panel.cashOutMultiplierBp)}` : ""}
          </span>
        ) : panel.phase === PanelBetPhase.LOST && !roundBettingOpen ? (
          <span>Ball gone — stake lost</span>
        ) : open ? (
          <span>Bet accepted</span>
        ) : roundBettingOpen ? (
          <span>Ready to bet</span>
        ) : (
          <span>Independent panel</span>
        )}
      </div>

      {panel.lastError ? <p className="hb-bet__error">{panel.lastError}</p> : null}

      {open && roundBettingOpen ? (
        <button type="button" className="hb-bet__btn hb-bet__btn--ghost" disabled={!cancelEnabled} onClick={onCancel}>
          Cancel bet
        </button>
      ) : open && roundRunning ? (
        <button type="button" className="hb-bet__btn hb-bet__btn--cash" disabled={!cashEnabled} onClick={onCashOut}>
          Cash out {formatCredits(Math.floor(panel.stakeMinor * liveMultiplier))}
        </button>
      ) : (
        <button type="button" className="hb-bet__btn hb-bet__btn--place" disabled={!placeEnabled} onClick={onPlace}>
          Place bet
        </button>
      )}
    </article>
  );
}
