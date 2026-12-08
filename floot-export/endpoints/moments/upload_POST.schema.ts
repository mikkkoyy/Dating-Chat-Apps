import { z } from "zod";
import superjson from "superjson";

export const schema = z.object({
  contentType: z.enum(["image/jpeg", "image/png", "image/webp", "image/gif", "video/mp4", "video/webm"]),
  sizeBytes: z.number().int().positive().max(20 * 1024 * 1024),
  caption: z.string().max(240).default(""),
});
export type InputType = z.infer<typeof schema>;
export type OutputType = { momentId: string; presignedUrl: string; headers: Record<string, string> };
export async function createMomentUpload(input: InputType): Promise<OutputType> {
  const response = await fetch("/_api/moments/upload", { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: superjson.stringify(schema.parse(input)) });
  const data = superjson.parse<OutputType | { message?: string }>(await response.text());
  if (!response.ok) throw new Error((data as { message?: string }).message || "Unable to prepare moment upload.");
  return data as OutputType;
}