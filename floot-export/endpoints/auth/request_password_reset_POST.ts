import { db } from "../../helpers/db";
import { sql } from "kysely";
import { createHash, randomInt } from "crypto";
import { sendEmail } from "@floot/email";
import superjson from "superjson";
import { schema } from "./request_password_reset_POST.schema";

// Who the code comes from. Until an email domain is verified in the Email tab,
// Floot sends from its own domain (keeping the display name) and delivers ONLY
