import { z } from "zod";
import superjson from "superjson";
export const schema = z.object({
  roomName: z.string().regex(/^(room:[0-9a-f-]{36}|call:\d{1,18})$/i),
  // Kept optional for compatibility with older clients; the server always uses
  // the display name stored in the authenticated Floot account.
  displayName: z.string().trim().min(1).max(48).optional(),
});
export type InputType = z.infer<typeof schema>;
