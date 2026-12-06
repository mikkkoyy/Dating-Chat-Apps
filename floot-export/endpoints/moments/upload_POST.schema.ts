import { z } from "zod";
import superjson from "superjson";

export const schema = z.object({
  contentType: z.enum(["image/jpeg", "image/png", "image/webp", "image/gif", "video/mp4", "video/webm"]),
  sizeBytes: z.number().int().positive().max(20 * 1024 * 1024),
  caption: z.string().max(240).default(""),
});
export type InputType = z.infer<typeof schema>;
