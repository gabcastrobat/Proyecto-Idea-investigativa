import { handler, json, readBody, requireUser, startAttemptSchema } from "@/lib/api";
import { startAttempt } from "@/lib/game/service";

/** Abre un intento de nivel (o del desafío diario). El servidor empieza a contar el tiempo aquí. */
export const POST = handler(async (req: Request) => {
  const user = await requireUser();
  const body = await readBody(req, startAttemptSchema);
  return json(await startAttempt(user, body), 201);
});
