import { db } from "../helpers/db";
import { getServerUserSession } from "../helpers/getServerUserSession";
import superjson from "superjson";

export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);
    await db.insertInto("walletAccounts").values({ userId: user.id }).onConflict(oc => oc.column("userId").doNothing()).execute();
    const [account, history, gifts] = await Promise.all([
