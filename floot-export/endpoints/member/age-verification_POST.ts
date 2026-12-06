import {db} from "../../helpers/db";
import {getServerUserSession} from "../../helpers/getServerUserSession";
import superjson from "superjson";

const json=(data:unknown,status=200)=>new Response(superjson.stringify(data),{status,headers:{"Content-Type":"application/json","Cache-Control":"no-store"}});
export async function handle(request:Request){
 let userId:number|undefined;
 let requestId:string|undefined;
 try{
