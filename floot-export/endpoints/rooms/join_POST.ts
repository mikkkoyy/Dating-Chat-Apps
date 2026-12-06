import {db} from "../../helpers/db";import {getServerUserSession} from "../../helpers/getServerUserSession";import {schema} from "./join_POST.schema";import superjson from "superjson";
const json=(data:unknown,status=200)=>new Response(superjson.stringify(data),{status,headers:{"Content-Type":"application/json","Cache-Control":"no-store"}});
export async function handle(request:Request){
 try{
  const {user}=await getServerUserSession(request);const {roomId}=schema.parse(superjson.parse(await request.text()));
  const result=await db.transaction().execute(async trx=>{
   const own=await trx.selectFrom("memberProfiles").select(["accountStatus","ageAssuranceStatus"]).where("userId","=",user.id).executeTakeFirst();
   if(!own||own.accountStatus!=="active"||own.ageAssuranceStatus!=="verified")throw new Error("Independent adult verification is required to join voice rooms.");
   const room=await trx.selectFrom("voiceRooms").selectAll().where("id","=",roomId).where("status","=","live").forUpdate().executeTakeFirst();
