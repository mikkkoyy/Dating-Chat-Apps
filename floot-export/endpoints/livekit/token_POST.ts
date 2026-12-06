import { createHmac } from "node:crypto";
import superjson from "superjson";
import { schema } from "./token_POST.schema";
import { db } from "../../helpers/db";
import { getServerUserSession } from "../../helpers/getServerUserSession";

const json=(data:unknown,status=200)=>new Response(superjson.stringify(data),{status,headers:{"Content-Type":"application/json","Cache-Control":"no-store"}});
const b64url=(value:unknown)=>Buffer.from(typeof value==="string"?value:JSON.stringify(value)).toString("base64url");

