import { z } from "zod";
import superjson from "superjson";

export const schema = z.object({
  recipientId: z.number().int().positive(),
  conversationId: z.string().regex(/^\d{1,18}$/),
  giftId: z.string().min(1).max(40),
  idempotencyKey: z.string().uuid(),
});
export type InputType = z.infer<typeof schema>;
export type OutputType = { id: string; coinPrice: string; replayed: boolean };
export async function sendVirtualGift(input: InputType): Promise<OutputType> {
  const response = await fetch("/_api/wallet/gift", { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: superjson.stringify(schema.parse(input)) });
  const data = superjson.parse<OutputType | { message?: string }>(await response.text());
  if (!response.ok) throw new Error((data as { message?: string }).message || "Unable to send gift.");
  return data as OutputType;
}