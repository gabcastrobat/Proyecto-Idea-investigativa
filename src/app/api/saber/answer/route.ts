import { answerSchema, handler, json, readBody, requireUser } from "@/lib/api";
import { answerQuestion } from "@/lib/platform/service";

/** Corrige la respuesta en el servidor, la registra y, si era para revivir, habilita seguir jugando. */
export const POST = handler(async (req: Request) => {
  const user = await requireUser();
  const { serveId, choice } = await readBody(req, answerSchema);
  return json(await answerQuestion(user, serveId, choice));
});
