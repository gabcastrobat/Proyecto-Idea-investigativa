/**
 * Reglas puras de progresión (sin base de datos): niveles por XP, rangos,
 * recompensas de cada minijuego y límites anti-trampa. Se usan en el servidor
 * y en el navegador, y se prueban en tests/progress.test.ts.
 */

export const GAMES = ["bloques", "pulso", "tubos"] as const;
export type GameKey = (typeof GAMES)[number];

export const GAME_INFO: Record<GameKey, { title: string; tagline: string; href: string; unit: string }> = {
  bloques: { title: "Bloques Musgo", tagline: "Encaja piezas y limpia filas y columnas.", href: "/arcade/bloques", unit: "pts" },
  pulso: { title: "Pulso Neón", tagline: "Toca para saltar. Esquiva púas al ritmo.", href: "/arcade/pulso", unit: "m" },
  tubos: { title: "Tubos de Ensayo", tagline: "Ordena los líquidos: un color por tubo.", href: "/arcade/tubos", unit: "nivel" },
};

export const bestLabel = (game: GameKey, best: number) =>
  best ? `Récord: ${game === "tubos" ? `nivel ${best}` : `${best} ${GAME_INFO[game].unit}`}` : "¡Nuevo!";

/** XP total necesaria para llegar al nivel n (n ≥ 1). 1→0, 2→100, 3→300, 4→600, 5→1000… */
export const xpForLevel = (n: number) => 50 * n * (n - 1);

export function levelFromXp(xp: number) {
  let level = 1;
  while (xpForLevel(level + 1) <= xp) level++;
  const base = xpForLevel(level);
  const next = xpForLevel(level + 1);
  return { level, current: xp - base, needed: next - base, progress: (xp - base) / (next - base) };
}

const RANKS: { from: number; name: string; icon: string }[] = [
  { from: 1, name: "Espora", icon: "✦" },
  { from: 3, name: "Brote", icon: "🌱" },
  { from: 5, name: "Musgo", icon: "🌿" },
  { from: 8, name: "Helecho", icon: "🪴" },
  { from: 11, name: "Liquen Neón", icon: "🧪" },
  { from: 15, name: "Bosque", icon: "🌲" },
  { from: 20, name: "Guardián del Bosque", icon: "🛡️" },
];

export function rankFor(level: number) {
  return [...RANKS].reverse().find((r) => level >= r.from)!;
}

/** Máximo de segundas oportunidades (preguntas) por partida. */
export const MAX_REVIVES = 2;

/** Recompensa por terminar una partida arcade. */
export function arcadeReward(game: GameKey, score: number, opts: { level?: number; won?: boolean } = {}) {
  let xp = 5; // por jugar
  if (game === "bloques") xp += Math.min(120, Math.floor(score / 25));
  if (game === "pulso") xp += Math.min(120, Math.floor(score / 5));
  if (game === "tubos" && opts.won) xp += Math.min(80, 20 + 2 * (opts.level ?? 1));
  return { xp, coins: Math.floor(xp / 4) };
}

/**
 * Puntaje máximo creíble según el tiempo que midió el servidor.
 * No es infalible (el juego corre en el navegador), pero frena envíos absurdos.
 */
export function maxPlausibleScore(game: GameKey, seconds: number): number {
  if (game === "bloques") return 300 + seconds * 90;
  if (game === "pulso") return 20 + seconds * 32;
  return 1; // tubos: solo 0 (perdió) o 1 (ganó el nivel)
}

/** Segundos mínimos para resolver un nivel de tubos (evita envíos automáticos). */
export const minTubosSeconds = (level: number) => Math.min(15, Math.ceil(level / 2) + 1);

export const QUIZ_REWARD = {
  practice: { correct: { xp: 15, coins: 5 }, wrong: { xp: 2, coins: 0 } },
  revive: { correct: { xp: 10, coins: 3 }, wrong: { xp: 2, coins: 0 } },
} as const;

export const klotskiReward = (stars: number, daily: boolean) => ({ xp: 10 * stars + (daily ? 20 : 0), coins: 3 * stars });

/** Precio de una pista de Huarong en esporas. */
export const HINT_PRICE = 40;

export const MISSION_REWARD = { xp: 100, coins: 30 };
