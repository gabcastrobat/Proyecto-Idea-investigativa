/**
 * Genera los niveles del juego con dificultad controlada.
 *
 * Idea: para un conjunto de piezas, se explora TODO el espacio de estados alcanzable,
 * se hace un BFS hacia atrás desde los estados resueltos y así se conoce la distancia
 * óptima de cada estado. Luego se escoge un estado con la distancia deseada.
 * Resultado: niveles cuyo óptimo está garantizado y crece de forma pareja.
 *
 * Uso: npx tsx scripts/generate-levels.ts  (reescribe src/lib/game/levels.data.ts)
 */
import { writeFileSync } from "node:fs";
import { type Board, type Piece, applyMove, buildGrid, isSolved, legalMoves } from "../src/lib/game/engine";
import { solve, stateKey } from "../src/lib/game/solver";

const BOARD: Board = { width: 4, height: 5, goal: { x: 1, y: 3 } };

// RNG con semilla para que el resultado sea reproducible.
let seed = 20261201;
const rand = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32);
const pick = <T,>(arr: T[]) => arr[Math.floor(rand() * arr.length)];

type Shape = [w: number, h: number];
const V: Shape = [1, 2], H: Shape = [2, 1], S: Shape = [1, 1];

function randomLayout(shapes: Shape[]): Piece[] | null {
  for (let tries = 0; tries < 500; tries++) {
    const pieces: Piece[] = [];
    const all: Shape[] = [[2, 2], ...shapes];
    let ok = true;
    for (let id = 0; id < all.length && ok; id++) {
      const [w, h] = all[id];
      const spots: Piece[] = [];
      for (let y = 0; y + h <= BOARD.height; y++)
        for (let x = 0; x + w <= BOARD.width; x++) {
          const cand = { id, w, h, x, y };
          try { buildGrid(BOARD, [...pieces, cand]); spots.push(cand); } catch { /* ocupado */ }
        }
      if (spots.length === 0) ok = false; else pieces.push(pick(spots));
    }
    if (ok) return pieces;
  }
  return null;
}

/** Distancia óptima a la meta de cada estado del componente que contiene `start`. */
function distances(start: Piece[]) {
  const states = new Map<string, Piece[]>([[stateKey(BOARD, start), start]]);
  const queue = [start];
  for (let i = 0; i < queue.length; i++) {
    for (const m of legalMoves(BOARD, queue[i])) {
      const c = applyMove(BOARD, queue[i], m);
      const k = stateKey(BOARD, c);
      if (!states.has(k)) { states.set(k, c); queue.push(c); }
      if (states.size > 300_000) throw new Error("componente demasiado grande");
    }
  }
  // BFS multi-origen desde todos los estados resueltos (los movimientos son reversibles).
  const dist = new Map<string, number>();
  let frontier = [...states.entries()].filter(([, p]) => isSolved(BOARD, p));
  frontier.forEach(([k]) => dist.set(k, 0));
  for (let d = 1; frontier.length; d++) {
    const next: typeof frontier = [];
    for (const [, p] of frontier)
      for (const m of legalMoves(BOARD, p)) {
        const c = applyMove(BOARD, p, m);
        const k = stateKey(BOARD, c);
        if (!dist.has(k)) { dist.set(k, d); next.push([k, c]); }
      }
    frontier = next;
  }
  return { states, dist };
}

const used = new Set<string>();

function levelAt(shapes: Shape[], target: number, tolerance = 2): { pieces: Piece[]; optimal: number } {
  for (let attempt = 0; attempt < 400; attempt++) {
    const layout = randomLayout(shapes);
    if (!layout) continue;
    const { states, dist } = distances(layout);
    for (let delta = 0; delta <= tolerance; delta++) {
      for (const want of [target + delta, target - delta]) {
        const cands = [...dist.entries()].filter(([k, d]) => d === want && !used.has(k));
        if (cands.length === 0) continue;
        const [key] = pick(cands);
        used.add(key);
        const pieces = states.get(key)!;
        const check = solve(BOARD, pieces);
        if (check.path?.length !== want) throw new Error("El solver no coincide con la distancia calculada");
        return { pieces, optimal: want };
      }
    }
  }
  throw new Error(`No encontré un nivel de ${target} movimientos`);
}

function hardestOf(start: Piece[]) {
  const { states, dist } = distances(start);
  let best: [string, number] = ["", -1];
  for (const e of dist) if (e[1] > best[1]) best = e;
  return { pieces: states.get(best[0])!, optimal: best[1] };
}

// Disposición clásica "Huarong Dao" (横刀立马).
const CLASSIC: Piece[] = [
  { id: 0, w: 2, h: 2, x: 1, y: 0 },
  { id: 1, w: 1, h: 2, x: 0, y: 0 },
  { id: 2, w: 1, h: 2, x: 3, y: 0 },
  { id: 3, w: 1, h: 2, x: 0, y: 2 },
  { id: 4, w: 1, h: 2, x: 3, y: 2 },
  { id: 5, w: 2, h: 1, x: 1, y: 2 },
  { id: 6, w: 1, h: 1, x: 1, y: 3 },
  { id: 7, w: 1, h: 1, x: 2, y: 3 },
  { id: 8, w: 1, h: 1, x: 0, y: 4 },
  { id: 9, w: 1, h: 1, x: 3, y: 4 },
];

/** El estado más lejano de la meta para un conjunto de piezas (prueba disposiciones hasta hallar una con solución). */
function hardestOfSet(shapes: Shape[]) {
  let best: { pieces: Piece[]; optimal: number } | null = null;
  for (let i = 0, found = 0; i < 300 && found < 25; i++) {
    const layout = randomLayout(shapes);
    if (!layout) continue;
    const { dist } = distances(layout);
    if (dist.size === 0) continue;
    found++;
    const h = hardestOf(layout);
    if (!best || h.optimal > best.optimal) best = h;
  }
  if (!best) throw new Error("Sin componente con solución");
  return best;
}

type Out = { slug: string; name: string; category: string; pieces: Piece[]; optimal: number };
const levels: Out[] = [];
const add = (slug: string, name: string, category: string, r: { pieces: Piece[]; optimal: number }) => {
  levels.push({ slug, name, category, ...r });
  console.log(`${category.padEnd(11)} ${name.padEnd(24)} óptimo ${r.optimal}`);
};

// Tutorial: pocas piezas, soluciones cortas.
// Tutorial 1 a mano: la pieza dorada baja dos casillas de un solo arrastre hasta la salida.
add("t1", "Primer deslizamiento", "tutorial", {
  pieces: [
    { id: 0, w: 2, h: 2, x: 1, y: 1 },
    { id: 1, w: 1, h: 2, x: 0, y: 0 },
    { id: 2, w: 1, h: 2, x: 3, y: 0 },
  ],
  optimal: 1,
});
add("t2", "Abre el camino", "tutorial", levelAt([S, S, V], 2, 0));
add("t3", "Piensa antes de mover", "tutorial", levelAt([S, S, V, H], 4, 1));

const novato: [string, number][] = [["Calentamiento", 6], ["Pasillo", 8], ["Zigzag", 10], ["Doble puerta", 12], ["Rompecabezas", 14], ["Escalera", 16]];
novato.forEach(([n, t], i) => add(`n${i + 1}`, n, "novato", levelAt([V, V, H, H, H, S, S, S, S], t)));

const inter: [string, number][] = [["Laberinto", 20], ["Embotellamiento", 24], ["Remolino", 28], ["Fortaleza", 32], ["Engranaje", 36], ["Cerrojo", 40]];
inter.forEach(([n, t], i) => add(`i${i + 1}`, n, "intermedio", levelAt([V, V, V, H, H, S, S, S, S], t, 3)));

const exp: [string, number][] = [["Torre de guardia", 45], ["Muralla", 52], ["Ciudadela", 60], ["Último bastión", 68], ["El trono", 75]];
exp.forEach(([n, t], i) => add(`e${i + 1}`, n, "experto", levelAt([V, V, V, V, H, S, S, S, S], t, 4)));

add("c1", "Huarong Dao", "clasicos", { pieces: CLASSIC, optimal: solve(BOARD, CLASSIC).path!.length });
add("c2", "El más lejano", "clasicos", hardestOf(CLASSIC));
add("c3", "Laberinto imposible", "clasicos", hardestOfSet([V, V, V, H, H, S, S, S, S]));

// Pool del desafío diario (no aparece en el mapa de niveles).
const daily: Out[] = [];
for (let i = 0; i < 30; i++) {
  const target = 15 + ((i * 7) % 31); // entre 15 y 45, mezclado
  const r = levelAt(i % 2 ? [V, V, V, H, H, S, S, S, S] : [V, V, V, V, H, S, S, S, S], target, 4);
  daily.push({ slug: `d${i + 1}`, name: `Desafío #${i + 1}`, category: "diario", ...r });
}
console.log(`diario: ${daily.length} tableros (${daily.map((d) => d.optimal).join(", ")})`);

const strip = (l: Out) => ({ ...l, pieces: l.pieces.map(({ id, w, h, x, y }) => ({ id, w, h, x, y })) });
writeFileSync(
  new URL("../src/lib/game/levels.data.ts", import.meta.url),
  `// ARCHIVO GENERADO por scripts/generate-levels.ts — no editar a mano.\n` +
    `import type { RawLevel } from "./levels";\n\n` +
    `export const RAW_LEVELS: RawLevel[] = ${JSON.stringify(levels.map(strip))};\n\n` +
    `export const RAW_DAILY: RawLevel[] = ${JSON.stringify(daily.map(strip))};\n`,
);
console.log("OK → src/lib/game/levels.data.ts");
