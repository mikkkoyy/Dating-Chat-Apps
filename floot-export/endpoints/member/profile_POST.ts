import { db } from "../../helpers/db";
import { getServerUserSession } from "../../helpers/getServerUserSession";
import { schema } from "./profile_POST.schema";
import superjson from "superjson";
export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);
    const input = schema.parse(superjson.parse(await request.text()));
    await db.updateTable("memberProfiles").set({ displayName: input.displayName, bio: input.bio, city: input.city, interests: input.interests, updatedAt: new Date() }).where("userId", "=", user.id).execute();
    await db.updateTable("users").set({ displayName: input.displayName, updatedAt: new Date() }).where("id", "=", user.id).execute();
    return new Response(superjson.stringify({ ok: true }), { headers: { "Content-Type": "application/json" } });
  } catch (error) {
    const status = error instanceof Error && error.message.includes("Not authenticated") ? 401 : 400;
    return new Response(superjson.stringify({ message: status === 401 ? "Please sign in." : "Invalid profile details." }), { status, headers: { "Content-Type": "application/json" } });
  }
}