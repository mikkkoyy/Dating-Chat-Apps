import { db } from "../../helpers/db";
import { getServerUserSession } from "../../helpers/getServerUserSession";
import superjson from "superjson";
import { getProfileAvatarUrl } from "../../helpers/getProfileAvatarUrl";
export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);
    const own = await db.selectFrom("memberProfiles").select(["ageAssuranceStatus", "accountStatus"]).where("userId", "=", user.id).executeTakeFirst();
    if (!own || own.ageAssuranceStatus !== "verified" || own.accountStatus !== "active") {
      return new Response(superjson.stringify({ eligible: false, profiles: [] }), { headers: { "Content-Type": "application/json" } });
    }
    const blockedRows = await db.selectFrom("userBlocks").select(["blockerId", "blockedId"]).where(eb => eb.or([
      eb("blockerId", "=", user.id),
      eb("blockedId", "=", user.id),
    ])).execute();
    const blockedIds = blockedRows.map(row => row.blockerId === user.id ? row.blockedId : row.blockerId);
    let profileQuery = db.selectFrom("memberProfiles").select(["userId as id", "displayName as display_name", "birthDate as birth_date", "bio", "city", "avatarUrl as avatar_url", "interests", "identityVerified as is_verified"]).where("userId", "!=", user.id).where("accountStatus", "=", "active").where("ageAssuranceStatus", "=", "verified").where("userId", "not in", db.selectFrom("profileSwipes").select("targetId").where("actorId", "=", user.id));
    if (blockedIds.length) profileQuery = profileQuery.where("userId", "not in", blockedIds);
    const profiles = await profileQuery.limit(60).execute();
    const resolved = await Promise.all(profiles.map(async profile => ({ ...profile, avatar_url: await getProfileAvatarUrl(profile.avatar_url) })));
    return new Response(superjson.stringify({ eligible: true, profiles: resolved }), { headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
  } catch {
    return new Response(superjson.stringify({ message: "Please sign in." }), { status: 401, headers: { "Content-Type": "application/json" } });
  }
}