"use client";

import { PageShell, Panel } from "../../components/shell/PageShell";

export default function NotificationsPage() {
  return (
    <PageShell title="Notifications" subtitle="System alerts for your account. No fake promotional spam.">
      <Panel>
        <p style={{ margin: 0, color: "var(--hb-muted)" }}>
          No notifications yet. When the notification service is wired, real alerts will appear here.
        </p>
      </Panel>
    </PageShell>
  );
}
