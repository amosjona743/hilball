/**
 * Strict 1:1 reference route — serves the uploaded Canvas HTML unchanged via iframe.
 * Source of truth: public/hilball-reference.html (byte-identical to docs/reference/index.html).
 */
export const metadata = {
  title: "HILBALL · Reference",
  description:
    "Unchanged HTML Canvas reference prototype — free play / virtual credits only.",
};

export default function PlayReferencePage() {
  return (
    <iframe
      src="/hilball-reference.html"
      title="HILBALL reference (unchanged Canvas HTML)"
      style={{
        border: 0,
        width: "100vw",
        height: "100vh",
        display: "block",
        background: "#101217",
      }}
      allow="autoplay"
    />
  );
}
