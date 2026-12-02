import { z } from "zod";
import { handler, json, readBody, requireUser } from "@/lib/api";
import { claimMissions } from "@/lib/platform/service";

export const POST = handler(async (req: Request) => {
  const user = await requireUser();
  await readBody(req, z.object({}));
  return json(await claimMissions(user));
});
