import { z } from "zod";
import superjson from "superjson";

export const schema = z.object({
  recipientId: z.number().int().positive(),
  conversationId: z.string().regex(/^\d{1,18}$/),
  giftId: z.string().min(1).max(40),
  idempotencyKey: z.string().uuid(),
});
