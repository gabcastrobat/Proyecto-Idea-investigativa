import { gameSchema, handler, json, readBody, requireUser } from "@/lib/api";
import { startRun } from "@/lib/platform/service";

/** Abre una partida arcade; el servidor empieza a medir el tiempo aquí. */
export const POST = handler(async (req: Request) => {
  const user = await requireUser();
  const { game } = await readBody(req, gameSchema);
  return json(await startRun(user, game), 201);
});
