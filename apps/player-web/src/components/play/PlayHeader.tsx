"use client";

export function PlayHeader({ balance }: { balance: number }) {
  return (
    <header className="hb-ref__header">
      <div>
        <h1 className="hb-ref__logo">HILBALL</h1>
        <small className="hb-ref__tag">FREE PLAY / VIRTUAL CREDITS</small>
      </div>
      <div className="hb-ref__balance-wrap">
        <small className="hb-ref__balance-label">BALANCE</small>
        <strong className="hb-ref__balance" id="balance">
          {Math.floor(balance).toLocaleString()}
        </strong>
      </div>
    </header>
  );
}
