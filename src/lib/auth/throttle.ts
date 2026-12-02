/** Límite de intentos fallidos de login: 8 por usuario y 20 por IP cada 15 minutos. */
import "server-only";
import { eq, inArray, sql } from "drizzle-orm";
import { getDb, schema } from "@/lib/db";

const WINDOW_MS = 15 * 60_000;
const LIMITS = { user: 8, ip: 20 };

const keysFor = (username: string, ip: string) => ({ user: `u:${username}`, ip: `ip:${ip}` });

export async function isThrottled(username: string, ip: string): Promise<boolean> {
  const db = await getDb();
  const k = keysFor(username, ip);
  const rows = await db.select().from(schema.authThrottle).where(inArray(schema.authThrottle.key, [k.user, k.ip]));
  const fresh = (r: (typeof rows)[number]) => Date.now() - r.windowStart.getTime() < WINDOW_MS;
  return rows.some((r) => fresh(r) && r.failures >= (r.key === k.user ? LIMITS.user : LIMITS.ip));
}

export async function recordFailure(username: string, ip: string): Promise<void> {
  const db = await getDb();
  const cutoff = new Date(Date.now() - WINDOW_MS);
  for (const key of Object.values(keysFor(username, ip))) {
    // Si la ventana venció, se reinicia el contador; si no, se suma 1.
    await db
      .insert(schema.authThrottle)
      .values({ key, failures: 1, windowStart: new Date() })
      .onConflictDoUpdate({
        target: schema.authThrottle.key,
        set: {
          failures: sql`case when ${schema.authThrottle.windowStart} < ${cutoff} then 1 else ${schema.authThrottle.failures} + 1 end`,
          windowStart: sql`case when ${schema.authThrottle.windowStart} < ${cutoff} then now() else ${schema.authThrottle.windowStart} end`,
        },
      });
  }
}

export async function clearFailures(username: string): Promise<void> {
  const db = await getDb();
  await db.delete(schema.authThrottle).where(eq(schema.authThrottle.key, `u:${username}`));
}

export function clientIp(req: Request): string {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "local";
}
