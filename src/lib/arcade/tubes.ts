/**
 * Tubos de Ensayo — reglas puras del juego de ordenar líquidos.
 * Cada tubo guarda colores de abajo hacia arriba. Solo puedes verter sobre
 * un tubo vacío o sobre el mismo color, y si hay espacio. Ganas cuando cada
 * tubo está vacío o lleno de un solo color.
 *
 * Los niveles se generan con una semilla (todos los jugadores ven el mismo
 * nivel N) y un solucionador garantiza que tengan solución.
 */
export type Tube = number[];

export const CAPACITY = 4;

/** Generador pseudoaleatorio con semilla (mulberry32). */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const colorsForLevel = (level: number) => Math.min(3 + Math.floor((level - 1) / 2), 10);

const top = (t: Tube) => t[t.length - 1];

/** Cuántas unidades del mismo color hay arriba del tubo. */
export function topRun(t: Tube): number {
  if (!t.length) return 0;
  let n = 1;
  while (n < t.length && t[t.length - 1 - n] === top(t)) n++;
  return n;
}

export function canPour(tubes: Tube[], from: number, to: number, cap = CAPACITY): boolean {
  if (from === to) return false;
  const a = tubes[from], b = tubes[to];
  if (!a.length || b.length >= cap) return false;
  return !b.length || top(b) === top(a);
}

export function pour(tubes: Tube[], from: number, to: number, cap = CAPACITY): Tube[] {
  if (!canPour(tubes, from, to, cap)) throw new Error("Movimiento inválido");
  const next = tubes.map((t) => t.slice());
  const n = Math.min(topRun(next[from]), cap - next[to].length);
  for (let i = 0; i < n; i++) next[to].push(next[from].pop()!);
  return next;
}

export const isComplete = (t: Tube, cap = CAPACITY) => t.length === cap && t.every((c) => c === t[0]);
export const isSolved = (tubes: Tube[], cap = CAPACITY) => tubes.every((t) => !t.length || isComplete(t, cap));

/** Movimientos que tienen sentido (descarta vaciar un tubo de un solo color en otro vacío). */
export function usefulMoves(tubes: Tube[], cap = CAPACITY): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i < tubes.length; i++) {
    const a = tubes[i];
    if (!a.length || isComplete(a, cap)) continue;
    const uniform = topRun(a) === a.length;
    let triedEmpty = false;
    for (let j = 0; j < tubes.length; j++) {
      if (!canPour(tubes, i, j, cap)) continue;
      if (!tubes[j].length) {
        if (uniform || triedEmpty) continue; // inútil o repetido (todos los vacíos son iguales)
        triedEmpty = true;
      }
      out.push([i, j]);
    }
  }
  return out;
}

const key = (tubes: Tube[]) => tubes.map((t) => t.join(",")).sort().join("|");

/**
 * Busca una solución con DFS ordenado por heurística. Devuelve la lista de
 * movimientos o null si no la encuentra dentro del límite de nodos.
 */
export function solve(start: Tube[], cap = CAPACITY, nodeLimit = 60_000): [number, number][] | null {
  const seen = new Set<string>();
  const path: [number, number][] = [];
  let nodes = 0;
  const score = (tubes: Tube[], [i, j]: [number, number]) => {
    const b = tubes[j];
    let s = 0;
    if (b.length) s += 10 + topRun(b); // apilar sobre el mismo color
    if (b.length + topRun(tubes[i]) >= cap && b.length && topRun(b) === b.length) s += 20; // completa un tubo
    if (topRun(tubes[i]) === tubes[i].length) s -= 5;
    return -s;
  };
  const dfs = (tubes: Tube[]): boolean => {
    if (isSolved(tubes, cap)) return true;
    if (++nodes > nodeLimit) return false;
    const k = key(tubes);
    if (seen.has(k)) return false;
    seen.add(k);
    const moves = usefulMoves(tubes, cap).sort((a, b) => score(tubes, a) - score(tubes, b));
    for (const m of moves) {
      path.push(m);
      if (dfs(pour(tubes, m[0], m[1], cap))) return true;
      path.pop();
    }
    return false;
  };
  return dfs(start) ? path.slice() : null;
}

export interface TubesLevel { level: number; tubes: Tube[]; moveLimit: number; solution: number }

/** Nivel determinista a partir de su número; siempre con solución verificada. */
export function generateLevel(level: number): TubesLevel {
  const colors = colorsForLevel(level);
  for (let k = 0; k < 200; k++) {
    const rand = rng(level * 7919 + k * 104729 + 17);
    const units: number[] = [];
    for (let c = 1; c <= colors; c++) for (let i = 0; i < CAPACITY; i++) units.push(c);
    for (let i = units.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [units[i], units[j]] = [units[j], units[i]];
    }
    const tubes: Tube[] = [];
    for (let c = 0; c < colors; c++) tubes.push(units.slice(c * CAPACITY, (c + 1) * CAPACITY));
    tubes.push([], []);
    if (tubes.some((t) => isComplete(t))) continue; // que no arranque con tubos ya resueltos
    const sol = solve(tubes);
    if (!sol) continue;
    const moveLimit = Math.ceil(sol.length * 1.35) + 4;
    return { level, tubes, moveLimit, solution: sol.length };
  }
  throw new Error(`No se pudo generar el nivel ${level}`);
}

/** Paleta de líquidos (índice 1..10). Mantiene el lima y el musgo de la marca. */
export const LIQUIDS = ["", "#d7ff44", "#386641", "#f2f2f2", "#ff7a66", "#5ec8ff", "#b48cff", "#ffb547", "#ff5fa8", "#2fd4a6", "#8a8f87"];
