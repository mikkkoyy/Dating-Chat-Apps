import { publish } from "@floot/realtime";
import { db } from "../../helpers/db";
import { getServerUserSession } from "../../helpers/getServerUserSession";
import { channels } from "../../helpers/realtimeChannels";
import { schema } from "./messages_POST.schema";
import superjson from "superjson";

export async function handle(request: Request) {
  try {
