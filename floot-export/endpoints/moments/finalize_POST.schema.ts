import { z } from "zod";
import superjson from "superjson";

export const schema = z.object({ momentId: z.string().regex(/^\d{1,18}$/) });
export async function finalizeMoment(momentId: string) {
  const response = await fetch("/_api/moments/finalize", { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: superjson.stringify(schema.parse({ momentId })) });
  const data = superjson.parse<{ ok?: boolean; message?: string }>(await response.text());
  if (!response.ok) throw new Error(data.message || "Unable to publish moment.");
  return data;
}