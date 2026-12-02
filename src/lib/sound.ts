/**
 * Sonidos sintetizados con Web Audio: no hay archivos que descargar.
 * El contexto de audio se crea en el primer gesto del usuario (regla de los navegadores).
 */
let ctx: AudioContext | null = null;
let muted = false;

try {
  muted = typeof localStorage !== "undefined" && localStorage.getItem("kq_muted") === "1";
} catch {
  /* almacenamiento bloqueado: seguimos con sonido */
}

export const isMuted = () => muted;
export function setMuted(v: boolean) {
  muted = v;
  try { localStorage.setItem("kq_muted", v ? "1" : "0"); } catch { /* sin almacenamiento */ }
}

function audio(): AudioContext | null {
  if (muted || typeof window === "undefined") return null;
  ctx ??= new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

function tone(freq: number, start: number, dur: number, type: OscillatorType, gain: number) {
  const a = audio();
  if (!a) return;
  const t = a.currentTime + start;
  const osc = a.createOscillator();
  const g = a.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  osc.frequency.exponentialRampToValueAtTime(freq * 0.6, t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(a.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

/** Golpe de madera al soltar una pieza. */
export const playMove = (steps = 1) => tone(260 + steps * 30, 0, 0.09, "triangle", 0.25);
/** Golpe sordo cuando la pieza no puede moverse. */
export const playBlocked = () => tone(110, 0, 0.12, "sine", 0.3);
export const playHint = () => { tone(660, 0, 0.15, "sine", 0.15); tone(880, 0.1, 0.2, "sine", 0.12); };
/** Arpegio de victoria. */
export const playWin = () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.11, 0.35, "triangle", 0.2));
