import { z } from "zod";
import superjson from "superjson";
export const schema = z.object({
  displayName: z.string().trim().min(2).max(32),
  bio: z.string().max(500).default(""),
  city: z.string().max(80).default(""),
  interests: z.array(z.string().trim().min(1).max(32)).max(12).default([]),
});
export type OutputType = { ok: true };
export const postMemberProfile = async (body: z.infer<typeof schema>) => {
  const result = await fetch("/_api/member/profile", { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: superjson.stringify(schema.parse(body)) });
  const data = superjson.parse<{ message?: string; ok?: true }>(await result.text());
  if (!result.ok) throw new Error(data.message || "Unable to save profile.");
  return data as OutputType;
};