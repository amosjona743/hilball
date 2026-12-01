"use client";

export function HistoryStrip({ history }: { history: number[] }) {
  return (
    <div className="hb-ref__history" id="history" aria-label="Recent multipliers">
      {history.map((x, i) => (
        <span
          key={`${x}-${i}`}
          className={x <= 1.01 ? "hb-ref__chip hb-ref__chip--bust" : "hb-ref__chip"}
        >
          {x.toFixed(2)}×
        </span>
      ))}
    </div>
  );
}
