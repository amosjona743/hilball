"use client";

import { FormEvent, useEffect, useState } from "react";
import { PageShell, Panel, PrimaryButton, Field, inputStyle } from "../../components/shell/PageShell";
import { makeId } from "../../lib/demo/storage";

type Ticket = {
  id: string;
  subject: string;
  body: string;
  at: string;
  status: "OPEN";
};

const KEY = "hilball_support_tickets";

export default function SupportPage() {
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [ok, setOk] = useState<string | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) setTickets(JSON.parse(raw) as Ticket[]);
    } catch {
      /* ignore */
    }
  }, []);

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const ticket: Ticket = {
      id: makeId("ticket"),
      subject: subject.trim() || "Support request",
      body: body.trim(),
      at: new Date().toISOString(),
      status: "OPEN",
    };
    const next = [ticket, ...tickets].slice(0, 50);
    setTickets(next);
    localStorage.setItem(KEY, JSON.stringify(next));
    setSubject("");
    setBody("");
    setOk("Ticket saved locally on this device. Live support routing is not connected yet.");
  }

  return (
    <PageShell title="Help / Support" subtitle="Ask a question or review local tickets. No dead ends.">
      <Panel>
        <form onSubmit={onSubmit}>
          <Field label="Subject">
            <input style={inputStyle} value={subject} onChange={(e) => setSubject(e.target.value)} required />
          </Field>
          <Field label="Message">
            <textarea
              style={{ ...inputStyle, minHeight: 110, resize: "vertical" }}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              required
            />
          </Field>
          <PrimaryButton type="submit">Submit ticket</PrimaryButton>
        </form>
        {ok ? <p style={{ color: "var(--hb-accent)", fontSize: "0.88rem" }}>{ok}</p> : null}
      </Panel>
      <Panel>
        <h2 style={{ marginTop: 0, fontSize: "1rem" }}>Your tickets</h2>
        {tickets.length === 0 ? (
          <p style={{ margin: 0, color: "var(--hb-muted)" }}>No tickets yet.</p>
        ) : (
          <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: "0.45rem" }}>
            {tickets.map((t) => (
              <li
                key={t.id}
                style={{
                  padding: "0.6rem",
                  borderRadius: 8,
                  background: "var(--hb-input)",
                  border: "1px solid var(--hb-border)",
                  fontSize: "0.88rem",
                }}
              >
                <strong>{t.subject}</strong>
                <div style={{ color: "var(--hb-muted)", marginTop: 4 }}>
                  {t.status} · {new Date(t.at).toLocaleString()}
                </div>
                <p style={{ margin: "0.4rem 0 0", whiteSpace: "pre-wrap" }}>{t.body}</p>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </PageShell>
  );
}
