import {db} from "../../helpers/db";import {getServerUserSession} from "../../helpers/getServerUserSession";import {schema} from "./moderate_POST.schema";import superjson from "superjson";
const json=(data:unknown,status=200)=>new Response(superjson.stringify(data),{status,headers:{"Content-Type":"application/json","Cache-Control":"no-store"}});
export async function handle(request:Request){try{const {user}=await getServerUserSession(request);const input=schema.parse(superjson.parse(await request.text()));await db.transaction().execute(async trx=>{
 const room=await trx.selectFrom("voiceRooms").select(["id","hostId","maxSpeakers","status"]).where("id","=",input.roomId).forUpdate().executeTakeFirst();if(!room||room.status!=="live")throw new Error("This room is no longer live.");
 const profile=await trx.selectFrom("memberProfiles").select(["accountStatus","ageAssuranceStatus"]).where("userId","=",user.id).executeTakeFirst();if(!profile||profile.accountStatus!=="active"||profile.ageAssuranceStatus!=="verified")throw new Error("An active, independently age-verified account is required to moderate.");
 const actor=await trx.selectFrom("voiceRoomMembers").select("role").where("roomId","=",room.id).where("userId","=",user.id).executeTakeFirst();if(!actor||!["host","moderator"].includes(actor.role))throw new Error("Only the host or a moderator can manage speakers.");
 if(input.targetUserId===room.hostId)throw new Error("The host cannot be moderated.");
 const target=await trx.selectFrom("voiceRoomMembers").select("role").where("roomId","=",room.id).where("userId","=",input.targetUserId).executeTakeFirst();if(!target)throw new Error("That member is no longer in the room.");if(actor.role==="moderator"&&target.role==="moderator")throw new Error("Moderators cannot change another moderator’s room access.");
 if(input.action==="approve"){
  if(target.role!=="listener")throw new Error("That member is already a speaker.");
  const count=await trx.selectFrom("voiceRoomMembers").select(eb=>eb.fn.countAll<number>().as("total")).where("roomId","=",room.id).where("role","in",["host","moderator","speaker"]).executeTakeFirst();
  if(Number(count?.total||0)>=room.maxSpeakers)throw new Error("All speaker seats are currently occupied.");
  await trx.updateTable("voiceRoomMembers").set({role:"speaker"}).where("roomId","=",room.id).where("userId","=",input.targetUserId).execute();
  await trx.updateTable("voiceRoomSpeakerRequests").set({status:"approved",updatedAt:new Date()}).where("roomId","=",room.id).where("userId","=",input.targetUserId).execute();
 }else if(input.action==="decline"){
  await trx.updateTable("voiceRoomSpeakerRequests").set({status:"declined",updatedAt:new Date()}).where("roomId","=",room.id).where("userId","=",input.targetUserId).where("status","=","pending").execute();
 }else if(input.action==="remove"){
  await trx.deleteFrom("voiceRoomMembers").where("roomId","=",room.id).where("userId","=",input.targetUserId).execute();
  await trx.updateTable("voiceRoomSpeakerRequests").set({status:"declined",updatedAt:new Date()}).where("roomId","=",room.id).where("userId","=",input.targetUserId).execute();
 }else{
  if(!["host","moderator","speaker"].includes(target.role))throw new Error("Only speakers can be muted or unmuted.");
  await trx.updateTable("voiceRoomMembers").set({role:input.action==="mute"?"listener":"speaker"}).where("roomId","=",room.id).where("userId","=",input.targetUserId).execute();
 }
 });return json({ok:true});}catch(error){const message=error instanceof Error?error.message:"Unable to moderate this room.";return json({message:message.includes("Not authenticated")?"Please sign in.":message},message.includes("Not authenticated")?401:400);}}
