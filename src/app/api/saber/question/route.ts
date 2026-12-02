import { handler, json, questionSchema, readBody, requireUser } from "@/lib/api";
import { serveQuestion } from "@/lib/platform/service";

/** Entrega una pregunta adaptativa (sin la respuesta). Con runId, es la "segunda oportunidad" de un juego. */
export const POST = handler(async (req: Request) => {
  const user = await requireUser();
  const { runId } = await readBody(req, questionSchema);
  return json(await serveQuestion(user, runId));
});
