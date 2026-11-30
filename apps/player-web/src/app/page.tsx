import { tokens } from "@hilball/ui";

export default function HomePage() {
  return (
    <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: "2rem" }}>
      <div style={{ textAlign: "center", maxWidth: 560 }}>
        <p style={{ letterSpacing: "0.2em", color: tokens.color.gold, marginBottom: "0.75rem" }}>
          {tokens.brand.name}
        </p>
        <h1 style={{ fontSize: "2.5rem", margin: "0 0 0.75rem" }}>{tokens.brand.slogan}</h1>
        <p style={{ opacity: 0.8, margin: 0 }}>
          Player web scaffold (Phase 1). Demo play only — real-money wagering is disabled until
          licences and certifications are complete.
        </p>
      </div>
    </main>
  );
}
