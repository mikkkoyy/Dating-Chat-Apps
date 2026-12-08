import { db } from "../../helpers/db";
import { getServerUserSession } from "../../helpers/getServerUserSession";
import { schema } from "./safety_POST.schema";
import superjson from "superjson";
export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);
    const input = schema.parse(superjson.parse(await request.text()));
    if (input.targetId === user.id) return new Response(superjson.stringify({ message: "You cannot take this action on your own account." }), { status: 400 });
    const target = await db.selectFrom("users").select("id").where("id", "=", input.targetId).executeTakeFirst();
    if (!target) return new Response(superjson.stringify({ message: "Member not found." }), { status: 404 });
    if (input.action === "block") {
      await db.insertInto("userBlocks").values({ blockerId: user.id, blockedId: input.targetId }).onConflict(oc => oc.doNothing()).execute();
    } else {
      if (!input.category) return new Response(superjson.stringify({ message: "Choose a report reason." }), { status: 400 });
      await db.insertInto("userReports").values({ reporterId: user.id, reportedId: input.targetId, category: input.category, details: input.details }).execute();
    }
    return new Response(superjson.stringify({ ok: true }), { headers: { "Content-Type": "application/json" } });
  } catch {
    return new Response(superjson.stringify({ message: "Please sign in." }), { status: 401 });
  }
}