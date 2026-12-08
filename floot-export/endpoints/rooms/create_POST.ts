import {db} from "../../helpers/db";
import {getServerUserSession} from "../../helpers/getServerUserSession";
import {schema} from "./create_POST.schema";
import superjson from "superjson";
const json=(data:unknown,status=200)=>new Response(superjson.stringify(data),{status,headers:{"Content-Type":"application/json","Cache-Control":"no-store"}});
export async function handle(request:Request){
 try{
  const {user}=await getServerUserSession(request);const input=schema.parse(superjson.parse(await request.text()));
  const result=await db.transaction().execute(async trx=>{
   const profile=await trx.selectFrom("memberProfiles").select(["accountStatus","ageAssuranceStatus"]).where("userId","=",user.id).forUpdate().executeTakeFirst();
   if(!profile||profile.accountStatus!=="active"||profile.ageAssuranceStatus!=="verified")throw new Error("Independent adult verification is required to host a voice room.");
   const room=await trx.insertInto("voiceRooms").values({hostId:user.id,title:input.title,topic:input.topic,maxSpeakers:input.maxSpeakers,status:"live"}).returning("id").executeTakeFirstOrThrow();
   await trx.insertInto("voiceRoomMembers").values({roomId:room.id,userId:user.id,role:"host"}).execute();
   return room;
  });
  return json({id:result.id});
 }catch(error){const message=error instanceof Error?error.message:"Unable to create room.";return json({message:message.includes("Not authenticated")?"Please sign in.":message},message.includes("Not authenticated")?401:400);}
}