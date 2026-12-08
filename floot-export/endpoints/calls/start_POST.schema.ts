import { z } from "zod";
import superjson from "superjson";
export const schema = z.object({ conversationId: z.string().regex(/^\d{1,18}$/) });
export type InputType = z.infer<typeof schema>;
export type OutputType = { invitationId: string; expiresAt: string };
export const postStartCall = async (body: InputType): Promise<OutputType> => {
  const response = await fetch("/_api/calls/start", { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: superjson.stringify(schema.parse(body)) });
  const data = superjson.parse<OutputType | { error?: string }>(await response.text());
  if (!response.ok) throw new Error((data as { error?: string }).error || "Unable to start call.");
  return data as OutputType;
};
