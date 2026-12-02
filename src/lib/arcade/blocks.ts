/**
 * Bloques Musgo — reglas puras del puzzle de bloques en cuadrícula 8×8.
 * Colocas piezas; cada fila o columna llena se limpia y da puntos.
 * Pierdes cuando ninguna de las piezas disponibles cabe.
 */
export const SIZE = 8;

export type Grid = number[]; // SIZE*SIZE; 0 = vacío, 1..3 = color
export type Cell = [row: number, col: number];

export interface Shape { id: string; cells: Cell[]; h: number; w: number }

function shape(id: string, rows: string[]): Shape {
  const cells: Cell[] = [];
  rows.forEach((r, i) => [...r].forEach((ch, j) => ch === "#" && cells.push([i, j])));
  return { id, cells, h: rows.length, w: Math.max(...rows.map((r) => r.length)) };
}

export const SHAPES: Shape[] = [
  shape("1", ["#"]),
  shape("2h", ["##"]), shape("2v", ["#", "#"]),
  shape("3h", ["###"]), shape("3v", ["#", "#", "#"]),
  shape("4h", ["####"]), shape("4v", ["#", "#", "#", "#"]),
  shape("5h", ["#####"]), shape("5v", ["#", "#", "#", "#", "#"]),
  shape("sq2", ["##", "##"]), shape("sq3", ["###", "###", "###"]),
  shape("L1", ["#.", "#.", "##"]), shape("L2", ["###", "#.."]), shape("L3", ["##", ".#", ".#"]), shape("L4", ["..#", "###"]),
  shape("c1", ["##", "#."]), shape("c2", ["##", ".#"]), shape("c3", ["#.", "##"]), shape("c4", [".#", "##"]),
  shape("T1", ["###", ".#."]), shape("T2", [".#.", "###"]),
  shape("S1", [".##", "##."]), shape("Z1", ["##.", ".##"]),
  shape("r23", ["##", "##", "##"]), shape("r32", ["###", "###"]),
];

/** Peso de aparición: las piezas grandes salen menos. */
const weight = (s: Shape) => (s.cells.length <= 3 ? 3 : s.cells.length <= 5 ? 2 : 1);
const SMALL = SHAPES.filter((s) => s.cells.length <= 3);

export const emptyGrid = (): Grid => Array(SIZE * SIZE).fill(0);
export const at = (g: Grid, r: number, c: number) => g[r * SIZE + c];

export function canPlace(g: Grid, s: Shape, r: number, c: number): boolean {
  return s.cells.every(([dr, dc]) => {
    const rr = r + dr, cc = c + dc;
    return rr >= 0 && rr < SIZE && cc >= 0 && cc < SIZE && at(g, rr, cc) === 0;
  });
}

export function anyFit(g: Grid, s: Shape): boolean {
  for (let r = 0; r <= SIZE - s.h; r++) for (let c = 0; c <= SIZE - s.w; c++) if (canPlace(g, s, r, c)) return true;
  return false;
}

/** Filas y columnas que quedarían completas si se coloca la pieza (para el resaltado previo). */
export function linesAfter(g: Grid, s: Shape, r: number, c: number) {
  const next = g.slice();
  s.cells.forEach(([dr, dc]) => (next[(r + dr) * SIZE + c + dc] = 9));
  return fullLines(next);
}

function fullLines(g: Grid) {
  const rows: number[] = [], cols: number[] = [];
  for (let i = 0; i < SIZE; i++) {
    let rf = true, cf = true;
    for (let j = 0; j < SIZE; j++) {
      if (!at(g, i, j)) rf = false;
      if (!at(g, j, i)) cf = false;
    }
    if (rf) rows.push(i);
    if (cf) cols.push(i);
  }
  return { rows, cols };
}

export const lineBonus = (lines: number, combo: number) => (lines ? 10 * lines * (lines + 1) * (1 + 0.5 * Math.min(combo, 6)) : 0);

export interface PlaceResult { grid: Grid; cleared: number[]; lines: number; points: number }

/** Coloca la pieza, limpia líneas y calcula los puntos. `combo` = jugadas seguidas limpiando antes de esta. */
export function place(g: Grid, s: Shape, r: number, c: number, color: number, combo: number): PlaceResult {
  if (!canPlace(g, s, r, c)) throw new Error("No cabe");
  const grid = g.slice();
  s.cells.forEach(([dr, dc]) => (grid[(r + dr) * SIZE + c + dc] = color));
  const { rows, cols } = fullLines(grid);
  const cleared = new Set<number>();
  rows.forEach((row) => { for (let j = 0; j < SIZE; j++) cleared.add(row * SIZE + j); });
  cols.forEach((col) => { for (let i = 0; i < SIZE; i++) cleared.add(i * SIZE + col); });
  cleared.forEach((i) => (grid[i] = 0));
  const lines = rows.length + cols.length;
  return { grid, cleared: [...cleared], lines, points: s.cells.length + Math.round(lineBonus(lines, combo)) };
}

export function randomShape(rand: () => number, pool = SHAPES): Shape {
  const total = pool.reduce((a, s) => a + weight(s), 0);
  let x = rand() * total;
  for (const s of pool) {
    x -= weight(s);
    if (x <= 0) return s;
  }
  return pool[pool.length - 1];
}

/** Tres piezas nuevas; intenta que al menos una quepa para no perder injustamente. */
export function newTray(g: Grid, rand: () => number = Math.random): Shape[] {
  let tray: Shape[] = [];
  for (let attempt = 0; attempt < 12; attempt++) {
    tray = [randomShape(rand), randomShape(rand), randomShape(rand)];
    if (tray.some((s) => anyFit(g, s))) return tray;
  }
  return [randomShape(rand, SMALL), randomShape(rand, SMALL), SHAPES[0]];
}

export const isGameOver = (g: Grid, tray: (Shape | null)[]) => tray.every((s) => !s || !anyFit(g, s));

/** Segunda oportunidad: limpia las 2 filas y 2 columnas más llenas y entrega piezas pequeñas. */
export function reviveBoard(g: Grid, rand: () => number = Math.random): { grid: Grid; tray: Shape[] } {
  const grid = g.slice();
  const fill = (get: (i: number, j: number) => number) =>
    Array.from({ length: SIZE }, (_, i) => ({ i, n: Array.from({ length: SIZE }, (_, j) => (get(i, j) ? 1 : 0) as number).reduce((a, b) => a + b, 0) }))
      .sort((a, b) => b.n - a.n)
      .slice(0, 2)
      .map((x) => x.i);
  const rows = fill((i, j) => at(g, i, j));
  const cols = fill((i, j) => at(g, j, i));
  rows.forEach((r) => { for (let j = 0; j < SIZE; j++) grid[r * SIZE + j] = 0; });
  cols.forEach((c) => { for (let i = 0; i < SIZE; i++) grid[i * SIZE + c] = 0; });
  return { grid, tray: [randomShape(rand, SMALL), randomShape(rand, SMALL), randomShape(rand, SMALL)] };
}
