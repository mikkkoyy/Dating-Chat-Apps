import superjson from "superjson";
import { db } from "../../helpers/db";
import { getServerUserSession } from "../../helpers/getServerUserSession";
import { schema } from "./subscription_POST.schema";
import type { Json } from "../../helpers/schema";

const json = (data: unknown, status = 200) =>
  new Response(superjson.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });

function getIdentity(subscription: Record<string, unknown>): string | null {
  if (typeof subscription.endpoint === "string" && subscription.endpoint.length <= 2048) {
    const keys = subscription.keys;
    if (keys && typeof keys === "object" &&
      typeof (keys as Record<string, unknown>).p256dh === "string" &&
      typeof (keys as Record<string, unknown>).auth === "string") {
      return subscription.endpoint;
    }
  }
  if (typeof subscription.fcmToken === "string" && subscription.fcmToken.length > 0 && subscription.fcmToken.length <= 4096) {
    return subscription.fcmToken;
  }
  if (typeof subscription.apnsToken === "string" && subscription.apnsToken.length > 0 && subscription.apnsToken.length <= 4096) {
    return subscription.apnsToken;
  }
  return null;
}

export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);
    const input = schema.parse(superjson.parse(await request.text()));

    if (input.action === "remove") {
      if (!input.identity) return json({ error: "Push identity is required." }, 400);
      await db.deleteFrom("pushSubscriptions")
        .where("identity", "=", input.identity)
        .where("userId", "=", user.id)
        .execute();
      return json({ ok: true });
    }

    const subscription = input.subscription;
    if (!subscription) return json({ error: "Push subscription is required." }, 400);
    const identity = getIdentity(subscription);
    if (!identity) return json({ error: "The device push subscription is invalid." }, 400);

    await db.insertInto("pushSubscriptions")
      .values({ identity, userId: user.id, subscription: subscription as Json })
      .onConflict((conflict) => conflict.column("identity").doUpdateSet({
        userId: user.id,
        subscription: subscription as Json,
        updatedAt: new Date(),
      }))
      .execute();

    return json({ ok: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to update push subscription.";
    const unauthorized = message.toLowerCase().includes("not authenticated");
    return json({ error: unauthorized ? "Please sign in." : message }, unauthorized ? 401 : 400);
  }
}
