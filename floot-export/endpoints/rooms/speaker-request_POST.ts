import {db} from "../../helpers/db";import {getServerUserSession} from "../../helpers/getServerUserSession";import {schema} from "./speaker-request_POST.schema";import superjson from "superjson";
const json=(data:unknown,status=200)=>new Response(superjson.stringify(data),{status,headers:{"Content-Type":"application/json","Cache-Control":"no-store"}});
export async function handle(request:Request){try{const {user}=await getServerUserSession(request);const {roomId}=schema.parse(superjson.parse(await request.text()));const result=await db.transaction().execute(async trx=>{
 const own=await trx.selectFrom("memberProfiles").select(["accountStatus","ageAssuranceStatus"]).where("userId","=",user.id).executeTakeFirst();if(!own||own.accountStatus!=="active"||own.ageAssuranceStatus!=="verified")throw new Error("Independent adult verification is required.");
 const room=await trx.selectFrom("voiceRooms").select(["id","hostId","status"]).where("id","=",roomId).forUpdate().executeTakeFirst();if(!room||room.status!=="live")throw new Error("This room is no longer live.");
 const member=await trx.selectFrom("voiceRoomMembers").select("role").where("roomId","=",roomId).where("userId","=",user.id).executeTakeFirst();if(!member)throw new Error("Join the room before requesting to speak.");if(member.role!=="listener")return {status:"already-approved"};
 const blocked=await trx.selectFrom("userBlocks").select("blockerId").where(eb=>eb.or([eb.and([eb("blockerId","=",user.id),eb("blockedId","=",room.hostId)]),eb.and([eb("blockerId","=",room.hostId),eb("blockedId","=",user.id)])])).executeTakeFirst();if(blocked)throw new Error("This room is unavailable.");
 const existing=await trx.selectFrom("voiceRoomSpeakerRequests").select(["id","status"]).where("roomId","=",roomId).where("userId","=",user.id).executeTakeFirst();
 if(existing?.status==="pending")return {status:"pending"};
 if(existing)await trx.updateTable("voiceRoomSpeakerRequests").set({status:"pending",updatedAt:new Date()}).where("id","=",existing.id).execute();else await trx.insertInto("voiceRoomSpeakerRequests").values({roomId,userId:user.id,status:"pending"}).execute();
 return {status:"pending"};
 });return json(result);
 }catch(error){const message=error instanceof Error?error.message:"Unable to request the microphone.";return json({message:message.includes("Not authenticated")?"Please sign in.":message},message.includes("Not authenticated")?401:400);}}
