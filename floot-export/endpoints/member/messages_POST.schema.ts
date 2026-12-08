import { z } from "zod";
import superjson from "superjson";
export const schema = z.object({ conversationId: z.string().regex(/^\d{1,18}$/), body: z.string().trim().min(1).max(4000) });
export type InputType = z.infer<typeof schema>;
export type OutputType = { message: { id: string; senderId: number; body: string; createdAt: Date; readAt: Date | null } };
export const postMemberMessage = async (body: InputType): Promise<OutputType> => {
  const response = await fetch("/_api/member/messages", { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: superjson.stringify(schema.parse(body)) });
  const data = superjson.parse<{ message?: string } & OutputType>(await response.text());
  if (!response.ok) throw new Error(typeof data.message === "string" ? data.message : "Message could not be sent.");
  return data;
};