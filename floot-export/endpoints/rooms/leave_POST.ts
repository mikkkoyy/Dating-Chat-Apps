import {db} from "../../helpers/db";import {getServerUserSession} from "../../helpers/getServerUserSession";import {schema} from "./leave_POST.schema";import superjson from "superjson";
const json=(data:unknown,status=200)=>new Response(superjson.stringify(data),{status,headers:{"Content-Type":"application/json","Cache-Control":"no-store"}});
export async function handle(request:Request){
 try{
  const {user}=await getServerUserSession(request);const input=schema.parse(superjson.parse(await request.text()));
  const result=await db.transaction().execute(async trx=>{
   const room=await trx.selectFrom("voiceRooms").select(["id","hostId","status"]).where("id","=",input.roomId).forUpdate().executeTakeFirst();
   if(!room)return {ended:false};
   if(room.hostId===user.id){
