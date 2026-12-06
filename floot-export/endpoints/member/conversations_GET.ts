import { db } from "../../helpers/db";
import { getServerUserSession } from "../../helpers/getServerUserSession";
import superjson from "superjson";

export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);
    const own = await db.selectFrom("memberProfiles").select(["accountStatus", "ageAssuranceStatus"]).where("userId", "=", user.id).executeTakeFirst();
    if (!own || own.accountStatus !== "active" || own.ageAssuranceStatus !== "verified") return new Response(superjson.stringify({ message: "Messaging is available after adult verification." }), { status: 403 });
