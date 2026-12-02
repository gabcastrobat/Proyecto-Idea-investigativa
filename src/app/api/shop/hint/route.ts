import { z } from "zod";
import { handler, json, readBody, requireUser } from "@/lib/api";
import { buyHint } from "@/lib/platform/service";

/** Canjea esporas por una pista de Huarong. */
export const POST = handler(async (req: Request) => {
  const user = await requireUser();
  await readBody(req, z.object({}));
  return json(await buyHint(user));
});
