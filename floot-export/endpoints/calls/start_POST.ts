import { publish } from "@floot/realtime";
import { sendPushNotifications } from "@floot/push";
import superjson from "superjson";
import { db } from "../../helpers/db";
import { getServerUserSession } from "../../helpers/getServerUserSession";
import { channels } from "../../helpers/realtimeChannels";
import { schema } from "./start_POST.schema";
const json=(data:unknown,status=200)=>new Response(superjson.stringify(data),{status,headers:{"Content-Type":"application/json","Cache-Control":"no-store"}});
export async function handle(request:Request){
 try{
  const {user}=await getServerUserSession(request);
  const input=schema.parse(superjson.parse(await request.text()));
  const conversation=await db.selectFrom("conversations").selectAll().where("id","=",input.conversationId).where(eb=>eb.or([eb("userLow","=",user.id),eb("userHigh","=",user.id)])).executeTakeFirst();
  if(!conversation)return json({error:"Conversation not found."},404);
  const calleeId=conversation.userLow===user.id?conversation.userHigh:conversation.userLow;
  const [own,peer,blocked]=await Promise.all([
   db.selectFrom("memberProfiles").select(["accountStatus","ageAssuranceStatus"]).where("userId","=",user.id).executeTakeFirst(),
   db.selectFrom("memberProfiles").select(["accountStatus","ageAssuranceStatus","displayName"]).where("userId","=",calleeId).executeTakeFirst(),
   db.selectFrom("userBlocks").select("blockerId").where(eb=>eb.or([eb.and([eb("blockerId","=",user.id),eb("blockedId","=",calleeId)]),eb.and([eb("blockerId","=",calleeId),eb("blockedId","=",user.id)])])).executeTakeFirst()
  ]);
  if(!own||!peer||own.accountStatus!=="active"||peer.accountStatus!=="active"||own.ageAssuranceStatus!=="verified"||peer.ageAssuranceStatus!=="verified"||blocked)return json({error:"Calls are unavailable for this conversation."},403);
  const existing=await db.selectFrom("callInvitations").select(["id","expiresAt"]).where("conversationId","=",input.conversationId).where("callerId","=",user.id).where("status","=","ringing").where("expiresAt",">",new Date()).executeTakeFirst();
  if(existing)return json({invitationId:existing.id,expiresAt:existing.expiresAt.toISOString()});
  const invitation=await db.insertInto("callInvitations").values({conversationId:input.conversationId,callerId:user.id,calleeId,status:"ringing",expiresAt:new Date(Date.now()+45000)}).returning(["id","expiresAt"]).executeTakeFirstOrThrow();
  await publish(channels.user(String(calleeId)),{type:"incoming_call",invitationId:invitation.id,conversationId:String(conversation.id),callerName:user.displayName||"A match",expiresAt:invitation.expiresAt.toISOString()});
  try {
   const subscriptions = await db.selectFrom("pushSubscriptions").select(["identity","subscription"]).where("userId","=",calleeId).execute();
   if (subscriptions.length) {
    const results = await sendPushNotifications(
     subscriptions.map(row => row.subscription as Parameters<typeof sendPushNotifications>[0][number]),
     {
      title:"Incoming voice call",
      body:`${user.displayName || "Your match"} is calling you`,
      url:`/call/${conversation.id}?invite=${encodeURIComponent(invitation.id)}`,
      tag:`call-${invitation.id}`,
      urgency:"high",
      ttl:45,
     }
    );
    const expired = results.flatMap((result,index) => result.gone ? [subscriptions[index].identity] : []);
    if (expired.length) await db.deleteFrom("pushSubscriptions").where("identity","in",expired).execute();
   }
  } catch (pushError) {
   console.error("Incoming call push delivery failed:",pushError);
  }
  return json({invitationId:invitation.id,expiresAt:invitation.expiresAt.toISOString()});
 }catch(error){const message=error instanceof Error?error.message:"Unable to start call.";return json({error:message.includes("Not authenticated")?"Please sign in.":message},message.includes("Not authenticated")?401:400);}
}
