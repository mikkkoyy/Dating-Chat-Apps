import {db} from "../../helpers/db";
import {getServerUserSession} from "../../helpers/getServerUserSession";
import superjson from "superjson";
export async function handle(request:Request){
 try{
  const {user}=await getServerUserSession(request);
  const profile=await db.selectFrom("memberProfiles").select("ageAssuranceStatus").where("userId","=",user.id).executeTakeFirst();
  const latest=await db.selectFrom("ageVerificationRequests").select(["id","status","updatedAt"]).where("userId","=",user.id).orderBy("createdAt","desc").executeTakeFirst();
  const env=process.env as Record<string,string|undefined>;
  const providerConfigured=env.AGE_ASSURANCE_PROVIDER==="veriff"&&env.VERIFF_AGE_VALIDATION_ENABLED==="true"&&env.VERIFF_AGE_THRESHOLD==="18"&&Boolean(env.VERIFF_API_KEY&&env.VERIFF_API_BASE_URL&&env.VERIFF_SHARED_SECRET&&env.VERIFF_CALLBACK_URL);
  return new Response(superjson.stringify({status:profile?.ageAssuranceStatus??"unverified",requestStatus:latest?.status??null,providerConfigured,provider:"veriff",requestId:latest?String(latest.id):null,updatedAt:latest?.updatedAt??null}),{headers:{"Content-Type":"application/json","Cache-Control":"no-store"}});
 }catch{return new Response(superjson.stringify({message:"Please sign in."}),{status:401,headers:{"Content-Type":"application/json"}});}
}
