import { db } from "../helpers/db";
import { getServerUserSession } from "../helpers/getServerUserSession";
import { sql } from "kysely";
import superjson from "superjson";
import { getProfileAvatarUrl } from "../helpers/getProfileAvatarUrl";
const json=(data:unknown,status=200)=>new Response(superjson.stringify(data),{status,headers:{"Content-Type":"application/json","Cache-Control":"no-store"}});
export async function handle(request:Request){
  try{
    const {user}=await getServerUserSession(request);
    const profile=await db.selectFrom("memberProfiles").select(["accountStatus","ageAssuranceStatus"]).where("userId","=",user.id).executeTakeFirst();
    if(!profile||profile.accountStatus!=="active"||profile.ageAssuranceStatus!=="verified")return json({message:"Independent adult verification is required to browse voice rooms."},403);
    const rooms=await db.selectFrom("voiceRooms").innerJoin("users","voiceRooms.hostId","users.id").innerJoin("memberProfiles","voiceRooms.hostId","memberProfiles.userId")
      .select(["voiceRooms.id","voiceRooms.title","voiceRooms.topic","voiceRooms.hostId","voiceRooms.maxSpeakers","voiceRooms.createdAt","users.displayName as hostName","memberProfiles.avatarUrl as hostAvatarUrl"])
      .where("voiceRooms.status","=","live").where("memberProfiles.accountStatus","=","active").where("memberProfiles.ageAssuranceStatus","=","verified")
      .orderBy("voiceRooms.createdAt","desc").limit(50).execute();
    const blocked=await db.selectFrom("userBlocks").select(["blockerId","blockedId"]).where(eb=>eb.or([eb("blockerId","=",user.id),eb("blockedId","=",user.id)])).execute();
    const hidden=new Set(blocked.map(row=>row.blockerId===user.id?row.blockedId:row.blockerId));
    const roomMembers=rooms.length?await db.selectFrom("voiceRoomMembers").select(["roomId","userId"]).where("roomId","in",rooms.map(room=>room.id)).execute():[];
    const blockedRooms=new Set(roomMembers.filter(member=>hidden.has(member.userId)).map(member=>member.roomId));
    const visibleRooms=rooms.filter(room=>!hidden.has(room.hostId)&&!blockedRooms.has(room.id));
    const counts=visibleRooms.length?await db.selectFrom("voiceRoomMembers").select([
      "roomId",
      sql<number>`count(*) filter (where role in ('host','moderator','speaker'))`.as("speakers"),
      sql<number>`count(*) filter (where role = 'listener')`.as("listeners")
    ]).where("roomId","in",visibleRooms.map(room=>room.id)).groupBy("roomId").execute():[];
    const countByRoom=new Map(counts.map(row=>[row.roomId,{speakers:Number(row.speakers),listeners:Number(row.listeners)}]));
    const result=await Promise.all(visibleRooms.map(async room=>({...room,hostAvatarUrl:await getProfileAvatarUrl(room.hostAvatarUrl),speakerCount:countByRoom.get(room.id)?.speakers||0,listenerCount:countByRoom.get(room.id)?.listeners||0})));
    return json({rooms:result});
  }catch(error){const message=error instanceof Error?error.message:"Unable to load rooms.";return json({message:message.includes("Not authenticated")?"Please sign in.":"Unable to load voice rooms."},message.includes("Not authenticated")?401:500);}
}