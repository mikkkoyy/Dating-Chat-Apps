import { db } from "../../helpers/db";
import { getServerUserSession } from "../../helpers/getServerUserSession";
import superjson from "superjson";
import { getProfileAvatarUrl } from "../../helpers/getProfileAvatarUrl";

export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);
    const own = await db.selectFrom("memberProfiles").select(["accountStatus", "ageAssuranceStatus"]).where("userId", "=", user.id).executeTakeFirst();
    if (!own || own.accountStatus !== "active" || own.ageAssuranceStatus !== "verified") return new Response(superjson.stringify({ message: "Messaging is available after adult verification." }), { status: 403 });
    const rows = await db.selectFrom("conversations").selectAll()
      .where(eb => eb.or([eb("userLow", "=", user.id), eb("userHigh", "=", user.id)]))
      .orderBy("lastMessageAt", "desc").limit(50).execute();
    const conversations = await Promise.all(rows.map(async row => {
      const peerId = row.userLow === user.id ? row.userHigh : row.userLow;
      const [peer, last, unread] = await Promise.all([
        db.selectFrom("memberProfiles").select(["displayName", "avatarUrl", "accountStatus", "ageAssuranceStatus"]).where("userId", "=", peerId).executeTakeFirst(),
        db.selectFrom("messages").select("body").where("conversationId", "=", row.id).orderBy("createdAt", "desc").orderBy("id", "desc").executeTakeFirst(),
        db.selectFrom("messages").select(eb => eb.fn.countAll<number>().as("count")).where("conversationId", "=", row.id).where("senderId", "!=", user.id).where("readAt", "is", null).executeTakeFirst(),
      ]);
      if (!peer || peer.accountStatus !== "active" || peer.ageAssuranceStatus !== "verified") return null;
      const blocked = await db.selectFrom("userBlocks").select("blockerId").where(eb => eb.or([
        eb.and([eb("blockerId", "=", user.id), eb("blockedId", "=", peerId)]),
        eb.and([eb("blockerId", "=", peerId), eb("blockedId", "=", user.id)]),
      ])).executeTakeFirst();
      if (blocked) return null;
      return { id: String(row.id), peerId, peerName: peer.displayName, avatarUrl: await getProfileAvatarUrl(peer.avatarUrl), lastMessage: last?.body ?? null, lastMessageAt: row.lastMessageAt, unreadCount: Number(unread?.count ?? 0) };
    }));
    return new Response(superjson.stringify({ conversations: conversations.filter(Boolean) }), { headers: { "Content-Type": "application/json" } });
  } catch {
    return new Response(superjson.stringify({ message: "Please sign in." }), { status: 401, headers: { "Content-Type": "application/json" } });
  }
}