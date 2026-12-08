import {db} from "../../helpers/db";import {getServerUserSession} from "../../helpers/getServerUserSession";import {schema} from "./join_POST.schema";import superjson from "superjson";
const json=(data:unknown,status=200)=>new Response(superjson.stringify(data),{status,headers:{"Content-Type":"application/json","Cache-Control":"no-store"}});
export async function handle(request:Request){
 try{
  const {user}=await getServerUserSession(request);const {roomId}=schema.parse(superjson.parse(await request.text()));
  const result=await db.transaction().execute(async trx=>{
   const own=await trx.selectFrom("memberProfiles").select(["accountStatus","ageAssuranceStatus"]).where("userId","=",user.id).executeTakeFirst();
   if(!own||own.accountStatus!=="active"||own.ageAssuranceStatus!=="verified")throw new Error("Independent adult verification is required to join voice rooms.");
   const room=await trx.selectFrom("voiceRooms").selectAll().where("id","=",roomId).where("status","=","live").forUpdate().executeTakeFirst();
   if(!room)throw new Error("This room is no longer live.");
   const host=await trx.selectFrom("memberProfiles").select(["accountStatus","ageAssuranceStatus"]).where("userId","=",room.hostId).executeTakeFirst();
   if(!host||host.accountStatus!=="active"||host.ageAssuranceStatus!=="verified")throw new Error("This room is unavailable.");
   const existingMembers=await trx.selectFrom("voiceRoomMembers").select("userId").where("roomId","=",roomId).execute();
   const memberIds=existingMembers.map(member=>member.userId);
   if(memberIds.length){
    const blocked=await trx.selectFrom("userBlocks").select("blockerId").where(eb=>eb.or([
     eb.and([eb("blockerId","=",user.id),eb("blockedId","in",memberIds)]),
     eb.and([eb("blockedId","=",user.id),eb("blockerId","in",memberIds)])
    ])).executeTakeFirst();
    if(blocked)throw new Error("This room is unavailable because a blocked member is already here.");
   }
   const existing=await trx.selectFrom("voiceRoomMembers").select("role").where("roomId","=",roomId).where("userId","=",user.id).executeTakeFirst();
   if(existing)return {role:existing.role};
   await trx.insertInto("voiceRoomMembers").values({roomId,userId:user.id,role:"listener"}).execute();
   return {role:"listener"};
  });
  const requests=result.role==="host"||result.role==="moderator"?await db.selectFrom("voiceRoomSpeakerRequests").innerJoin("users","voiceRoomSpeakerRequests.userId","users.id").select(["voiceRoomSpeakerRequests.userId as userId","users.displayName as displayName","voiceRoomSpeakerRequests.createdAt as createdAt"]).where("voiceRoomSpeakerRequests.roomId","=",roomId).where("voiceRoomSpeakerRequests.status","=","pending").orderBy("voiceRoomSpeakerRequests.createdAt","asc").execute():[];
  return json({roomName:"room:"+roomId,role:result.role,requests});
 }catch(error){const message=error instanceof Error?error.message:"Unable to join room.";return json({message:message.includes("Not authenticated")?"Please sign in.":message},message.includes("Not authenticated")?401:403);}
}