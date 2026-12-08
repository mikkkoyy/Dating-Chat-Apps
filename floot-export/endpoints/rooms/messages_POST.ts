import {db} from "../../helpers/db";import {getServerUserSession} from "../../helpers/getServerUserSession";import {schema} from "./messages_POST.schema";import {publish} from "@floot/realtime";import {channels} from "../../helpers/realtimeChannels";import superjson from "superjson";
const json=(data:unknown,status=200)=>new Response(superjson.stringify(data),{status,headers:{"Content-Type":"application/json","Cache-Control":"no-store"}});
export async function handle(request:Request){try{const {user}=await getServerUserSession(request);const input=schema.parse(superjson.parse(await request.text()));
 const message=await db.transaction().execute(async trx=>{
  const profile=await trx.selectFrom("memberProfiles").select(["accountStatus","ageAssuranceStatus"]).where("userId","=",user.id).executeTakeFirst();if(!profile||profile.accountStatus!=="active"||profile.ageAssuranceStatus!=="verified")throw new Error("Independent adult verification is required.");
  const room=await trx.selectFrom("voiceRooms").select(["id","hostId","status"]).where("id","=",input.roomId).forUpdate().executeTakeFirst();if(!room||room.status!=="live")throw new Error("This room is no longer live.");
  const member=await trx.selectFrom("voiceRoomMembers").select("role").where("roomId","=",input.roomId).where("userId","=",user.id).executeTakeFirst();if(!member)throw new Error("Join the room before sending messages.");
  const members=await trx.selectFrom("voiceRoomMembers").select("userId").where("roomId","=",input.roomId).execute();const memberIds=[...new Set([room.hostId,...members.map(m=>m.userId)])];
  const blocked=await trx.selectFrom("userBlocks").select("blockerId").where(eb=>eb.or([eb.and([eb("blockerId","=",user.id),eb("blockedId","in",memberIds)]),eb.and([eb("blockedId","=",user.id),eb("blockerId","in",memberIds)])])).executeTakeFirst();if(blocked)throw new Error("This room is unavailable because a blocked member is present.");
  const saved=await trx.insertInto("voiceRoomMessages").values({roomId:input.roomId,senderId:user.id,body:input.body}).returning(["id","body","senderId","createdAt"]).executeTakeFirstOrThrow();
  return {...saved,id:String(saved.id),senderName:user.displayName};
 });
 const result=await publish(channels.room(input.roomId),{type:"room-message",message});if(!result.ok)return json({message:"Message saved, but live delivery failed. Reopen the room chat to refresh."},202);
 return json({message});
 }catch(error){const message=error instanceof Error?error.message:"Unable to send room message.";return json({message:message.includes("Not authenticated")?"Please sign in.":message},message.includes("Not authenticated")?401:400);}}
