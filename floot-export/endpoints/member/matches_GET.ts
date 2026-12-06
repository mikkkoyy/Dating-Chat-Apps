import { db } from "../../helpers/db";
import { getServerUserSession } from "../../helpers/getServerUserSession";
import superjson from "superjson";
export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);
    const own = await db.selectFrom("memberProfiles").select(["accountStatus", "ageAssuranceStatus"]).where("userId", "=", user.id).executeTakeFirst();
    if (!own || own.accountStatus !== "active" || own.ageAssuranceStatus !== "verified") return new Response(superjson.stringify({ message: "Matches are available after adult verification." }), { status: 403 });
    const rows = await db.selectFrom("profileMatches").selectAll().where(eb => eb.or([eb("userLow", "=", user.id), eb("userHigh", "=", user.id)])).orderBy("createdAt", "desc").limit(100).execute();
