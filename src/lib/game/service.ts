/**
 * Reglas del juego del lado del servidor: abrir un intento, dar pistas y cerrar
 * una partida. Aquí vive la parte "anti-trampa": el servidor vuelve a jugar las
 * acciones del cliente con el mismo motor, mide el tiempo él mismo y calcula
 * estrellas, puntaje y logros.
 *
 * Neon por HTTP no soporta transacciones interactivas, así que las operaciones
 * delicadas son actualizaciones condicionales atómicas (UPDATE … WHERE … RETURNING).
 */
import "server-only";
import { and, count, eq, isNull, sql } from "drizzle-orm";
import { ApiError } from "@/lib/api";
import type { SessionUser } from "@/lib/auth/session";
import { getDb, schema } from "@/lib/db";
import { ACHIEVEMENT_MAP, type AchievementDef, earnedAchievements } from "./achievements";
import { dailyLevel, gameDate, nextStreak } from "./daily";
import { type Action, IllegalMoveError, type Move, replay } from "./engine";
import { LEVELS, type Level, getLevel } from "./levels";
import { scoreFor, starsFor } from "./scoring";
import { nextHint } from "./solver";
import { klotskiReward } from "@/lib/progress";
import { type RewardSummary, reward } from "@/lib/platform/service";

const MAX_STORED_HINTS = 15;

export interface PublicLevel {
  id: number;
  slug: string;
  name: string;
  category: Level["category"];
  board: Level["board"];
  pieces: Level["pieces"];
  optimal: number;
  tutorial?: string[];
}

const toPublic = (l: Level): PublicLevel => ({
  id: l.id, slug: l.slug, name: l.name, category: l.category, board: l.board, pieces: l.pieces, optimal: l.optimal, tutorial: l.tutorial,
});

export async function startAttempt(user: SessionUser, input: { daily: true } | { levelId: number }) {
  const db = await getDb();
  let level: Level;
  let dailyDate: string | null = null;

  if ("daily" in input) {
    dailyDate = gameDate();
    level = dailyLevel(dailyDate);
  } else {
    const found = LEVELS.find((l) => l.id === input.levelId);
    if (!found) throw new ApiError(404, "Ese nivel no existe");
    level = found;
    if (level.id > 1) {
      const prev = await db
        .select({ levelId: schema.levelProgress.levelId })
        .from(schema.levelProgress)
        .where(and(eq(schema.levelProgress.userId, user.id), eq(schema.levelProgress.levelId, level.id - 1)))
        .limit(1);
      if (!prev.length) throw new ApiError(403, "Primero completa el nivel anterior");
    }
  }

  const [attempt] = await db
    .insert(schema.attempts)
    .values({ userId: user.id, levelId: level.id, dailyDate })
    .returning({ id: schema.attempts.id });
  return { attemptId: attempt.id, level: toPublic(level), dailyDate, hintTokens: user.hintTokens };
}

async function loadOpenAttempt(userId: number, attemptId: string) {
  const db = await getDb();
  const [attempt] = await db
    .select()
    .from(schema.attempts)
    .where(and(eq(schema.attempts.id, attemptId), eq(schema.attempts.userId, userId)))
    .limit(1);
  if (!attempt) throw new ApiError(404, "Intento no encontrado");
  if (attempt.finishedAt) throw new ApiError(409, "Este intento ya terminó");
  const level = getLevel(attempt.levelId);
  if (!level) throw new ApiError(404, "Nivel no encontrado");
  return { attempt, level };
}

function safeReplay(level: Level, actions: Action[]) {
  try {
    return replay(level.board, level.pieces, actions);
  } catch (err) {
    if (err instanceof IllegalMoveError) throw new ApiError(400, `Movimiento inválido: ${err.message}`);
    throw err;
  }
}

export async function requestHint(user: SessionUser, attemptId: string, actions: Action[]): Promise<{ move: Move; hintTokens: number; free: boolean }> {
  const db = await getDb();
  const { attempt, level } = await loadOpenAttempt(user.id, attemptId);
  const state = safeReplay(level, actions);
  if (state.solved) throw new ApiError(400, "El nivel ya está resuelto");

  const move = nextHint(level.board, state.pieces);
  if (!move) throw new ApiError(400, "No hay solución desde esta posición");

  // En el tutorial las pistas son gratis; en el resto cuestan una ficha.
  const free = level.category === "tutorial";
  let hintTokens = user.hintTokens;
  if (!free) {
    const spent = await db
      .update(schema.users)
      .set({ hintTokens: sql`${schema.users.hintTokens} - 1` })
      .where(and(eq(schema.users.id, user.id), sql`${schema.users.hintTokens} > 0`))
      .returning({ hintTokens: schema.users.hintTokens });
    if (!spent.length) throw new ApiError(402, "No te quedan pistas. Gánalas resolviendo niveles sin ayuda.");
    hintTokens = spent[0].hintTokens;
  }
  await db.update(schema.attempts).set({ hintsUsed: sql`${schema.attempts.hintsUsed} + 1` }).where(eq(schema.attempts.id, attempt.id));
  return { move, hintTokens, free };
}

export interface CompletionResult {
  stars: number;
  score: number;
  moves: number;
  optimal: number;
  timeMs: number;
  hintsUsed: number;
  undoCount: number;
  records: { score: boolean; moves: boolean; time: boolean; firstClear: boolean };
  achievements: AchievementDef[];
  hintTokens: number;
  hintReward: number;
  nextLevelId: number | null;
  daily: { date: string; streak: number; longestStreak: number } | null;
  rewards: RewardSummary;
}

export async function completeAttempt(user: SessionUser, attemptId: string, actions: Action[]): Promise<CompletionResult> {
  const db = await getDb();
  const { attempt, level } = await loadOpenAttempt(user.id, attemptId);
  const result = safeReplay(level, actions);
  if (!result.solved) throw new ApiError(400, "El tablero no está resuelto");

  // Se "reclama" el intento de forma atómica: si llegan dos envíos, solo uno gana.
  const claimed = await db
    .update(schema.attempts)
    .set({ finishedAt: new Date() })
    .where(and(eq(schema.attempts.id, attempt.id), isNull(schema.attempts.finishedAt)))
    .returning({ startedAt: schema.attempts.startedAt, finishedAt: schema.attempts.finishedAt, hintsUsed: schema.attempts.hintsUsed });
  if (!claimed.length) throw new ApiError(409, "Este intento ya terminó");

  const { startedAt, finishedAt, hintsUsed } = claimed[0];
  const timeMs = Math.max(1, finishedAt!.getTime() - startedAt.getTime());
  const moves = result.path.length;
  // Un humano no hace más de ~10 arrastres por segundo: por debajo de eso es un bot.
  if (timeMs < moves * 100) throw new ApiError(400, "Partida demasiado rápida para ser válida");

  const seconds = timeMs / 1000;
  const stats = { moves, optimal: level.optimal, seconds, hintsUsed };
  const stars = starsFor(stats);
  const score = scoreFor(stats);
  const noHints = hintsUsed === 0;

  let records = { score: false, moves: false, time: false, firstClear: false };
  let hintReward = 0;
  let daily: CompletionResult["daily"] = null;
  let streak = user.currentStreak;

  if (attempt.dailyDate) {
    // ----- Desafío diario: se guarda el mejor resultado del día y se actualiza la racha -----
    const [prev] = await db
      .select()
      .from(schema.dailyResults)
      .where(and(eq(schema.dailyResults.userId, user.id), eq(schema.dailyResults.date, attempt.dailyDate)))
      .limit(1);
    records = { score: !prev || score > prev.score, moves: !prev || moves < prev.moves, time: !prev || timeMs < prev.timeMs, firstClear: !prev };
    await db
      .insert(schema.dailyResults)
      .values({ userId: user.id, date: attempt.dailyDate, levelId: level.id, score, moves, timeMs })
      .onConflictDoUpdate({
        target: [schema.dailyResults.userId, schema.dailyResults.date],
        set: {
          score: sql`greatest(${schema.dailyResults.score}, excluded.score)`,
          moves: sql`least(${schema.dailyResults.moves}, excluded.moves)`,
          timeMs: sql`least(${schema.dailyResults.timeMs}, excluded.time_ms)`,
        },
      });
    streak = nextStreak(user.lastDailyDate, user.currentStreak, attempt.dailyDate);
    const longest = Math.max(user.longestStreak, streak);
    const keepDate = user.lastDailyDate && user.lastDailyDate > attempt.dailyDate ? user.lastDailyDate : attempt.dailyDate;
    await db
      .update(schema.users)
      .set({ currentStreak: streak, longestStreak: longest, lastDailyDate: keepDate })
      .where(eq(schema.users.id, user.id));
    daily = { date: attempt.dailyDate, streak, longestStreak: longest };
  } else {
    // ----- Nivel normal: mejores marcas personales -----
    const [prev] = await db
      .select()
      .from(schema.levelProgress)
      .where(and(eq(schema.levelProgress.userId, user.id), eq(schema.levelProgress.levelId, level.id)))
      .limit(1);
    records = {
      score: !prev || score > prev.bestScore,
      moves: !prev || moves < prev.bestMoves,
      time: !prev || timeMs < prev.bestTimeMs,
      firstClear: !prev,
    };
    // Recompensa por resolver SIN pistas por primera vez un nivel (fuera del tutorial).
    if (noHints && level.category !== "tutorial" && !prev?.solvedWithoutHints) hintReward += 1;

    const p = schema.levelProgress;
    await db
      .insert(p)
      .values({ userId: user.id, levelId: level.id, stars, bestScore: score, bestMoves: moves, bestTimeMs: timeMs, solvedWithoutHints: noHints })
      .onConflictDoUpdate({
        target: [p.userId, p.levelId],
        set: {
          stars: sql`greatest(${p.stars}, excluded.stars)`,
          bestScore: sql`greatest(${p.bestScore}, excluded.best_score)`,
          bestMoves: sql`least(${p.bestMoves}, excluded.best_moves)`,
          bestTimeMs: sql`least(${p.bestTimeMs}, excluded.best_time_ms)`,
          solvedWithoutHints: sql`${p.solvedWithoutHints} or excluded.solved_without_hints`,
          timesCompleted: sql`${p.timesCompleted} + 1`,
          updatedAt: new Date(),
        },
      });
  }

  // ----- Logros -----
  const progressRows = await db
    .select({ levelId: schema.levelProgress.levelId, stars: schema.levelProgress.stars, nh: schema.levelProgress.solvedWithoutHints })
    .from(schema.levelProgress)
    .where(eq(schema.levelProgress.userId, user.id));
  const [{ n: dailyCount }] = await db.select({ n: count() }).from(schema.dailyResults).where(eq(schema.dailyResults.userId, user.id));

  const earned = earnedAchievements({
    levels: new Map(progressRows.map((r) => [r.levelId, { stars: r.stars, solvedWithoutHints: r.nh }])),
    run: { levelId: attempt.dailyDate ? null : level.id, daily: !!attempt.dailyDate, stars, undoCount: result.undoCount, seconds, optimal: level.optimal, category: level.category },
    streak,
    dailyCount: Number(dailyCount),
  });
  const newlyInserted = earned.length
    ? await db
        .insert(schema.userAchievements)
        .values(earned.map((key) => ({ userId: user.id, key })))
        .onConflictDoNothing() // los ya obtenidos no se repiten ni dan premio otra vez
        .returning({ key: schema.userAchievements.key })
    : [];
  const achievements = newlyInserted.map((r) => ACHIEVEMENT_MAP.get(r.key)!).filter(Boolean);
  hintReward += achievements.reduce((s, a) => s + a.rewardHints, 0);

  let hintTokens = user.hintTokens;
  if (hintReward > 0) {
    const [u] = await db
      .update(schema.users)
      .set({ hintTokens: sql`least(${MAX_STORED_HINTS}, ${schema.users.hintTokens} + ${hintReward})` })
      .where(eq(schema.users.id, user.id))
      .returning({ hintTokens: schema.users.hintTokens });
    hintTokens = u.hintTokens;
  } else {
    const [u] = await db.select({ hintTokens: schema.users.hintTokens }).from(schema.users).where(eq(schema.users.id, user.id));
    hintTokens = u.hintTokens;
  }

  const nextLevelId = !attempt.dailyDate && LEVELS.some((l) => l.id === level.id + 1) ? level.id + 1 : null;
  const prize = klotskiReward(attempt.dailyDate ? 3 : stars, !!attempt.dailyDate);
  const rewards = await reward(user.id, prize.xp, prize.coins);
  return { stars, score, moves, optimal: level.optimal, timeMs, hintsUsed, undoCount: result.undoCount, records, achievements, hintTokens, hintReward, nextLevelId, daily, rewards };
}
