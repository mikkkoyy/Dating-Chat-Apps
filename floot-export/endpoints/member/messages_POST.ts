import { publish } from "@floot/realtime";
import { db } from "../../helpers/db";
import { getServerUserSession } from "../../helpers/getServerUserSession";
import { channels } from "../../helpers/realtimeChannels";
import { schema } from "./messages_POST.schema";
import superjson from "superjson";

export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);
    const input = schema.parse(superjson.parse(await request.text()));
    const saved = await db.transaction().execute(async trx => {
      const conversation = await trx.selectFrom("conversations").selectAll().where("id", "=", input.conversationId).where(eb => eb.or([eb("userLow", "=", user.id), eb("userHigh", "=", user.id)])).executeTakeFirst();
      if (!conversation) throw new Error("Conversation not found.");
      const peerId = conversation.userLow === user.id ? conversation.userHigh : conversation.userLow;
      const [own, peer, blocked] = await Promise.all([
        trx.selectFrom("memberProfiles").select(["accountStatus", "ageAssuranceStatus"]).where("userId", "=", user.id).executeTakeFirst(),
        trx.selectFrom("memberProfiles").select(["accountStatus", "ageAssuranceStatus"]).where("userId", "=", peerId).executeTakeFirst(),
        trx.selectFrom("userBlocks").select("blockerId").where(eb => eb.or([
          eb.and([eb("blockerId", "=", user.id), eb("blockedId", "=", peerId)]),
          eb.and([eb("blockerId", "=", peerId), eb("blockedId", "=", user.id)]),
        ])).executeTakeFirst(),
      ]);
      if (!own || !peer || own.accountStatus !== "active" || peer.accountStatus !== "active" || own.ageAssuranceStatus !== "verified" || peer.ageAssuranceStatus !== "verified" || blocked) throw new Error("This conversation is unavailable.");
      const message = await trx.insertInto("messages").values({ conversationId: input.conversationId, senderId: user.id, body: input.body, messageType: "text" }).returning(["id", "senderId", "body", "createdAt", "readAt"]).executeTakeFirstOrThrow();
      await trx.updateTable("conversations").set({ lastMessageAt: message.createdAt }).where("id", "=", input.conversationId).execute();
      return { ...message, id: String(message.id) };
    });
    await publish(channels.conversation(input.conversationId), { type: "message", message: saved });
    return new Response(superjson.stringify({ message: saved }), { headers: { "Content-Type": "application/json" } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Message could not be sent.";
    const status = message.includes("Not authenticated") ? 401 : message === "Conversation not found." ? 404 : 400;
    return new Response(superjson.stringify({ message: status === 401 ? "Please sign in." : message }), { status, headers: { "Content-Type": "application/json" } });
  }
}