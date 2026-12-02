/**
 * Lógica del servidor para la capa de gamificación de la plataforma:
 * partidas arcade, preguntas tipo Saber (adaptativas), XP, esporas, misiones
 * diarias, tienda y logros. Igual que en Huarong, el servidor mide el tiempo,
 * guarda la respuesta correcta y cierra cada partida o pregunta una sola vez.
 */
import "server-only";
import { and, count, desc, eq, isNull, max, sql } from "drizzle-orm";
import { ApiError } from "@/lib/api";
import type { SessionUser } from "@/lib/auth/session";
import { getDb, schema } from "@/lib/db";
import { ACHIEVEMENT_MAP, type AchievementDef, platformAchievements } from "@/lib/game/achievements";
import { DAILY_TZ, gameDate } from "@/lib/game/daily";
import {
  type GameKey, GAMES, HINT_PRICE, MAX_REVIVES, MISSION_REWARD, QUIZ_REWARD,
  arcadeReward, levelFromXp, maxPlausibleScore, minTubosSeconds,
} from "@/lib/progress";
import { type Competency, type CompetencyStat, COMPETENCIES, COMPONENTS, type Component, QUESTION_MAP, pickQuestion, toPublicQuestion } from "@/lib/saber/questions";

const MAX_STORED_HINTS = 15;

export interface RewardSummary {
  xpGained: number;
  coinsGained: number;
  xp: number;
  coins: number;
  level: number;
  leveledUp: boolean;
  achievements: AchievementDef[];
}

/** Suma XP y esporas de forma atómica y devuelve el nuevo estado. */
async function grant(userId: number, xp: number, coins: number) {
  const db = await getDb();
  const [u] = await db
    .update(schema.users)
    .set({ xp: sql`${schema.users.xp} + ${xp}`, coins: sql`${schema.users.coins} + ${coins}` })
    .where(eq(schema.users.id, userId))
    .returning({ xp: schema.users.xp, coins: schema.users.coins });
  const before = levelFromXp(u.xp - xp).level;
  const after = levelFromXp(u.xp).level;
  return { xp: u.xp, coins: u.coins, level: after, leveledUp: after > before };
}

/** Recompensa + revisión de logros de plataforma en un solo paso. */
export async function reward(userId: number, xp: number, coins: number): Promise<RewardSummary> {
  const g = await grant(userId, xp, coins);
  const achievements = await checkPlatformAchievements(userId, g.level);
  if (achievements.length) {
    const extraCoins = achievements.reduce((s, a) => s + (a.rewardCoins ?? 0), 0);
    const extraHints = achievements.reduce((s, a) => s + a.rewardHints, 0);
    const db = await getDb();
    const [u] = await db
      .update(schema.users)
      .set({
        coins: sql`${schema.users.coins} + ${extraCoins}`,
        hintTokens: sql`least(${MAX_STORED_HINTS}, ${schema.users.hintTokens} + ${extraHints})`,
      })
      .where(eq(schema.users.id, userId))
      .returning({ coins: schema.users.coins });
    g.coins = u.coins;
    coins += extraCoins;
  }
  return { xpGained: xp, coinsGained: coins, xp: g.xp, coins: g.coins, level: g.level, leveledUp: g.leveledUp, achievements };
}

async function competencyStats(userId: number): Promise<CompetencyStat[]> {
  const db = await getDb();
  const q = schema.quizAnswers;
  const rows = await db
    .select({ key: q.competency, answered: sql<number>`count(*)::int`, correct: sql<number>`count(*) filter (where ${q.correct})::int` })
    .from(q)
    .where(eq(q.userId, userId))
    .groupBy(q.competency);
  return rows.map((r) => ({ key: r.key as Competency, answered: Number(r.answered), correct: Number(r.correct) }));
}

async function bestScores(userId: number): Promise<Record<string, number>> {
  const db = await getDb();
  const r = schema.arcadeRuns;
  const rows = await db
    .select({ game: r.game, best: max(r.score), plays: count() })
    .from(r)
    .where(and(eq(r.userId, userId), sql`${r.finishedAt} is not null`))
    .groupBy(r.game);
  return Object.fromEntries(rows.map((x) => [x.game, Number(x.best ?? 0)]));
}

async function checkPlatformAchievements(userId: number, level: number): Promise<AchievementDef[]> {
  const db = await getDb();
  const [stats, bests, [{ revives }]] = await Promise.all([
    competencyStats(userId),
    bestScores(userId),
    db.select({ revives: sql<number>`coalesce(sum(${schema.arcadeRuns.revives}), 0)::int` }).from(schema.arcadeRuns).where(eq(schema.arcadeRuns.userId, userId)),
  ]);
  const earned = platformAchievements({
    correctTotal: stats.reduce((s, c) => s + c.correct, 0),
    correctByCompetency: Object.fromEntries(stats.map((s) => [s.key, s.correct])),
    revivesUsed: Number(revives),
    gamesPlayed: new Set(Object.keys(bests)),
    bestScores: bests,
    level,
  });
  if (!earned.length) return [];
  const inserted = await db
    .insert(schema.userAchievements)
    .values(earned.map((key) => ({ userId, key })))
    .onConflictDoNothing()
    .returning({ key: schema.userAchievements.key });
  return inserted.map((r) => ACHIEVEMENT_MAP.get(r.key)!).filter(Boolean);
}

// ───────────────────────── Partidas arcade ─────────────────────────

export async function startRun(user: SessionUser, game: GameKey) {
  const db = await getDb();
  let level: number | null = null;
  if (game === "tubos") {
    const [row] = await db
      .select({ best: max(schema.arcadeRuns.score) })
      .from(schema.arcadeRuns)
      .where(and(eq(schema.arcadeRuns.userId, user.id), eq(schema.arcadeRuns.game, "tubos")));
    level = Number(row?.best ?? 0) + 1;
  }
  const [run] = await db.insert(schema.arcadeRuns).values({ userId: user.id, game, level }).returning({ id: schema.arcadeRuns.id });
  const best = (await bestScores(user.id))[game] ?? 0;
  return { runId: run.id, level, best };
}

export interface FinishResult extends RewardSummary {
  score: number;
  best: number;
  record: boolean;
  revives: number;
}

export async function finishRun(user: SessionUser, runId: string, input: { score?: number; won?: boolean }): Promise<FinishResult> {
  const db = await getDb();
  const r = schema.arcadeRuns;
  const [run] = await db.select().from(r).where(and(eq(r.id, runId), eq(r.userId, user.id))).limit(1);
  if (!run) throw new ApiError(404, "Partida no encontrada");
  if (run.finishedAt) throw new ApiError(409, "Esta partida ya terminó");
  const game = run.game as GameKey;
  const prevBest = (await bestScores(user.id))[game] ?? 0;

  const finishedAt = new Date();
  const seconds = (finishedAt.getTime() - run.startedAt.getTime()) / 1000;
  let score: number;
  if (game === "tubos") {
    const won = !!input.won;
    if (won && seconds < minTubosSeconds(run.level ?? 1)) throw new ApiError(400, "Nivel resuelto demasiado rápido para ser válido");
    score = won ? run.level ?? 1 : 0;
  } else {
    score = Math.max(0, Math.floor(input.score ?? 0));
    if (score > maxPlausibleScore(game, seconds)) throw new ApiError(400, "Puntaje no válido para el tiempo jugado");
  }
  const { xp, coins } = arcadeReward(game, score, { level: run.level ?? 1, won: game === "tubos" ? score > 0 : undefined });

  const claimed = await db
    .update(r)
    .set({ finishedAt, score, xpEarned: xp })
    .where(and(eq(r.id, run.id), isNull(r.finishedAt)))
    .returning({ revives: r.revives });
  if (!claimed.length) throw new ApiError(409, "Esta partida ya terminó");

  const rewardRes = await reward(user.id, xp, coins);
  return { ...rewardRes, score, best: Math.max(prevBest, score), record: score > prevBest && score > 0, revives: claimed[0].revives };
}

// ───────────────────────── Preguntas Saber ─────────────────────────

export async function serveQuestion(user: SessionUser, runId?: string) {
  const db = await getDb();
  if (runId) {
    const [run] = await db.select().from(schema.arcadeRuns).where(and(eq(schema.arcadeRuns.id, runId), eq(schema.arcadeRuns.userId, user.id))).limit(1);
    if (!run || run.finishedAt) throw new ApiError(409, "La partida ya terminó");
    if (run.revives >= MAX_REVIVES) throw new ApiError(409, "Ya usaste tus segundas oportunidades en esta partida");
  }
  const recent = await db
    .select({ id: schema.quizAnswers.questionId })
    .from(schema.quizAnswers)
    .where(eq(schema.quizAnswers.userId, user.id))
    .orderBy(desc(schema.quizAnswers.createdAt))
    .limit(20);
  const q = pickQuestion(await competencyStats(user.id), new Set(recent.map((x) => x.id)));
  const [serve] = await db
    .insert(schema.quizServes)
    .values({ userId: user.id, questionId: q.id, runId: runId ?? null })
    .returning({ id: schema.quizServes.id });
  return toPublicQuestion(q, serve.id);
}

export async function answerQuestion(user: SessionUser, serveId: string, choice: number) {
  const db = await getDb();
  const s = schema.quizServes;
  const answeredAt = new Date();
  const claimed = await db
    .update(s)
    .set({ answeredAt })
    .where(and(eq(s.id, serveId), eq(s.userId, user.id), isNull(s.answeredAt)))
    .returning();
  if (!claimed.length) throw new ApiError(409, "Esta pregunta ya fue respondida o no existe");
  const serve = claimed[0];
  const q = QUESTION_MAP.get(serve.questionId);
  if (!q) throw new ApiError(404, "Pregunta no encontrada");

  const correct = choice === q.answer;
  const context = serve.runId ? "revive" : "practice";
  await db.insert(schema.quizAnswers).values({
    userId: user.id, questionId: q.id, competency: q.competency, component: q.component, correct, context,
    runId: serve.runId, timeMs: answeredAt.getTime() - serve.servedAt.getTime(),
  });

  let revive = false;
  if (serve.runId && correct) {
    const r = schema.arcadeRuns;
    const ok = await db
      .update(r)
      .set({ revives: sql`${r.revives} + 1` })
      .where(and(eq(r.id, serve.runId), isNull(r.finishedAt), sql`${r.revives} < ${MAX_REVIVES}`))
      .returning({ id: r.id });
    revive = ok.length > 0;
  }

  const prize = QUIZ_REWARD[context][correct ? "correct" : "wrong"];
  const rewardRes = await reward(user.id, prize.xp, prize.coins);
  return { correct, answer: q.answer, explanation: q.explanation, revive, ...rewardRes };
}

// ───────────────────────── Misiones, tienda y perfil ─────────────────────────

const todayFilter = (col: unknown, today: string) => sql`(${col} at time zone ${DAILY_TZ})::date = ${today}::date`;

export async function missionsFor(userId: number) {
  const db = await getDb();
  const today = gameDate();
  const [[q], [a], [d], [claim]] = await Promise.all([
    db.select({ n: count() }).from(schema.quizAnswers).where(and(eq(schema.quizAnswers.userId, userId), todayFilter(schema.quizAnswers.createdAt, today))),
    db.select({ n: count() }).from(schema.arcadeRuns).where(and(eq(schema.arcadeRuns.userId, userId), sql`${schema.arcadeRuns.finishedAt} is not null`, todayFilter(schema.arcadeRuns.finishedAt, today))),
    db.select({ n: count() }).from(schema.dailyResults).where(and(eq(schema.dailyResults.userId, userId), eq(schema.dailyResults.date, today))),
    db.select({ n: count() }).from(schema.missionClaims).where(and(eq(schema.missionClaims.userId, userId), eq(schema.missionClaims.date, today))),
  ]);
  const list = [
    { key: "quiz", label: "Responde 3 preguntas tipo Saber", done: Math.min(3, Number(q.n)), goal: 3, href: "/saber" },
    { key: "arcade", label: "Juega 2 partidas arcade", done: Math.min(2, Number(a.n)), goal: 2, href: "/arcade" },
    { key: "daily", label: "Resuelve el desafío diario de Huarong", done: Math.min(1, Number(d.n)), goal: 1, href: "/daily" },
  ];
  return { date: today, list, complete: list.every((m) => m.done >= m.goal), claimed: Number(claim.n) > 0, reward: MISSION_REWARD };
}

export async function claimMissions(user: SessionUser) {
  const m = await missionsFor(user.id);
  if (!m.complete) throw new ApiError(400, "Aún te faltan misiones por completar hoy");
  const db = await getDb();
  const ins = await db.insert(schema.missionClaims).values({ userId: user.id, date: m.date }).onConflictDoNothing().returning();
  if (!ins.length) throw new ApiError(409, "Ya reclamaste la recompensa de hoy");
  return reward(user.id, MISSION_REWARD.xp, MISSION_REWARD.coins);
}

export async function buyHint(user: SessionUser) {
  const db = await getDb();
  const u = schema.users;
  const res = await db
    .update(u)
    .set({ coins: sql`${u.coins} - ${HINT_PRICE}`, hintTokens: sql`${u.hintTokens} + 1` })
    .where(and(eq(u.id, user.id), sql`${u.coins} >= ${HINT_PRICE}`, sql`${u.hintTokens} < ${MAX_STORED_HINTS}`))
    .returning({ coins: u.coins, hintTokens: u.hintTokens });
  if (!res.length) throw new ApiError(402, `Necesitas ${HINT_PRICE} esporas y menos de ${MAX_STORED_HINTS} pistas guardadas`);
  return res[0];
}

export async function profileFor(userId: number) {
  const db = await getDb();
  const q = schema.quizAnswers;
  const [comp, byComponent, bests, runs] = await Promise.all([
    competencyStats(userId),
    db
      .select({ key: q.component, answered: sql<number>`count(*)::int`, correct: sql<number>`count(*) filter (where ${q.correct})::int` })
      .from(q)
      .where(eq(q.userId, userId))
      .groupBy(q.component),
    bestScores(userId),
    db
      .select({ game: schema.arcadeRuns.game, plays: count() })
      .from(schema.arcadeRuns)
      .where(and(eq(schema.arcadeRuns.userId, userId), sql`${schema.arcadeRuns.finishedAt} is not null`))
      .groupBy(schema.arcadeRuns.game),
  ]);
  const playsMap = Object.fromEntries(runs.map((r) => [r.game, Number(r.plays)]));
  return {
    competencies: (Object.keys(COMPETENCIES) as Competency[]).map((k) => {
      const s = comp.find((c) => c.key === k);
      return { key: k, label: COMPETENCIES[k].short, answered: s?.answered ?? 0, correct: s?.correct ?? 0 };
    }),
    components: (Object.keys(COMPONENTS) as Component[]).map((k) => {
      const s = byComponent.find((c) => c.key === k);
      return { key: k, label: COMPONENTS[k], answered: Number(s?.answered ?? 0), correct: Number(s?.correct ?? 0) };
    }),
    games: GAMES.map((g) => ({ game: g, best: bests[g] ?? 0, plays: playsMap[g] ?? 0 })),
  };
}
