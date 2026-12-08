import superjson from "superjson";
import {db} from "../../helpers/db";
import {getServerUserSession} from "../../helpers/getServerUserSession";
const json=(data:unknown,status=200)=>new Response(superjson.stringify(data),{status,headers:{"Content-Type":"application/json","Cache-Control":"no-store"}});
export async function handle(request:Request){
 try{
  const {user}=await getServerUserSession(request);
  const profile=await db.selectFrom("memberProfiles").select(["accountStatus","ageAssuranceStatus"]).where("userId","=",user.id).executeTakeFirst();
  if(!profile||profile.accountStatus!=="active"||profile.ageAssuranceStatus!=="verified")return json({invitation:null},200);
  const row=await db.selectFrom("callInvitations").innerJoin("memberProfiles","memberProfiles.userId","callInvitations.callerId").select(["callInvitations.id","callInvitations.conversationId","callInvitations.expiresAt","memberProfiles.displayName"]).where("callInvitations.calleeId","=",user.id).where("callInvitations.status","=","ringing").where("callInvitations.expiresAt",">",new Date()).orderBy("callInvitations.createdAt","desc").executeTakeFirst();
  return json({invitation:row?{invitationId:row.id,conversationId:String(row.conversationId),callerName:row.displayName,expiresAt:row.expiresAt.toISOString()}:null});
 }catch(error){const message=error instanceof Error?error.message:"Unable to check incoming calls.";return json({error:message.includes("Not authenticated")?"Please sign in.":message},message.includes("Not authenticated")?401:400);}
}
