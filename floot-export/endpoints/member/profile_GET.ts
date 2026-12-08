import { db } from "../../helpers/db";
import { getServerUserSession } from "../../helpers/getServerUserSession";
import superjson from "superjson";
import { getProfileAvatarUrl } from "../../helpers/getProfileAvatarUrl";

export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);
    const profile = await db.selectFrom("memberProfiles").selectAll().where("userId", "=", user.id).executeTakeFirst();
    const resolved = profile ? { ...profile, avatarUrl: await getProfileAvatarUrl(profile.avatarUrl) } : null;
    return new Response(superjson.stringify({ profile: resolved }), { headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
  } catch {
    return new Response(superjson.stringify({ message: "Please sign in." }), { status: 401, headers: { "Content-Type": "application/json" } });
  }
}