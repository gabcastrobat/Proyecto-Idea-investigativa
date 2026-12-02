import { z } from "zod";
import { ApiError, actionsSchema, handler, json, readBody, requireUser } from "@/lib/api";
import { completeAttempt } from "@/lib/game/service";

type Ctx = { params: Promise<{ id: string }> };

/** Cierra la partida: el servidor reproduce las acciones, verifica la victoria y guarda el progreso. */
export const POST = handler(async (req: Request, ctx: Ctx) => {
  const user = await requireUser();
  const id = z.uuid().safeParse((await ctx.params).id);
  if (!id.success) throw new ApiError(404, "Intento no encontrado");
  const { actions } = await readBody(req, actionsSchema);
  return json(await completeAttempt(user, id.data, actions));
});
