import { db } from "../../helpers/db";
import { getServerUserSession } from "../../helpers/getServerUserSession";
import { schema } from "./gift_POST.schema";
import superjson from "superjson";

const response = (data: unknown, status = 200) => new Response(superjson.stringify(data), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });

export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);
    const input = schema.parse(superjson.parse(await request.text()));
    const result = await db.transaction().execute(async trx => {
      const previous = await trx.selectFrom("giftTransactions").select(["id", "coinPrice"]).where("senderId", "=", user.id).where("idempotencyKey", "=", input.idempotencyKey).executeTakeFirst();
      if (previous) return { id: String(previous.id), coinPrice: String(previous.coinPrice), replayed: true };
      const conversation = await trx.selectFrom("conversations").selectAll().where("id", "=", input.conversationId).executeTakeFirst();
      if (!conversation || ![conversation.userLow, conversation.userHigh].includes(user.id) || ![conversation.userLow, conversation.userHigh].includes(input.recipientId) || input.recipientId === user.id) throw new Error("This conversation is unavailable.");
      const [own, peer, blocked, gift] = await Promise.all([
        trx.selectFrom("memberProfiles").select(["accountStatus", "ageAssuranceStatus"]).where("userId", "=", user.id).executeTakeFirst(),
        trx.selectFrom("memberProfiles").select(["accountStatus", "ageAssuranceStatus"]).where("userId", "=", input.recipientId).executeTakeFirst(),
        trx.selectFrom("userBlocks").select("blockerId").where(eb => eb.or([
          eb.and([eb("blockerId", "=", user.id), eb("blockedId", "=", input.recipientId)]),
          eb.and([eb("blockerId", "=", input.recipientId), eb("blockedId", "=", user.id)]),
        ])).executeTakeFirst(),
        trx.selectFrom("virtualGifts").select(["id", "coinPrice"]).where("id", "=", input.giftId).where("active", "=", true).executeTakeFirst(),
      ]);
      if (!own || !peer || own.accountStatus !== "active" || peer.accountStatus !== "active" || own.ageAssuranceStatus !== "verified" || peer.ageAssuranceStatus !== "verified" || blocked) throw new Error("Gifting is unavailable for this conversation.");
      if (!gift) throw new Error("This gift is no longer available.");
      await trx.insertInto("walletAccounts").values({ userId: user.id }).onConflict(oc => oc.column("userId").doNothing()).execute();
      const account = await trx.selectFrom("walletAccounts").select("balance").where("userId", "=", user.id).forUpdate().executeTakeFirstOrThrow();
      const price = BigInt(gift.coinPrice);
      const balance = BigInt(account.balance);
      if (balance < price) throw new Error("You don't have enough coins for this gift.");
      const nextBalance = balance - price;
      const transaction = await trx.insertInto("giftTransactions").values({
        senderId: user.id, recipientId: input.recipientId, conversationId: input.conversationId, giftId: gift.id, coinPrice: price.toString(), idempotencyKey: input.idempotencyKey,
      }).returning("id").executeTakeFirstOrThrow();
      await trx.updateTable("walletAccounts").set({ balance: nextBalance.toString(), updatedAt: new Date() }).where("userId", "=", user.id).execute();
      await trx.insertInto("walletLedger").values({
        userId: user.id, amount: (-price).toString(), balanceAfter: nextBalance.toString(), entryType: "gift_sent", referenceType: "gift_transaction", referenceId: String(transaction.id), idempotencyKey: "gift:" + input.idempotencyKey,
      }).execute();
      return { id: String(transaction.id), coinPrice: price.toString(), replayed: false };
    });
    return response(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to send gift.";
    const status = message.includes("Not authenticated") ? 401 : message === "This conversation is unavailable." ? 404 : 400;
    return response({ message: status === 401 ? "Please sign in." : message }, status);
  }
}