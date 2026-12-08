import { z } from "zod";
import superjson from "superjson";

export const schema = z.object({
  action: z.enum(["upsert", "remove"]),
  identity: z.string().min(1).max(2048).optional(),
  subscription: z.record(z.string(), z.unknown()).optional(),
}).refine((value) => value.action !== "upsert" || !!value.subscription, {
  message: "A push subscription is required.",
});

export type InputType = z.infer<typeof schema>;
export type OutputType = { ok: true };

export const postPushSubscription = async (body: InputType): Promise<OutputType> => {
  const validated = schema.parse(body);
  const response = await fetch("/_api/push/subscription", {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: superjson.stringify(validated),
  });
  if (!response.ok) {
    const error = superjson.parse<{ error: string }>(await response.text());
    throw new Error(error.error || "Unable to update push subscription.");
  }
  return superjson.parse<OutputType>(await response.text());
};
