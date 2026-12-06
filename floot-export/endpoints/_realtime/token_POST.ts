import { createToken } from "@floot/realtime";
import superjson from "superjson";
import { db } from "../../helpers/db";
import { getServerUserSession } from "../../helpers/getServerUserSession";
import { channels } from "../../helpers/realtimeChannels";

// Mints a realtime token for the current connection. Who the user is and which
// channels they may access are both yours to set.
//
