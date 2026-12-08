import { publish } from "@floot/realtime";
import superjson from "superjson";
import { db } from "../../helpers/db";
import { getServerUserSession } from "../../helpers/getServerUserSession";
import { channels } from "../../helpers/realtimeChannels";
import { schema } from "./respond_POST.schema";
const json=(data:unknown,status=200)=>new Response(superjson.stringify(data),{status,headers:{"Content-Type":"application/json","Cache-Control":"no-store"}});
export async function handle(request:Request){
 try{
  const {user}=await getServerUserSession(request);
  const input=schema.parse(superjson.parse(await request.text()));
  const invitation=await db.selectFrom("callInvitations").selectAll().where("id","=",input.invitationId).executeTakeFirst();
  if(!invitation)return json({error:"Call invitation not found."},404);
  const isCallee=invitation.calleeId===user.id;const isCaller=invitation.callerId===user.id;
  if((input.action==="accept"||input.action==="decline")&&!isCallee)return json({error:"Only the invited member can accept or decline."},403);
  if(input.action==="cancel"&&!isCaller)return json({error:"Only the caller can cancel this invitation."},403);
  if(invitation.status!=="ringing"||invitation.expiresAt<=new Date())return json({error:"This call invitation has expired."},409);
  const status=input.action==="accept"?"accepted":input.action==="decline"?"declined":"cancelled";
  const changed=await db.updateTable("callInvitations").set({status,respondedAt:new Date()}).where("id","=",input.invitationId).where("status","=","ringing").where("expiresAt",">",new Date()).returning(["id"]).executeTakeFirst();
  if(!changed)return json({error:"This invitation has already been handled."},409);
  const recipientId=isCallee?invitation.callerId:invitation.calleeId;
  await publish(channels.user(String(recipientId)),{type:"call_status",invitationId:invitation.id,status,conversationId:String(invitation.conversationId)});
  return json({ok:true,status,conversationId:String(invitation.conversationId)});
 }catch(error){const message=error instanceof Error?error.message:"Unable to respond to call.";return json({error:message.includes("Not authenticated")?"Please sign in.":message},message.includes("Not authenticated")?401:400);}
}
