import { db } from "../../helpers/db";
import { getServerUserSession } from "../../helpers/getServerUserSession";
import { getInfo } from "@floot/storage";
import { schema } from "./finalize_POST.schema";
import superjson from "superjson";

const json = (data: unknown, status = 200) => new Response(superjson.stringify(data), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });

export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);
    const own = await db.selectFrom("memberProfiles").select(["accountStatus", "ageAssuranceStatus"]).where("userId", "=", user.id).executeTakeFirst();
    if (!own || own.accountStatus !== "active" || own.ageAssuranceStatus !== "verified") return json({ message: "Moments are available after adult verification." }, 403);
    const { momentId } = schema.parse(superjson.parse(await request.text()));
    const row = await db.selectFrom("moments").selectAll().where("id", "=", momentId).where("userId", "=", user.id).where("status", "=", "pending").executeTakeFirst();
    if (!row) return json({ message: "Upload not found or already published." }, 404);
    const info = await getInfo({ visibility: "private", filename: row.storageFilename });
    if (!info.ok || !info.exists || info.sizeBytes < 1 || info.sizeBytes > 20 * 1024 * 1024) return json({ message: "The uploaded media is missing or invalid." }, 400);
    await db.updateTable("moments").set({ status: "published" }).where("id", "=", row.id).where("userId", "=", user.id).execute();
    return json({ ok: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to publish moment.";
    return json({ message: message.includes("Not authenticated") ? "Please sign in." : message }, message.includes("Not authenticated") ? 401 : 400);
  }
}