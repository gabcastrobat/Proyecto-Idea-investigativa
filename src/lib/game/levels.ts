import type { Board, Piece } from "./engine";
import { RAW_DAILY, RAW_LEVELS } from "./levels.data";

export type Category = "tutorial" | "novato" | "intermedio" | "experto" | "clasicos" | "diario";

export interface RawLevel {
  slug: string;
  name: string;
  category: string;
  pieces: Piece[];
  optimal: number;
}

export interface Level extends RawLevel {
  /** Número de orden (1, 2, 3…). Es lo que se guarda en la base de datos. */
  id: number;
  category: Category;
  board: Board;
  /** Pasos del tutorial que se muestran encima del tablero. */
  tutorial?: string[];
}

export const BOARD_4x5: Board = { width: 4, height: 5, goal: { x: 1, y: 3 } };

export const CATEGORIES: { key: Exclude<Category, "diario">; label: string; blurb: string }[] = [
  { key: "tutorial", label: "Tutorial", blurb: "Aprende a mover las piezas" },
  { key: "novato", label: "Novato", blurb: "Pocas piezas, ideas claras" },
  { key: "intermedio", label: "Intermedio", blurb: "Hay que planear varias jugadas" },
  { key: "experto", label: "Experto", blurb: "Tableros llenos y caminos largos" },
  { key: "clasicos", label: "Clásicos", blurb: "Huarong Dao y los tableros más lejanos de la meta" },
];

const TUTORIAL_STEPS: Record<string, string[]> = {
  t1: [
    "La pieza dorada es tu objetivo: llévala hasta la ranura de salida, abajo en el centro.",
    "Arrastra una pieza con el dedo o el mouse. Solo se mueve en línea recta y hacia espacios libres.",
  ],
  t2: [
    "Algo tapa el camino. Mueve primero las piezas que estorban.",
    "Deslizar una pieza varias casillas en la misma dirección cuenta como UN movimiento.",
  ],
  t3: [
    "Mientras menos movimientos uses, más estrellas ganas: 3 estrellas = solución óptima.",
    "¿Te equivocaste? Usa Deshacer. ¿Te atascaste? Pide una pista (en el tutorial son gratis).",
  ],
};

export const LEVELS: Level[] = RAW_LEVELS.map((l, i) => ({
  ...l,
  id: i + 1,
  category: l.category as Category,
  board: BOARD_4x5,
  tutorial: TUTORIAL_STEPS[l.slug],
}));

export const DAILY_POOL: Level[] = RAW_DAILY.map((l, i) => ({
  ...l,
  id: 1000 + i, // ids del pool diario: no chocan con los niveles normales
  category: "diario" as const,
  board: BOARD_4x5,
}));

export function getLevel(id: number): Level | undefined {
  return LEVELS.find((l) => l.id === id) ?? DAILY_POOL.find((l) => l.id === id);
}

export function levelsInCategory(category: Category): Level[] {
  return LEVELS.filter((l) => l.category === category);
}

/** Desbloqueo secuencial: el nivel N se abre al completar el N-1. */
export function isUnlocked(levelId: number, completedIds: ReadonlySet<number>): boolean {
  if (levelId === 1) return true;
  return completedIds.has(levelId - 1);
}
