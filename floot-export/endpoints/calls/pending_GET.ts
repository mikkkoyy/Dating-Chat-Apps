import superjson from "superjson";
import {db} from "../../helpers/db";
import {getServerUserSession} from "../../helpers/getServerUserSession";
const json=(data:unknown,status=200)=>new Response(superjson.stringify(data),{status,headers:{"Content-Type":"application/json","Cache-Control":"no-store"}});
export async function handle(request:Request){
 try{
  const {user}=await getServerUserSession(request);
  const profile=await db.selectFrom("memberProfiles").select(["accountStatus","ageAssuranceStatus"]).where("userId","=",user.id).executeTakeFirst();
  if(!profile||profile.accountStatus!=="active"||profile.ageAssuranceStatus!=="verified")return json({invitation:null},200);
