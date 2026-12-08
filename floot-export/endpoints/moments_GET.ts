import { db } from "../helpers/db";
import { getServerUserSession } from "../helpers/getServerUserSession";
import { getUrl } from "@floot/storage";
import superjson from "superjson";
import { getProfileAvatarUrl } from "../helpers/getProfileAvatarUrl";

const json = (data: unknown, status = 200) => new Response(superjson.stringify(data), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });

export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);
    const own = await db.selectFrom("memberProfiles").select(["accountStatus", "ageAssuranceStatus"]).where("userId", "=", user.id).executeTakeFirst();
    if (!own || own.accountStatus !== "active" || own.ageAssuranceStatus !== "verified") return json({ message: "Moments are available after adult verification.", eligible: false, moments: [] }, 403);
    const rows = await db.selectFrom("moments")
      .innerJoin("memberProfiles", "moments.userId", "memberProfiles.userId")
      .select(["moments.id", "moments.userId", "moments.storageFilename", "moments.caption", "moments.createdAt", "moments.expiresAt", "memberProfiles.displayName", "memberProfiles.avatarUrl"])
      .where("moments.status", "=", "published")
      .where("moments.expiresAt", ">", new Date())
      .where("memberProfiles.accountStatus", "=", "active")
      .where("memberProfiles.ageAssuranceStatus", "=", "verified")
      .orderBy("moments.createdAt", "desc").limit(40).execute();
    const blocked = await db.selectFrom("userBlocks").select(["blockerId", "blockedId"]).where(eb => eb.or([
      eb("blockerId", "=", user.id), eb("blockedId", "=", user.id),
    ])).execute();
    const hidden = new Set(blocked.map(b => b.blockerId === user.id ? b.blockedId : b.blockerId));
    const moments = await Promise.all(rows.filter(row => !hidden.has(row.userId)).map(async row => {
      const media = await getUrl({ visibility: "private", filename: row.storageFilename, expiresInSeconds: 900 });
      if (!media.ok) return null;
      return { id: String(row.id), userId: row.userId, displayName: row.displayName, avatarUrl: await getProfileAvatarUrl(row.avatarUrl), mediaUrl: media.url, caption: row.caption, createdAt: row.createdAt, expiresAt: row.expiresAt };
    }));
    return json({ eligible: true, moments: moments.filter(Boolean) });
  } catch {
    return json({ message: "Please sign in." }, 401);
  }
}