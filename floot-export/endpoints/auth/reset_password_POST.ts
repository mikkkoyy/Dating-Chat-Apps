import { db } from "../../helpers/db";
import { sql } from "kysely";
import { createHash, timingSafeEqual } from "crypto";
import superjson from "superjson";
import { schema } from "./reset_password_POST.schema";
import { generatePasswordHash } from "../../helpers/generatePasswordHash";

const MAX_ATTEMPTS_PER_CODE = 5;

