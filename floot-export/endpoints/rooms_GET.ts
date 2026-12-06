import { db } from "../helpers/db";
import { getServerUserSession } from "../helpers/getServerUserSession";
import { sql } from "kysely";
import superjson from "superjson";
const json=(data:unknown,status=200)=>new Response(superjson.stringify(data),{status,headers:{"Content-Type":"application/json","Cache-Control":"no-store"}});
export async function handle(request:Request){
  try{
    const {user}=await getServerUserSession(request);
    const profile=await db.selectFrom("memberProfiles").select(["accountStatus","ageAssuranceStatus"]).where("userId","=",user.id).executeTakeFirst();
