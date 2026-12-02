/**
 * Definición de logros y la función pura que decide cuáles se desbloquean.
 * El servidor le pasa un resumen del progreso del jugador; así es fácil de probar.
 */
import { CATEGORIES, type Category, LEVELS } from "./levels";

export interface AchievementDef {
  key: string;
  title: string;
  description: string;
  icon: string;
  /** Pistas que regala al desbloquearse. */
  rewardHints: number;
}

const categoryAch = (c: Exclude<Category, "diario" | "tutorial">, title: string, icon: string): AchievementDef => ({
  key: `cat_${c}`,
  title,
  description: `Completa todos los niveles de la categoría ${CATEGORIES.find((x) => x.key === c)?.label}.`,
  icon,
  rewardHints: 2,
});

export const ACHIEVEMENTS: AchievementDef[] = [
  { key: "first_win", title: "Primer paso", description: "Resuelve tu primer nivel.", icon: "🧩", rewardHints: 0 },
  { key: "tutorial_done", title: "Aprendiz", description: "Termina el tutorial.", icon: "🎓", rewardHints: 1 },
  { key: "perfect", title: "Perfeccionista", description: "Consigue 3 estrellas en un nivel.", icon: "⭐", rewardHints: 1 },
  { key: "no_undo", title: "Sin vuelta atrás", description: "Resuelve un nivel fuera del tutorial sin deshacer.", icon: "🎯", rewardHints: 1 },
  { key: "no_hints_10", title: "Mente propia", description: "Resuelve 10 niveles distintos sin pistas.", icon: "🧠", rewardHints: 2 },
  { key: "speedster", title: "Velocista", description: "Resuelve un nivel de 10+ movimientos óptimos en menos de 30 s.", icon: "⚡", rewardHints: 1 },
  categoryAch("novato", "Novato graduado", "🌱"),
  categoryAch("intermedio", "Estratega", "♟️"),
  categoryAch("experto", "Maestro de bloques", "🏰"),
  categoryAch("clasicos", "Leyenda de Huarong", "🐉"),
  { key: "all_stars", title: "Coleccionista", description: "Consigue 3 estrellas en todos los niveles.", icon: "👑", rewardHints: 5 },
  { key: "daily_first", title: "Hábito", description: "Completa tu primer desafío diario.", icon: "📅", rewardHints: 1 },
  { key: "streak_3", title: "En racha", description: "Completa el desafío diario 3 días seguidos.", icon: "🔥", rewardHints: 1 },
  { key: "streak_7", title: "Imparable", description: "Completa el desafío diario 7 días seguidos.", icon: "🌋", rewardHints: 3 },
];

export const ACHIEVEMENT_MAP = new Map(ACHIEVEMENTS.map((a) => [a.key, a]));

export interface ProgressSnapshot {
  /** levelId → mejores datos del jugador en ese nivel (tras guardar esta partida). */
  levels: Map<number, { stars: number; solvedWithoutHints: boolean }>;
  /** Datos de la partida recién terminada. */
  run: { levelId: number | null; daily: boolean; stars: number; undoCount: number; seconds: number; optimal: number; category: Category };
  streak: number;
  dailyCount: number;
}

/** Devuelve las claves de logros que se cumplen con este progreso (incluye los ya obtenidos). */
export function earnedAchievements(s: ProgressSnapshot): string[] {
  const out: string[] = [];
  const done = (ids: number[]) => ids.every((id) => s.levels.has(id));
  const regular = s.run.category !== "tutorial" && s.run.category !== "diario";

  if (s.levels.size > 0) out.push("first_win");
  if (done(LEVELS.filter((l) => l.category === "tutorial").map((l) => l.id))) out.push("tutorial_done");
  if ([...s.levels.values()].some((l) => l.stars === 3)) out.push("perfect");
  if (regular && s.run.undoCount === 0) out.push("no_undo");
  if ([...s.levels.values()].filter((l) => l.solvedWithoutHints).length >= 10) out.push("no_hints_10");
  if (s.run.category !== "tutorial" && s.run.optimal >= 10 && s.run.seconds < 30) out.push("speedster");
  for (const c of ["novato", "intermedio", "experto", "clasicos"] as const) {
    if (done(LEVELS.filter((l) => l.category === c).map((l) => l.id))) out.push(`cat_${c}`);
  }
  if (LEVELS.every((l) => s.levels.get(l.id)?.stars === 3)) out.push("all_stars");
  if (s.dailyCount >= 1) out.push("daily_first");
  if (s.streak >= 3) out.push("streak_3");
  if (s.streak >= 7) out.push("streak_7");
  return out;
}
