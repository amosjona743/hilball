export default function AdminHomePage() {
  return (
    <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: "2rem" }}>
      <div style={{ textAlign: "center", maxWidth: 560 }}>
        <p style={{ letterSpacing: "0.2em", color: "#D4AF37", marginBottom: "0.75rem" }}>HILBALL</p>
        <h1 style={{ fontSize: "2rem", margin: "0 0 0.75rem" }}>Admin console scaffold</h1>
        <p style={{ opacity: 0.8, margin: 0 }}>
          Phase 1 placeholder. Real-money controls stay gated off until external approvals.
        </p>
      </div>
    </main>
  );
}
