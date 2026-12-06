import { db } from "../../helpers/db";
import { getServerUserSession } from "../../helpers/getServerUserSession";
import { schema } from "./profile_POST.schema";
import superjson from "superjson";
export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);
    const input = schema.parse(superjson.parse(await request.text()));
    await db.updateTable("memberProfiles").set({ displayName: input.displayName, bio: input.bio, city: input.city, interests: input.interests, updatedAt: new Date() }).where("userId", "=", user.id).execute();
