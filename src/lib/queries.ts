/** Consultas de lectura que usan las páginas (componentes de servidor). */
import "server-only";
import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";
import { getDb, schema } from "@/lib/db";
import { gameDate } from "@/lib/game/daily";

export async function progressFor(userId: number) {
  const db = await getDb();
  return db.select().from(schema.levelProgress).where(eq(schema.levelProgress.userId, userId));
}

export async function achievementsFor(userId: number) {
  const db = await getDb();
  return db.select().from(schema.userAchievements).where(eq(schema.userAchievements.userId, userId));
}

export async function friendsOf(userId: number) {
  const db = await getDb();
  return db
    .select({ id: schema.users.id, username: schema.users.username })
    .from(schema.friendships)
    .innerJoin(schema.users, eq(schema.users.id, schema.friendships.friendId))
    .where(eq(schema.friendships.userId, userId))
    .orderBy(asc(schema.users.username));
}

export interface RankRow {
  userId: number;
  username: string;
  stars: number;
  score: number;
  levels: number;
}

/** Ranking por estrellas totales y, en empate, por suma de mejores puntajes. */
export async function leaderboard(onlyUserIds?: number[]): Promise<RankRow[]> {
  const db = await getDb();
  const p = schema.levelProgress;
  const stars = sql<number>`sum(${p.stars})::int`;
  const score = sql<number>`sum(${p.bestScore})::int`;
  return db
    .select({ userId: p.userId, username: schema.users.username, stars, score, levels: sql<number>`count(*)::int` })
    .from(p)
    .innerJoin(schema.users, eq(schema.users.id, p.userId))
    .where(onlyUserIds ? inArray(p.userId, onlyUserIds) : undefined)
    .groupBy(p.userId, schema.users.username)
    .orderBy(desc(stars), desc(score))
    .limit(50);
}

export async function dailyLeaderboard(date = gameDate()) {
  const db = await getDb();
  const d = schema.dailyResults;
  return db
    .select({ userId: d.userId, username: schema.users.username, score: d.score, moves: d.moves, timeMs: d.timeMs })
    .from(d)
    .innerJoin(schema.users, eq(schema.users.id, d.userId))
    .where(eq(d.date, date))
    .orderBy(desc(d.score), asc(d.timeMs))
    .limit(50);
}

/** Ranking por experiencia total (toda la plataforma). */
export async function xpLeaderboard(onlyUserIds?: number[]) {
  const db = await getDb();
  const u = schema.users;
  return db
    .select({ userId: u.id, username: u.username, xp: u.xp })
    .from(u)
    .where(onlyUserIds ? inArray(u.id, onlyUserIds) : sql`${u.xp} > 0`)
    .orderBy(desc(u.xp), asc(u.username))
    .limit(50);
}

/** Mejor marca de cada jugador en un minijuego arcade. */
export async function arcadeLeaderboard(game: string) {
  const db = await getDb();
  const r = schema.arcadeRuns;
  const best = sql<number>`max(${r.score})::int`;
  return db
    .select({ userId: r.userId, username: schema.users.username, best })
    .from(r)
    .innerJoin(schema.users, eq(schema.users.id, r.userId))
    .where(and(eq(r.game, game), sql`${r.score} > 0`))
    .groupBy(r.userId, schema.users.username)
    .orderBy(desc(best))
    .limit(50);
}
