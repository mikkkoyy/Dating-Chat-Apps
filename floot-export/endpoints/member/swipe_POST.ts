import { db } from "../../helpers/db";
import { getServerUserSession } from "../../helpers/getServerUserSession";
import { schema } from "./swipe_POST.schema";
import superjson from "superjson";
export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);
    const input = schema.parse(superjson.parse(await request.text()));
    const result = await db.transaction().execute(async trx => {
      const own = await trx.selectFrom("memberProfiles").select(["ageAssuranceStatus", "accountStatus"]).where("userId", "=", user.id).executeTakeFirst();
      const target = await trx.selectFrom("memberProfiles").select(["userId", "ageAssuranceStatus", "accountStatus"]).where("userId", "=", input.targetId).executeTakeFirst();
      const blocked = await trx.selectFrom("userBlocks").select("blockerId").where(eb => eb.or([
        eb.and([eb("blockerId", "=", user.id), eb("blockedId", "=", input.targetId)]),
        eb.and([eb("blockerId", "=", input.targetId), eb("blockedId", "=", user.id)]),
      ])).executeTakeFirst();
      if (!own || own.ageAssuranceStatus !== "verified" || own.accountStatus !== "active" || !target || target.ageAssuranceStatus !== "verified" || target.accountStatus !== "active" || input.targetId === user.id || blocked) throw new Error("Not eligible to interact with this profile.");
      await trx.insertInto("profileSwipes").values({ actorId: user.id, targetId: input.targetId, action: input.action }).onConflict(oc => oc.columns(["actorId", "targetId"]).doUpdateSet({ action: input.action, createdAt: new Date() })).execute();
      if (input.action === "pass") return false;
      const reciprocal = await trx.selectFrom("profileSwipes").select("id").where("actorId", "=", input.targetId).where("targetId", "=", user.id).where("action", "in", ["like", "super_like"]).executeTakeFirst();
      if (!reciprocal) return false;
      const low = Math.min(user.id, input.targetId), high = Math.max(user.id, input.targetId);
      await trx.insertInto("profileMatches").values({ userLow: low, userHigh: high }).onConflict(oc => oc.columns(["userLow", "userHigh"]).doNothing()).execute();
      await trx.insertInto("conversations").values({ userLow: low, userHigh: high }).onConflict(oc => oc.columns(["userLow", "userHigh"]).doNothing()).execute();
      return true;
    });
    return new Response(superjson.stringify({ matched: result }), { headers: { "Content-Type": "application/json" } });
  } catch (error) {
    const status = error instanceof Error && error.message.includes("Not authenticated") ? 401 : 400;
    return new Response(superjson.stringify({ message: status === 401 ? "Please sign in." : "This action is not available." }), { status, headers: { "Content-Type": "application/json" } });
  }
}