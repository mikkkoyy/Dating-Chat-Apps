import superjson from "superjson";
import { db } from "../../helpers/db";
import { getServerUserSession } from "../../helpers/getServerUserSession";
import { getProfileAvatarUrl } from "../../helpers/getProfileAvatarUrl";

export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);
    const profile = await db.selectFrom("memberProfiles").select(["accountStatus", "ageAssuranceStatus"]).where("userId", "=", user.id).executeTakeFirst();
    if (!profile || profile.accountStatus !== "active" || profile.ageAssuranceStatus !== "verified") {
      return new Response(superjson.stringify({ error: "Call history is available after adult verification." }), { status: 403, headers: { "Content-Type": "application/json" } });
    }
    await db.updateTable("callInvitations").set({ status: "missed", respondedAt: new Date() })
      .where(eb => eb.or([eb("callerId", "=", user.id), eb("calleeId", "=", user.id)]))
      .where("status", "=", "ringing").where("expiresAt", "<=", new Date()).execute();
    const rows = await db.selectFrom("callInvitations").selectAll()
      .where(eb => eb.or([eb("callerId", "=", user.id), eb("calleeId", "=", user.id)]))
      .where("status", "in", ["missed", "declined", "cancelled", "ended"])
      .orderBy("createdAt", "desc").limit(30).execute();
    const peerIds = [...new Set(rows.map(row => row.callerId === user.id ? row.calleeId : row.callerId))];
    const peers = peerIds.length
      ? await db.selectFrom("memberProfiles").select(["userId", "displayName", "avatarUrl", "accountStatus"]).where("userId", "in", peerIds).execute()
      : [];
    const peerById = new Map(peers.map(peer => [peer.userId, peer]));
    const calls = rows.flatMap(row => {
      const peerId = row.callerId === user.id ? row.calleeId : row.callerId;
      const peer = peerById.get(peerId);
      if (!peer || peer.accountStatus !== "active") return [];
      return [{ id: row.id, conversationId: String(row.conversationId), peerName: peer.displayName, peerAvatar: peer.avatarUrl,
        direction: row.callerId === user.id ? "outgoing" as const : "incoming" as const,
        status: row.status as "missed" | "declined" | "cancelled" | "ended", createdAt: row.createdAt }];
    });
    const resolved = await Promise.all(calls.filter(Boolean).map(async call => ({ ...call, peerAvatar: await getProfileAvatarUrl(call.peerAvatar) })));
    return new Response(superjson.stringify({ calls: resolved }), { headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
  } catch {
    return new Response(superjson.stringify({ error: "Please sign in." }), { status: 401, headers: { "Content-Type": "application/json" } });
  }
}
