import { db } from "../../helpers/db";
import { getServerUserSession } from "../../helpers/getServerUserSession";
import superjson from "superjson";
export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);
    const own = await db.selectFrom("memberProfiles").select(["ageAssuranceStatus", "accountStatus"]).where("userId", "=", user.id).executeTakeFirst();
    if (!own || own.ageAssuranceStatus !== "verified" || own.accountStatus !== "active") {
      return new Response(superjson.stringify({ eligible: false, profiles: [] }), { headers: { "Content-Type": "application/json" } });
