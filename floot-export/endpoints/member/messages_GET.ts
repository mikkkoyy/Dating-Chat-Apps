import { db } from "../../helpers/db";
import { getServerUserSession } from "../../helpers/getServerUserSession";
import superjson from "superjson";

export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);
    const own = await db.selectFrom("memberProfiles").select(["accountStatus", "ageAssuranceStatus"]).where("userId", "=", user.id).executeTakeFirst();
    if (!own || own.accountStatus !== "active" || own.ageAssuranceStatus !== "verified") return new Response(superjson.stringify({ message: "Messaging is available after adult verification." }), { status: 403 });
    const id = new URL(request.url).searchParams.get("conversationId") || "";
    if (!/^\d{1,18}$/.test(id)) return new Response(superjson.stringify({ message: "Invalid conversation." }), { status: 400 });
    const conversation = await db.selectFrom("conversations").selectAll().where("id", "=", id).where(eb => eb.or([eb("userLow", "=", user.id), eb("userHigh", "=", user.id)])).executeTakeFirst();
    if (!conversation) return new Response(superjson.stringify({ message: "Conversation not found." }), { status: 404 });
    const peerId = conversation.userLow === user.id ? conversation.userHigh : conversation.userLow;
    const peer = await db.selectFrom("memberProfiles").select(["displayName", "accountStatus", "ageAssuranceStatus"]).where("userId", "=", peerId).executeTakeFirst();
    if (!peer || peer.accountStatus !== "active" || peer.ageAssuranceStatus !== "verified") return new Response(superjson.stringify({ message: "This conversation is unavailable." }), { status: 403 });
    const blocked = await db.selectFrom("userBlocks").select("blockerId").where(eb => eb.or([
      eb.and([eb("blockerId", "=", user.id), eb("blockedId", "=", peerId)]),
      eb.and([eb("blockerId", "=", peerId), eb("blockedId", "=", user.id)]),
    ])).executeTakeFirst();
    if (blocked) return new Response(superjson.stringify({ message: "This conversation is unavailable." }), { status: 403 });
    const messages = await db.selectFrom("messages").select(["id", "senderId", "body", "createdAt", "readAt"]).where("conversationId", "=", id).orderBy("createdAt", "asc").orderBy("id", "asc").limit(100).execute();
    await db.updateTable("messages").set({ readAt: new Date() }).where("conversationId", "=", id).where("senderId", "!=", user.id).where("readAt", "is", null).execute();
    return new Response(superjson.stringify({ messages: messages.map(m => ({ ...m, id: String(m.id) })), currentUserId: user.id, peerId, peerName: peer.displayName }), { headers: { "Content-Type": "application/json" } });
  } catch {
    return new Response(superjson.stringify({ message: "Please sign in." }), { status: 401 });
  }
}