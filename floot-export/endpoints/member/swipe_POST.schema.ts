import { z } from "zod";
import superjson from "superjson";
export const schema = z.object({ targetId: z.number().int().positive(), action: z.enum(["like", "pass", "super_like"]) });
export const postMemberSwipe = async (body: z.infer<typeof schema>) => {
  const result = await fetch("/_api/member/swipe", { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: superjson.stringify(schema.parse(body)) });
  const data = superjson.parse<{ message?: string; matched?: boolean }>(await result.text());
  if (!result.ok) throw new Error(data.message || "Unable to save your choice.");
  return data;
};
