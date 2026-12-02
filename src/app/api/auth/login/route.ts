import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { credentialsSchema, handler, json, readBody } from "@/lib/api";
import { createSession } from "@/lib/auth/session";
import { clearFailures, clientIp, isThrottled, recordFailure } from "@/lib/auth/throttle";
import { getDb, schema } from "@/lib/db";

// Hash de relleno: se compara aunque el usuario no exista para que el tiempo de
// respuesta no revele qué usuarios están registrados.
const DUMMY_HASH = bcrypt.hashSync("usuario-inexistente", 10);

export const POST = handler(async (req: Request) => {
  const { username, password } = await readBody(req, credentialsSchema);
  const ip = clientIp(req);

  if (await isThrottled(username, ip)) {
    return json({ error: "Demasiados intentos. Espera 15 minutos e inténtalo de nuevo." }, 429);
  }

  const db = await getDb();
  const [user] = await db
    .select({ id: schema.users.id, passwordHash: schema.users.passwordHash })
    .from(schema.users)
    .where(eq(schema.users.username, username))
    .limit(1);

  const ok = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !ok) {
    await recordFailure(username, ip);
    return json({ error: "Usuario o contraseña incorrectos" }, 401);
  }

  await clearFailures(username);
  await createSession(user.id);
  return json({ ok: true, username });
});
