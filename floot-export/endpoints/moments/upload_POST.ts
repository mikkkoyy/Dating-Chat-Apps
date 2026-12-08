import { db } from "../../helpers/db";
import { getServerUserSession } from "../../helpers/getServerUserSession";
import { upload } from "@floot/storage";
import { schema } from "./upload_POST.schema";
import superjson from "superjson";

const json = (data: unknown, status = 200) => new Response(superjson.stringify(data), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
const extensions: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif", "video/mp4": "mp4", "video/webm": "webm" };

export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);
    const own = await db.selectFrom("memberProfiles").select(["accountStatus", "ageAssuranceStatus"]).where("userId", "=", user.id).executeTakeFirst();
    if (!own || own.accountStatus !== "active" || own.ageAssuranceStatus !== "verified") return json({ message: "Moments are available after adult verification." }, 403);
    const input = schema.parse(superjson.parse(await request.text()));
    const filename = `moments/${user.id}/${crypto.randomUUID()}.${extensions[input.contentType]}`;
    const result = await upload({ visibility: "private", filename, contentType: input.contentType, sizeBytes: input.sizeBytes, ifAbsent: true });
    if (!result.ok) return json({ message: result.error.message }, 503);
    const now = new Date();
    const row = await db.insertInto("moments").values({ userId: user.id, storageFilename: filename, caption: input.caption.trim(), status: "pending", createdAt: now, expiresAt: new Date(now.getTime() + 24 * 60 * 60 * 1000) }).returning("id").executeTakeFirstOrThrow();
    return json({ momentId: String(row.id), presignedUrl: result.presignedUrl, headers: result.headers });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to prepare moment upload.";
    return json({ message: message.includes("Not authenticated") ? "Please sign in." : message }, message.includes("Not authenticated") ? 401 : 400);
  }
}