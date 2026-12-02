/**
 * Sesiones propias, sin librería externa:
 *  - Al iniciar sesión se crea un token aleatorio de 32 bytes.
 *  - El navegador lo guarda en una cookie httpOnly (JavaScript no puede leerla).
 *  - En la base solo se guarda el SHA-256 del token: si alguien roba la base, no roba sesiones.
 *  - Cerrar sesión borra la fila, así que el token deja de servir al instante.
 */
import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { and, eq, gt, lt } from "drizzle-orm";
import { cookies } from "next/headers";
import { cache } from "react";
import { getDb, schema } from "@/lib/db";

export const SESSION_COOKIE = "kq_session";
const SESSION_DAYS = 30;

const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

export interface SessionUser {
  id: number;
  username: string;
  hintTokens: number;
  currentStreak: number;
  longestStreak: number;
  lastDailyDate: string | null;
  xp: number;
  coins: number;
}

export async function createSession(userId: number): Promise<void> {
  const db = await getDb();
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 86_400_000);
  await db.insert(schema.sessions).values({ id: hashToken(token), userId, expiresAt });
  // Limpieza oportunista de sesiones vencidas de este usuario.
  await db.delete(schema.sessions).where(and(eq(schema.sessions.userId, userId), lt(schema.sessions.expiresAt, new Date())));

  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

/** Usuario de la petición actual o null. `cache` evita consultar dos veces en el mismo render. */
export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token || token.length > 100) return null;
  const db = await getDb();
  const rows = await db
    .select({
      id: schema.users.id,
      username: schema.users.username,
      hintTokens: schema.users.hintTokens,
      currentStreak: schema.users.currentStreak,
      longestStreak: schema.users.longestStreak,
      lastDailyDate: schema.users.lastDailyDate,
      xp: schema.users.xp,
      coins: schema.users.coins,
    })
    .from(schema.sessions)
    .innerJoin(schema.users, eq(schema.users.id, schema.sessions.userId))
    .where(and(eq(schema.sessions.id, hashToken(token)), gt(schema.sessions.expiresAt, new Date())))
    .limit(1);
  return rows[0] ?? null;
});

export async function destroySession(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) {
    const db = await getDb();
    await db.delete(schema.sessions).where(eq(schema.sessions.id, hashToken(token)));
  }
  jar.delete(SESSION_COOKIE);
}
