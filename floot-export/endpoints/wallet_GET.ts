import { db } from "../helpers/db";
import { getServerUserSession } from "../helpers/getServerUserSession";
import superjson from "superjson";

export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);
    await db.insertInto("walletAccounts").values({ userId: user.id }).onConflict(oc => oc.column("userId").doNothing()).execute();
    const [account, history, gifts] = await Promise.all([
      db.selectFrom("walletAccounts").select("balance").where("userId", "=", user.id).executeTakeFirstOrThrow(),
      db.selectFrom("walletLedger").select(["id", "amount", "entryType", "createdAt"]).where("userId", "=", user.id).orderBy("createdAt", "desc").orderBy("id", "desc").limit(30).execute(),
      db.selectFrom("virtualGifts").select(["id", "name", "emoji", "coinPrice"]).where("active", "=", true).orderBy("sortOrder").execute(),
    ]);
    return new Response(superjson.stringify({ balance: String(account.balance), history: history.map(row => ({ id: String(row.id), amount: String(row.amount), entryType: row.entryType, createdAt: row.createdAt })), gifts: gifts.map(g => ({ ...g, coinPrice: String(g.coinPrice) })) }), { headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to load wallet.";
    return new Response(superjson.stringify({ message: message.includes("Not authenticated") ? "Please sign in." : "Unable to load wallet." }), { status: message.includes("Not authenticated") ? 401 : 500, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
  }
}