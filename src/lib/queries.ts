/** Consultas de lectura que usan las páginas (componentes de servidor). */
import "server-only";
import { asc, desc, eq, inArray, sql } from "drizzle-orm";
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
