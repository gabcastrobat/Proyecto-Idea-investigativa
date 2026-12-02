/**
 * Utilidades compartidas por las rutas /api: validación con zod, respuestas JSON
 * uniformes y protección básica contra peticiones de otros sitios (CSRF).
 */
import "server-only";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser, type SessionUser } from "@/lib/auth/session";

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export const json = (data: unknown, status = 200) => NextResponse.json(data, { status });

/** Esquemas de entrada. Todo lo que llega del cliente pasa por aquí. */
export const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9_]{3,20}$/, "El usuario debe tener 3–20 caracteres: letras, números o _");

export const credentialsSchema = z.object({
  username: usernameSchema,
  // bcrypt solo usa los primeros 72 bytes, así que limitamos para no engañar al usuario.
  password: z.string().min(8, "La contraseña debe tener al menos 8 caracteres").max(72, "Máximo 72 caracteres"),
});

const moveSchema = z.object({
  piece: z.number().int().min(0).max(30),
  dir: z.enum(["U", "D", "L", "R"]),
  steps: z.number().int().min(1).max(10),
});

export const actionsSchema = z.object({
  actions: z.array(z.union([moveSchema, z.literal("UNDO")])).max(3000),
});

export const startAttemptSchema = z.union([
  z.object({ daily: z.literal(true) }),
  z.object({ levelId: z.number().int().min(1).max(999) }),
]);

export const friendSchema = z.object({ username: usernameSchema });

export const gameSchema = z.object({ game: z.enum(["bloques", "pulso", "tubos"]) });
export const finishRunSchema = z.object({ score: z.number().int().min(0).max(1_000_000).optional(), won: z.boolean().optional() });
export const questionSchema = z.object({ runId: z.uuid().optional() });
export const answerSchema = z.object({ serveId: z.uuid(), choice: z.number().int().min(-1).max(3) }); // -1 = se acabó el tiempo

/** Rechaza peticiones cuyo Origin no sea este mismo sitio y exige JSON. */
function assertSameOrigin(req: Request) {
  const origin = req.headers.get("origin");
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  if (origin && host && new URL(origin).host !== host) throw new ApiError(403, "Origen no permitido");
  if (!req.headers.get("content-type")?.includes("application/json")) throw new ApiError(415, "Se esperaba JSON");
}

export async function readBody<T>(req: Request, schema: z.ZodType<T>): Promise<T> {
  assertSameOrigin(req);
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    throw new ApiError(400, "JSON inválido");
  }
  const parsed = schema.safeParse(raw);
  if (!parsed.success) throw new ApiError(400, parsed.error.issues[0]?.message ?? "Datos inválidos");
  return parsed.data;
}

export async function requireUser(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) throw new ApiError(401, "Inicia sesión para continuar");
  return user;
}

/** Envuelve un handler: convierte errores conocidos en JSON y oculta los internos. */
export function handler<A extends unknown[]>(fn: (...args: A) => Promise<Response>) {
  return async (...args: A): Promise<Response> => {
    try {
      return await fn(...args);
    } catch (err) {
      if (err instanceof ApiError) return json({ error: err.message }, err.status);
      console.error(err);
      return json({ error: "Error interno del servidor" }, 500);
    }
  };
}
