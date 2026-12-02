/**
 * Puntuación y estrellas. Todo se calcula en el servidor con datos verificados
 * (movimientos reales del replay + tiempo medido por el servidor).
 */

export interface RunStats {
  moves: number;
  optimal: number;
  seconds: number;
  hintsUsed: number;
}

/**
 * Estrellas:
 *  3 → solución óptima SIN pistas (si usaste pistas, el máximo es 2).
 *  2 → hasta un 50 % más de movimientos que el óptimo.
 *  1 → resuelto.
 */
export function starsFor({ moves, optimal, hintsUsed }: RunStats): 1 | 2 | 3 {
  if (moves <= optimal && hintsUsed === 0) return 3;
  if (moves <= Math.ceil(optimal * 1.5)) return 2;
  return 1;
}

/** Tiempo "de referencia": unos 3 segundos por movimiento óptimo, mínimo 10 s. */
export const targetSeconds = (optimal: number) => Math.max(10, optimal * 3);

/**
 * Puntaje (máx. 1700):
 *  - Eficiencia: hasta 1000 según óptimo/movimientos.
 *  - Velocidad: hasta 500 si terminas dentro del tiempo de referencia.
 *  - Sin pistas: +200.  Cada pista resta 100.
 */
export function scoreFor(stats: RunStats): number {
  const efficiency = Math.round(1000 * Math.min(1, stats.optimal / Math.max(1, stats.moves)));
  const speed = Math.round(500 * Math.min(1, targetSeconds(stats.optimal) / Math.max(1, stats.seconds)));
  const hints = stats.hintsUsed === 0 ? 200 : -100 * stats.hintsUsed;
  return Math.max(50, efficiency + speed + hints);
}
