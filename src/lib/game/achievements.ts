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
  /** Esporas que regala al desbloquearse. */
  rewardCoins?: number;
  /** Sección donde se muestra. */
  group?: "huarong" | "arcade" | "saber";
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
  // ----- Plataforma: arcade y preguntas Saber -----
  { key: "saber_first", group: "saber", title: "Primera chispa", description: "Responde bien tu primera pregunta tipo Saber.", icon: "🔬", rewardHints: 0, rewardCoins: 10 },
  { key: "saber_10", group: "saber", title: "Mente curiosa", description: "Acierta 10 preguntas tipo Saber.", icon: "🧬", rewardHints: 1, rewardCoins: 20 },
  { key: "saber_50", group: "saber", title: "Científico en formación", description: "Acierta 50 preguntas tipo Saber.", icon: "🧪", rewardHints: 2, rewardCoins: 60 },
  { key: "saber_all_comp", group: "saber", title: "Tres competencias", description: "Acierta al menos 3 preguntas de cada competencia: uso, explicación e indagación.", icon: "🧭", rewardHints: 1, rewardCoins: 40 },
  { key: "revive_first", group: "arcade", title: "Segunda vida", description: "Responde bien una pregunta para seguir jugando después de perder.", icon: "💚", rewardHints: 0, rewardCoins: 15 },
  { key: "explorer", group: "arcade", title: "Explorador", description: "Juega una partida de cada minijuego arcade.", icon: "🗺️", rewardHints: 1, rewardCoins: 20 },
  { key: "bloques_1500", group: "arcade", title: "Arquitecto de musgo", description: "Haz 1500 puntos en Bloques Musgo.", icon: "🟩", rewardHints: 1, rewardCoins: 30 },
  { key: "pulso_300", group: "arcade", title: "Al ritmo del pulso", description: "Recorre 300 m en Pulso Neón.", icon: "⚡", rewardHints: 1, rewardCoins: 30 },
  { key: "tubos_10", group: "arcade", title: "Alquimista", description: "Supera el nivel 10 de Tubos de Ensayo.", icon: "⚗️", rewardHints: 1, rewardCoins: 30 },
  { key: "level_5", group: "arcade", title: "Musgo vivo", description: "Llega al nivel 5 de experiencia.", icon: "🌿", rewardHints: 1, rewardCoins: 25 },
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

export interface PlatformSnapshot {
  correctTotal: number;
  correctByCompetency: Record<string, number>;
  revivesUsed: number;
  gamesPlayed: Set<string>;
  bestScores: Record<string, number>;
  level: number;
}

/** Logros que no dependen de Huarong (arcade, preguntas, nivel). */
export function platformAchievements(s: PlatformSnapshot): string[] {
  const out: string[] = [];
  if (s.correctTotal >= 1) out.push("saber_first");
  if (s.correctTotal >= 10) out.push("saber_10");
  if (s.correctTotal >= 50) out.push("saber_50");
  if (["uso", "explicacion", "indagacion"].every((k) => (s.correctByCompetency[k] ?? 0) >= 3)) out.push("saber_all_comp");
  if (s.revivesUsed >= 1) out.push("revive_first");
  if (["bloques", "pulso", "tubos"].every((g) => s.gamesPlayed.has(g))) out.push("explorer");
  if ((s.bestScores.bloques ?? 0) >= 1500) out.push("bloques_1500");
  if ((s.bestScores.pulso ?? 0) >= 300) out.push("pulso_300");
  if ((s.bestScores.tubos ?? 0) >= 10) out.push("tubos_10");
  if (s.level >= 5) out.push("level_5");
  return out;
}
