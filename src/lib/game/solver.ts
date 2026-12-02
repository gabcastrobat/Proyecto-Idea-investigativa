/**
 * Solver por búsqueda en anchura (BFS).
 *
 * BFS garantiza el camino más corto, así que sirve para dos cosas:
 *  1. Calcular el número óptimo de movimientos de cada nivel (base de las estrellas).
 *  2. Dar pistas: la pista es el primer movimiento del camino óptimo desde el estado actual.
 *
 * Truco clave: dos piezas con la misma forma son intercambiables, así que el estado
 * se identifica por "qué forma ocupa cada casilla" y no por el id de cada pieza.
 * Eso reduce muchísimo el número de estados (el Huarong clásico baja a unas decenas de miles).
 */
import { type Board, type Move, type Piece, MAIN_PIECE, applyMove, buildGrid, isSolved, legalMoves } from "./engine";

export function stateKey(board: Board, pieces: readonly Piece[]): string {
  const grid = buildGrid(board, pieces);
  const shapeOf = new Map<number, string>();
  for (const p of pieces) {
    // La pieza principal tiene su propia letra aunque comparta forma con otra.
    shapeOf.set(p.id, p.id === MAIN_PIECE ? "M" : String.fromCharCode(97 + ((p.w * 7 + p.h) % 26)));
  }
  let key = "";
  for (let i = 0; i < grid.length; i++) key += grid[i] === -1 ? "." : shapeOf.get(grid[i]);
  return key;
}

export interface SolveResult {
  /** Camino óptimo de movimientos, o null si no tiene solución. */
  path: Move[] | null;
  explored: number;
}

export function solve(board: Board, start: readonly Piece[], maxStates = 400_000): SolveResult {
  if (isSolved(board, start)) return { path: [], explored: 1 };

  const startKey = stateKey(board, start);
  const parent = new Map<string, { prev: string; move: Move } | null>([[startKey, null]]);
  let frontier: { key: string; pieces: readonly Piece[] }[] = [{ key: startKey, pieces: start }];

  while (frontier.length > 0) {
    const next: typeof frontier = [];
    for (const node of frontier) {
      for (const move of legalMoves(board, node.pieces)) {
        const child = applyMove(board, node.pieces, move);
        const key = stateKey(board, child);
        if (parent.has(key)) continue;
        parent.set(key, { prev: node.key, move });
        if (isSolved(board, child)) {
          const path: Move[] = [];
          let k: string = key;
          for (let link = parent.get(k); link; link = parent.get(k)) {
            path.push(link.move);
            k = link.prev;
          }
          return { path: path.reverse(), explored: parent.size };
        }
        if (parent.size > maxStates) throw new Error("El nivel es demasiado grande para el solver");
        next.push({ key, pieces: child });
      }
    }
    frontier = next;
  }
  return { path: null, explored: parent.size };
}

/** Siguiente movimiento óptimo desde un estado (para el sistema de pistas). */
export function nextHint(board: Board, pieces: readonly Piece[]): Move | null {
  const { path } = solve(board, pieces);
  return path && path.length > 0 ? path[0] : null;
}
