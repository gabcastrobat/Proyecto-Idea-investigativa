import { z } from "zod";
import { ApiError, finishRunSchema, handler, json, readBody, requireUser } from "@/lib/api";
import { finishRun } from "@/lib/platform/service";

type Ctx = { params: Promise<{ id: string }> };

/** Cierra la partida, valida el puntaje contra el tiempo medido y entrega XP y esporas. */
export const POST = handler(async (req: Request, ctx: Ctx) => {
  const user = await requireUser();
  const id = z.uuid().safeParse((await ctx.params).id);
  if (!id.success) throw new ApiError(404, "Partida no encontrada");
  return json(await finishRun(user, id.data, await readBody(req, finishRunSchema)));
});
