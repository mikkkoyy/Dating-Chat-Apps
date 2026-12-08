import { db } from "../../helpers/db";
import { getServerUserSession } from "../../helpers/getServerUserSession";
import superjson from "superjson";
import { getProfileAvatarUrl } from "../../helpers/getProfileAvatarUrl";
export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);
    const own = await db.selectFrom("memberProfiles").select(["accountStatus", "ageAssuranceStatus"]).where("userId", "=", user.id).executeTakeFirst();
    if (!own || own.accountStatus !== "active" || own.ageAssuranceStatus !== "verified") return new Response(superjson.stringify({ message: "Matches are available after adult verification." }), { status: 403 });
    const rows = await db.selectFrom("profileMatches").selectAll().where(eb => eb.or([eb("userLow", "=", user.id), eb("userHigh", "=", user.id)])).orderBy("createdAt", "desc").limit(100).execute();
    const matches = await Promise.all(rows.map(async row => {
      const peerId = row.userLow === user.id ? row.userHigh : row.userLow;
      const [peer, conversation, blocked] = await Promise.all([
        db.selectFrom("memberProfiles").select(["displayName", "avatarUrl", "accountStatus", "ageAssuranceStatus"]).where("userId", "=", peerId).executeTakeFirst(),
        db.selectFrom("conversations").select("id").where("userLow", "=", Math.min(user.id, peerId)).where("userHigh", "=", Math.max(user.id, peerId)).executeTakeFirst(),
        db.selectFrom("userBlocks").select("blockerId").where(eb => eb.or([
          eb.and([eb("blockerId", "=", user.id), eb("blockedId", "=", peerId)]),
          eb.and([eb("blockerId", "=", peerId), eb("blockedId", "=", user.id)]),
        ])).executeTakeFirst(),
      ]);
      if (!peer || !conversation || blocked || peer.accountStatus !== "active" || peer.ageAssuranceStatus !== "verified") return null;
      return { conversationId: String(conversation.id), peerId, displayName: peer.displayName, avatarUrl: await getProfileAvatarUrl(peer.avatarUrl), matchedAt: row.createdAt };
    }));
    return new Response(superjson.stringify({ matches: matches.filter(Boolean) }), { headers: { "Content-Type": "application/json" } });
  } catch {
    return new Response(superjson.stringify({ message: "Please sign in." }), { status: 401 });
  }
}