/**
 * Conexión a la base de datos.
 *
 * - Producción / Vercel: Neon por HTTP (driver serverless, ideal para funciones que viven poco).
 * - Desarrollo sin cuenta de Neon: si DATABASE_URL empieza por "pglite:", se usa PGlite,
 *   un Postgres embebido en archivos locales (aplica las migraciones al arrancar).
 *
 * Nunca se importa desde el navegador: solo desde rutas del servidor.
 */
import "server-only";
import { neon } from "@neondatabase/serverless";
import { type NeonHttpDatabase, drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";

export type DB = NeonHttpDatabase<typeof schema>;

const globalForDb = globalThis as unknown as { __db?: Promise<DB> };

async function create(): Promise<DB> {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("Falta la variable de entorno DATABASE_URL (ver .env.example)");

  if (url.startsWith("pglite:")) {
    if (process.env.NODE_ENV === "production" && process.env.VERCEL) {
      throw new Error("PGlite es solo para desarrollo local; en Vercel usa la URL de Neon");
    }
    const { PGlite } = await import("@electric-sql/pglite");
    const { drizzle: drizzlePglite } = await import("drizzle-orm/pglite");
    const { migrate } = await import("drizzle-orm/pglite/migrator");
    const client = new PGlite(url.slice("pglite:".length) || "./.pglite");
    const db = drizzlePglite(client, { schema });
    await migrate(db, { migrationsFolder: "./drizzle" });
    // Los dos drivers exponen la misma API de consultas que usamos (select/insert/update/delete).
    return db as unknown as DB;
  }

  return drizzle(neon(url), { schema });
}

export function getDb(): Promise<DB> {
  globalForDb.__db ??= create();
  return globalForDb.__db;
}

export { schema };
