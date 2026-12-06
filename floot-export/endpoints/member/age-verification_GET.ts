import {db} from "../../helpers/db";
import {getServerUserSession} from "../../helpers/getServerUserSession";
import superjson from "superjson";
export async function handle(request:Request){
 try{
  const {user}=await getServerUserSession(request);
  const profile=await db.selectFrom("memberProfiles").select("ageAssuranceStatus").where("userId","=",user.id).executeTakeFirst();
  const latest=await db.selectFrom("ageVerificationRequests").select(["id","status","updatedAt"]).where("userId","=",user.id).orderBy("createdAt","desc").executeTakeFirst();
  const env=process.env as Record<string,string|undefined>;
