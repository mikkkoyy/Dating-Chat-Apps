import { z } from "zod";
import superjson from "superjson";

export const schema = z.object({ filename: z.string().min(1).max(180), contentType: z.enum(["image/jpeg", "image/png", "image/webp"]) });
export type InputType = z.infer<typeof schema>;
export type OutputType = { avatarUrl: string | null };
export const postMemberAvatarFinalize = async (body: InputType): Promise<OutputType> => {
  const response = await fetch("/_api/member/avatar-finalize", { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: superjson.stringify(schema.parse(body)) });
  const data = superjson.parse<{ message?: string } & Partial<OutputType>>(await response.text());
  if (!response.ok) throw new Error(data.message || "Unable to save profile photo.");
  return data as OutputType;
};