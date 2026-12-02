import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { credentialsSchema, handler, json, readBody } from "@/lib/api";
import { createSession } from "@/lib/auth/session";
import { getDb, schema } from "@/lib/db";

export const POST = handler(async (req: Request) => {
  const { username, password } = await readBody(req, credentialsSchema);
  const db = await getDb();

  const taken = await db.select({ id: schema.users.id }).from(schema.users).where(eq(schema.users.username, username)).limit(1);
  if (taken.length) return json({ error: "Ese nombre de usuario ya existe" }, 409);

  const passwordHash = await bcrypt.hash(password, 10);
  const inserted = await db
    .insert(schema.users)
    .values({ username, passwordHash })
    .onConflictDoNothing() // por si dos registros llegan a la vez
    .returning({ id: schema.users.id });
  if (!inserted.length) return json({ error: "Ese nombre de usuario ya existe" }, 409);

  await createSession(inserted[0].id);
  return json({ ok: true, username }, 201);
});
