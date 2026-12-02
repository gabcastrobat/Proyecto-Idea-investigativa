import { and, eq } from "drizzle-orm";
import { ApiError, friendSchema, handler, json, readBody, requireUser } from "@/lib/api";
import { getDb, schema } from "@/lib/db";

async function findUser(username: string) {
  const db = await getDb();
  const [u] = await db.select({ id: schema.users.id }).from(schema.users).where(eq(schema.users.username, username)).limit(1);
  if (!u) throw new ApiError(404, `No existe el usuario "${username}"`);
  return u.id;
}

/** Seguir a un jugador para verlo en la tabla de amigos. */
export const POST = handler(async (req: Request) => {
  const me = await requireUser();
  const { username } = await readBody(req, friendSchema);
  const friendId = await findUser(username);
  if (friendId === me.id) throw new ApiError(400, "No puedes agregarte a ti mismo");
  const db = await getDb();
  await db.insert(schema.friendships).values({ userId: me.id, friendId }).onConflictDoNothing();
  return json({ ok: true }, 201);
});

export const DELETE = handler(async (req: Request) => {
  const me = await requireUser();
  const { username } = await readBody(req, friendSchema);
  const friendId = await findUser(username);
  const db = await getDb();
  await db.delete(schema.friendships).where(and(eq(schema.friendships.userId, me.id), eq(schema.friendships.friendId, friendId)));
  return json({ ok: true });
});
