import superjson from "superjson";
import { db } from "../../helpers/db";
import { getServerUserSession } from "../../helpers/getServerUserSession";
import { schema } from "./subscription_POST.schema";
import type { Json } from "../../helpers/schema";

const json = (data: unknown, status = 200) =>
  new Response(superjson.stringify(data), {
    status,
