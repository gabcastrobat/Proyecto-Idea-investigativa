/**
 * Motor puro de Klotski (sin React, sin base de datos).
 *
 * Lo usan tanto el navegador (para mover piezas al instante) como el servidor
 * (para volver a jugar las jugadas que manda el cliente y confirmar que la
 * victoria es real). Por eso no depende de nada externo.
 *
 * Convención de "movimiento": deslizar UNA pieza en UNA dirección cualquier
 * número de casillas libres cuenta como 1 movimiento (igual que un arrastre).
 */

export type Dir = "U" | "D" | "L" | "R";

export interface Piece {
  id: number;
  w: number;
  h: number;
  x: number;
  y: number;
}

export interface Board {
  width: number;
  height: number;
  /** Posición (esquina superior izquierda) donde debe quedar la pieza 0 para ganar. */
  goal: { x: number; y: number };
}

export interface Move {
  piece: number;
  dir: Dir;
  steps: number;
}

/** Acción que manda el cliente: un movimiento o deshacer el último. */
export type Action = Move | "UNDO";

export const DIRS: Record<Dir, { dx: number; dy: number }> = {
  U: { dx: 0, dy: -1 },
  D: { dx: 0, dy: 1 },
  L: { dx: -1, dy: 0 },
  R: { dx: 1, dy: 0 },
};

export const MAIN_PIECE = 0;

export class IllegalMoveError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "IllegalMoveError";
  }
}

/** Construye la grilla de ocupación; lanza error si hay solapes o piezas fuera del tablero. */
export function buildGrid(board: Board, pieces: readonly Piece[]): Int16Array {
  const grid = new Int16Array(board.width * board.height).fill(-1);
  for (const p of pieces) {
    if (p.w < 1 || p.h < 1 || p.x < 0 || p.y < 0 || p.x + p.w > board.width || p.y + p.h > board.height) {
      throw new IllegalMoveError(`La pieza ${p.id} queda fuera del tablero`);
    }
    for (let yy = p.y; yy < p.y + p.h; yy++) {
      for (let xx = p.x; xx < p.x + p.w; xx++) {
        const i = yy * board.width + xx;
        if (grid[i] !== -1) throw new IllegalMoveError(`Las piezas ${grid[i]} y ${p.id} se solapan`);
        grid[i] = p.id;
      }
    }
  }
  return grid;
}

/** Valida que un nivel esté bien formado (ids únicos, pieza 0 existe, sin solapes). */
export function validateLayout(board: Board, pieces: readonly Piece[]): void {
  const ids = new Set(pieces.map((p) => p.id));
  if (ids.size !== pieces.length) throw new Error("Ids de pieza repetidos");
  const main = pieces.find((p) => p.id === MAIN_PIECE);
  if (!main) throw new Error("Falta la pieza principal (id 0)");
  if (board.goal.x + main.w > board.width || board.goal.y + main.h > board.height) {
    throw new Error("La meta no cabe en el tablero");
  }
  buildGrid(board, pieces);
}

function findPiece(pieces: readonly Piece[], id: number): Piece {
  const p = pieces.find((q) => q.id === id);
  if (!p) throw new IllegalMoveError(`No existe la pieza ${id}`);
  return p;
}

/** Cuántas casillas puede deslizarse una pieza en una dirección (0 = bloqueada). */
export function maxSteps(board: Board, pieces: readonly Piece[], pieceId: number, dir: Dir, grid?: Int16Array): number {
  const g = grid ?? buildGrid(board, pieces);
  const p = findPiece(pieces, pieceId);
  const { dx, dy } = DIRS[dir];
  let steps = 0;
  // Avanza casilla a casilla revisando solo el "frente" de la pieza.
  for (;;) {
    const n = steps + 1;
    let free = true;
    if (dx !== 0) {
      const col = dx > 0 ? p.x + p.w - 1 + n : p.x - n;
      if (col < 0 || col >= board.width) break;
      for (let yy = p.y; yy < p.y + p.h; yy++) {
        if (g[yy * board.width + col] !== -1) { free = false; break; }
      }
    } else {
      const row = dy > 0 ? p.y + p.h - 1 + n : p.y - n;
      if (row < 0 || row >= board.height) break;
      for (let xx = p.x; xx < p.x + p.w; xx++) {
        if (g[row * board.width + xx] !== -1) { free = false; break; }
      }
    }
    if (!free) break;
    steps = n;
  }
  return steps;
}

/** Aplica un movimiento y devuelve un estado NUEVO. Lanza IllegalMoveError si no es válido. */
export function applyMove(board: Board, pieces: readonly Piece[], move: Move): Piece[] {
  if (!Number.isInteger(move.steps) || move.steps < 1) {
    throw new IllegalMoveError("Un movimiento debe avanzar al menos una casilla");
  }
  if (!(move.dir in DIRS)) throw new IllegalMoveError("Dirección inválida");
  const allowed = maxSteps(board, pieces, move.piece, move.dir);
  if (move.steps > allowed) {
    throw new IllegalMoveError(`La pieza ${move.piece} no puede avanzar ${move.steps} hacia ${move.dir} (máx. ${allowed})`);
  }
  const { dx, dy } = DIRS[move.dir];
  return pieces.map((p) =>
    p.id === move.piece ? { ...p, x: p.x + dx * move.steps, y: p.y + dy * move.steps } : p,
  );
}

export function isSolved(board: Board, pieces: readonly Piece[]): boolean {
  const main = pieces.find((p) => p.id === MAIN_PIECE);
  return !!main && main.x === board.goal.x && main.y === board.goal.y;
}

/** Todos los movimientos legales desde un estado (cada distancia posible cuenta aparte). */
export function legalMoves(board: Board, pieces: readonly Piece[]): Move[] {
  const grid = buildGrid(board, pieces);
  const out: Move[] = [];
  for (const p of pieces) {
    for (const dir of ["U", "D", "L", "R"] as Dir[]) {
      const max = maxSteps(board, pieces, p.id, dir, grid);
      for (let s = 1; s <= max; s++) out.push({ piece: p.id, dir, steps: s });
    }
  }
  return out;
}

export interface ReplayResult {
  pieces: Piece[];
  /** Movimientos efectivos tras aplicar los deshacer. */
  path: Move[];
  undoCount: number;
  solved: boolean;
}

/**
 * Reproduce una lista de acciones desde el estado inicial.
 * Es lo que usa el servidor para no confiar en el cliente: si alguna acción es
 * ilegal, lanza IllegalMoveError; si se intenta mover después de ganar, también.
 */
export function replay(board: Board, initial: readonly Piece[], actions: readonly Action[]): ReplayResult {
  const history: Piece[][] = [initial.map((p) => ({ ...p }))];
  const path: Move[] = [];
  let undoCount = 0;
  for (const action of actions) {
    const current = history[history.length - 1];
    if (isSolved(board, current)) throw new IllegalMoveError("El tablero ya estaba resuelto");
    if (action === "UNDO") {
      if (history.length === 1) throw new IllegalMoveError("No hay nada que deshacer");
      history.pop();
      path.pop();
      undoCount++;
      continue;
    }
    history.push(applyMove(board, current, action));
    path.push(action);
  }
  const pieces = history[history.length - 1];
  return { pieces, path, undoCount, solved: isSolved(board, pieces) };
}
