import { createHmac } from "node:crypto";
import superjson from "superjson";
import { schema } from "./token_POST.schema";
import { db } from "../../helpers/db";
import { getServerUserSession } from "../../helpers/getServerUserSession";

const json=(data:unknown,status=200)=>new Response(superjson.stringify(data),{status,headers:{"Content-Type":"application/json","Cache-Control":"no-store"}});
const b64url=(value:unknown)=>Buffer.from(typeof value==="string"?value:JSON.stringify(value)).toString("base64url");

export async function handle(request:Request){
 try{
  const {user}=await getServerUserSession(request);
  const input=schema.parse(superjson.parse(await request.text()));
  const env=process.env as unknown as Record<string,string|undefined>;
  const apiKey=env.LIVEKIT_API_KEY;const apiSecret=env.LIVEKIT_API_SECRET;const livekitUrl=env.LIVEKIT_URL;
  if(!apiKey||!apiSecret||!livekitUrl)return json({error:"LiveKit is not configured yet. Room setup is saved, but live audio is unavailable."},503);
  const profile=await db.selectFrom("memberProfiles").select(["accountStatus","ageAssuranceStatus"]).where("userId","=",user.id).executeTakeFirst();
  if(!profile||profile.accountStatus!=="active"||profile.ageAssuranceStatus!=="verified")return json({error:"Independent adult verification is required before joining calls or voice rooms."},403);
  const [kind,resourceId]=input.roomName.split(":");
  let canPublish=false;let roomRole="listener";
  if(kind==="room"){
   const room=await db.selectFrom("voiceRooms").select(["id","hostId","status"]).where("id","=",resourceId).executeTakeFirst();
   if(!room||room.status!=="live")return json({error:"This voice room is no longer live."},404);
   const membership=await db.selectFrom("voiceRoomMembers").select("role").where("roomId","=",resourceId).where("userId","=",user.id).executeTakeFirst();
   if(!membership)return json({error:"Join this room before requesting audio access."},403);
   const roomMembers=await db.selectFrom("voiceRoomMembers").select("userId").where("roomId","=",resourceId).execute();
   const memberIds=roomMembers.map(member=>member.userId).filter(id=>id!==user.id);
   if(memberIds.length){
    const blocked=await db.selectFrom("userBlocks").select("blockerId").where(eb=>eb.or([
     eb.and([eb("blockerId","=",user.id),eb("blockedId","in",memberIds)]),
     eb.and([eb("blockedId","=",user.id),eb("blockerId","in",memberIds)])
    ])).executeTakeFirst();
    if(blocked)return json({error:"This room is unavailable because a blocked member is already here."},403);
   }
   roomRole=membership.role;canPublish=["host","moderator","speaker"].includes(roomRole);
  }else if(kind==="call"){
   const conversation=await db.selectFrom("conversations").select(["id","userLow","userHigh"]).where("id","=",resourceId).executeTakeFirst();
   if(!conversation||![conversation.userLow,conversation.userHigh].includes(user.id))return json({error:"You are not a participant in this conversation."},403);
   const otherId=conversation.userLow===user.id?conversation.userHigh:conversation.userLow;
   const [peer,blocked]=await Promise.all([
    db.selectFrom("memberProfiles").select(["accountStatus","ageAssuranceStatus"]).where("userId","=",otherId).executeTakeFirst(),
    db.selectFrom("userBlocks").select("blockerId").where(eb=>eb.or([
     eb.and([eb("blockerId","=",user.id),eb("blockedId","=",otherId)]),
     eb.and([eb("blockerId","=",otherId),eb("blockedId","=",user.id)])
    ])).executeTakeFirst()
   ]);
   if(!peer||peer.accountStatus!=="active"||peer.ageAssuranceStatus!=="verified"||blocked)return json({error:"Calls are unavailable for this conversation."},403);
   canPublish=true;roomRole="participant";
  }else return json({error:"Invalid room type."},400);
  const now=Math.floor(Date.now()/1000);const expiresAt=now+3600;
  const header=b64url({alg:"HS256",typ:"JWT"});
  const payload=b64url({iss:apiKey,sub:String(user.id),name:user.displayName||"MinglePH member",nbf:now-5,exp:expiresAt,video:{room:input.roomName,roomJoin:true,canPublish,canSubscribe:true,canPublishData:true}});
  const unsigned=header+"."+payload;const signature=createHmac("sha256",apiSecret).update(unsigned).digest("base64url");
  return json({token:unsigned+"."+signature,url:livekitUrl,identity:String(user.id),expiresAt,canPublish,role:roomRole});
 }catch(error){const message=error instanceof Error?error.message:"Unable to create a room token.";return json({error:message.includes("Not authenticated")?"Please sign in.":message},message.includes("Not authenticated")?401:400);}
}
