"use client";

import { BetPanelMode, PanelBetPhase, type PanelBetView } from "@hilball/shared-types";
import {
  STAKE_CHIPS_MINOR,
  STAKE_MAX_MINOR,
  STAKE_MIN_MINOR,
  canCashOut,
  canEditStake,
  canPlaceBet,
  type PanelAction,
} from "../../lib/betting/panel-state";
import {
  formatMinorUnits,
  formatMultiplierBp,
  minorToMajorString,
  parseAutoCashOutToBp,
  parseStakeMajorToMinor,
} from "../../lib/format";

export function BetPanel({
  panel,
  roundBettingOpen,
  roundRunning,
  dispatch,
  onPlace,
  onCashOut,
}: {
  panel: PanelBetView;
  roundBettingOpen: boolean;
  roundRunning: boolean;
  dispatch: (action: PanelAction) => void;
  onPlace: () => void;
  onCashOut: () => void;
}) {
  const editable = canEditStake(panel.phase);
  const placeEnabled = canPlaceBet(panel.phase, roundBettingOpen);
  const cashEnabled = canCashOut(panel.phase, roundRunning);
  const label = panel.panelIndex === 0 ? "Bet 1" : "Bet 2";

  return (
    <article className="hb-bet" data-panel={panel.panelIndex} aria-label={label}>
      <div className="hb-bet__top">
        <div className="hb-bet__title-row">
          <h2 className="hb-bet__title">{label}</h2>
          <span className="hb-bet__index">Panel {panel.panelIndex + 1}</span>
        </div>
        <div className="hb-bet__modes" role="tablist" aria-label={`${label} mode`}>
          {[BetPanelMode.MANUAL, BetPanelMode.AUTO].map((mode) => (
            <button
              key={mode}
              type="button"
              role="tab"
              aria-selected={panel.mode === mode}
              className={
                panel.mode === mode ? "hb-bet__mode hb-bet__mode--active" : "hb-bet__mode"
              }
              disabled={!editable}
              onClick={() => dispatch({ type: "SET_MODE", mode })}
            >
              {mode === BetPanelMode.MANUAL ? "Manual" : "Auto"}
            </button>
          ))}
        </div>
      </div>

      <label className="hb-bet__field">
        <span>Stake</span>
        <span className="hb-bet__field-shell">
          <span className="hb-bet__prefix" aria-hidden>
            $
          </span>
          <input
            type="number"
            inputMode="decimal"
            min={STAKE_MIN_MINOR / 100}
            max={STAKE_MAX_MINOR / 100}
            step="0.01"
            disabled={!editable}
            value={minorToMajorString(panel.stakeMinor)}
            onChange={(e) => {
              const minor = parseStakeMajorToMinor(e.target.value);
              if (minor == null) return;
              const clamped = Math.min(STAKE_MAX_MINOR, Math.max(STAKE_MIN_MINOR, minor));
              dispatch({ type: "SET_STAKE", stakeMinor: clamped });
            }}
          />
        </span>
      </label>

      <div className="hb-bet__chips" aria-label="Quick stakes">
        {STAKE_CHIPS_MINOR.map((chip) => (
          <button
            key={chip}
            type="button"
            disabled={!editable}
            className={panel.stakeMinor === chip ? "hb-bet__chip hb-bet__chip--active" : "hb-bet__chip"}
            onClick={() => dispatch({ type: "SET_STAKE", stakeMinor: chip })}
          >
            {formatMinorUnits(chip).replace("USD ", "")}
          </button>
        ))}
      </div>

      <label className="hb-bet__field">
        <span>Auto cash out</span>
        <span className="hb-bet__field-shell">
          <span className="hb-bet__prefix" aria-hidden>
            ×
          </span>
          <input
            type="text"
            inputMode="decimal"
            placeholder="e.g. 2.00"
            disabled={panel.phase === PanelBetPhase.PENDING || panel.phase === PanelBetPhase.CASHING_OUT}
            value={
              panel.autoCashOutBp == null ? "" : (panel.autoCashOutBp / 100).toFixed(2)
            }
            onChange={(e) => {
              const raw = e.target.value.trim();
              if (!raw) {
                dispatch({ type: "SET_AUTO_CASHOUT", autoCashOutBp: null });
                return;
              }
              const bp = parseAutoCashOutToBp(raw);
              if (bp == null) return;
              dispatch({ type: "SET_AUTO_CASHOUT", autoCashOutBp: bp });
            }}
          />
        </span>
      </label>

      <div className="hb-bet__status" aria-live="polite">
        <span>{panel.phase.replaceAll("_", " ")}</span>
        {panel.stubPreview ? <span className="hb-bet__stub">stub preview</span> : null}
        {panel.cashOutMultiplierBp != null ? (
          <span>
            {formatMultiplierBp(panel.cashOutMultiplierBp)} →{" "}
            {formatMinorUnits(panel.payoutMinor ?? 0)}
          </span>
        ) : null}
      </div>

      {panel.lastError ? <p className="hb-bet__error">{panel.lastError}</p> : null}

      <div className="hb-bet__actions">
        {panel.phase === PanelBetPhase.OPEN || panel.phase === PanelBetPhase.CASHING_OUT ? (
          <button
            type="button"
            className="hb-bet__btn hb-bet__btn--cash"
            disabled={!cashEnabled || panel.phase === PanelBetPhase.CASHING_OUT}
            onClick={onCashOut}
          >
            {panel.phase === PanelBetPhase.CASHING_OUT ? "Cashing out…" : "Cash out"}
          </button>
        ) : (
          <button
            type="button"
            className="hb-bet__btn hb-bet__btn--place"
            disabled={!placeEnabled || panel.phase === PanelBetPhase.PENDING}
            onClick={onPlace}
          >
            {panel.phase === PanelBetPhase.PENDING ? "Placing…" : "Place bet"}
          </button>
        )}
        {(panel.phase === PanelBetPhase.CASHED_OUT ||
          panel.phase === PanelBetPhase.LOST ||
          panel.phase === PanelBetPhase.REJECTED) && (
          <button
            type="button"
            className="hb-bet__btn hb-bet__btn--ghost"
            onClick={() => dispatch({ type: "RESET_IDLE" })}
          >
            Reset
          </button>
        )}
      </div>
    </article>
  );
}
