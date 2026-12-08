import { z } from "zod";
import superjson from "superjson";

export const schema = z.object({
  contentType: z.enum(["image/jpeg", "image/png", "image/webp"]),
  sizeBytes: z.number().int().min(1).max(8 * 1024 * 1024),
});
export type InputType = z.infer<typeof schema>;
export type OutputType = { filename: string; presignedUrl: string; headers: Record<string, string> };
export const postMemberAvatarUpload = async (body: InputType): Promise<OutputType> => {
  const response = await fetch("/_api/member/avatar-upload", { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: superjson.stringify(schema.parse(body)) });
  const data = superjson.parse<{ message?: string } & Partial<OutputType>>(await response.text());
  if (!response.ok || !data.filename || !data.presignedUrl || !data.headers) throw new Error(data.message || "Unable to prepare photo upload.");
  return data as OutputType;
};