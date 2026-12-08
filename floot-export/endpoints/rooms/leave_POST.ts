import {db} from "../../helpers/db";import {getServerUserSession} from "../../helpers/getServerUserSession";import {schema} from "./leave_POST.schema";import superjson from "superjson";
const json=(data:unknown,status=200)=>new Response(superjson.stringify(data),{status,headers:{"Content-Type":"application/json","Cache-Control":"no-store"}});
export async function handle(request:Request){
 try{
  const {user}=await getServerUserSession(request);const input=schema.parse(superjson.parse(await request.text()));
  const result=await db.transaction().execute(async trx=>{
   const room=await trx.selectFrom("voiceRooms").select(["id","hostId","status"]).where("id","=",input.roomId).forUpdate().executeTakeFirst();
   if(!room)return {ended:false};
   if(room.hostId===user.id){
    if(room.status==="live")await trx.updateTable("voiceRooms").set({status:"ended",endedAt:new Date()}).where("id","=",room.id).execute();
    await trx.updateTable("voiceRoomSpeakerRequests").set({status:"declined",updatedAt:new Date()}).where("roomId","=",room.id).where("status","=","pending").execute();
    await trx.deleteFrom("voiceRoomMembers").where("roomId","=",room.id).execute();
    return {ended:true};
   }
   await trx.updateTable("voiceRoomSpeakerRequests").set({status:"declined",updatedAt:new Date()}).where("roomId","=",room.id).where("userId","=",user.id).where("status","=","pending").execute();
   await trx.deleteFrom("voiceRoomMembers").where("roomId","=",room.id).where("userId","=",user.id).execute();
   return {ended:false};
  });
  return json({ok:true,...result});
 }catch(error){const message=error instanceof Error?error.message:"Unable to leave room.";return json({message:message.includes("Not authenticated")?"Please sign in.":message},message.includes("Not authenticated")?401:400);}
}
