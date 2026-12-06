import { z } from "zod";
import superjson from "superjson";

export const schema = z.object({
  action: z.enum(["upsert", "remove"]),
  identity: z.string().min(1).max(2048).optional(),
  subscription: z.record(z.string(), z.unknown()).optional(),
}).refine((value) => value.action !== "upsert" || !!value.subscription, {
  message: "A push subscription is required.",
