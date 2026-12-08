import { z } from "zod";
import superjson from "superjson";
export const schema = z.object({ targetId: z.number().int().positive(), action: z.enum(["block", "report"]), category: z.enum(["harassment", "spam", "fake_profile", "underage_concern", "other"]).optional(), details: z.string().max(1000).default("") });
export type InputType = z.infer<typeof schema>;
export const postMemberSafety = async (body: InputType) => {
  const response = await fetch("/_api/member/safety", { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: superjson.stringify(schema.parse(body)) });
  const data = superjson.parse<{ message?: string; ok?: true }>(await response.text());
  if (!response.ok) throw new Error(data.message || "Unable to complete this safety action.");
  return data;
};