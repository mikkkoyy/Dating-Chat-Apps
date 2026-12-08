import { z } from "zod";
import superjson from "superjson";
export const schema = z.object({
  roomName: z.string().regex(/^(room:[0-9a-f-]{36}|call:\d{1,18})$/i),
  // Kept optional for compatibility with older clients; the server always uses
  // the display name stored in the authenticated Floot account.
  displayName: z.string().trim().min(1).max(48).optional(),
});
export type InputType = z.infer<typeof schema>;
export type OutputType = { token: string; url: string; identity: string; expiresAt: number; canPublish?: boolean; role?: string };
export const postLivekitToken = async (body: InputType): Promise<OutputType> => {
  const response = await fetch("/_api/livekit/token", {
    method: "POST", credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: superjson.stringify(schema.parse(body)),
  });
  const data = superjson.parse<OutputType | { error?: string }>(await response.text());
  if (!response.ok) throw new Error((data as { error?: string }).error || "Unable to join the live room");
  return data as OutputType;
};
