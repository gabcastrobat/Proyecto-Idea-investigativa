/** Marca pixelada de 4×4 (lima y musgo), inspirada en la paleta Cyber Moss. */
const PATTERN = ["on", "on", "mo", "", "on", "", "on", "mo", "mo", "on", "on", "", "", "mo", "", "on"];

export function Logo() {
  return (
    <span className="logo-mark" aria-hidden>
      {PATTERN.map((c, i) => <span key={i} className={c} />)}
    </span>
  );
}
