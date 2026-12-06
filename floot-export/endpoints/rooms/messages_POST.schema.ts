import {z} from "zod";import superjson from "superjson";
export const schema=z.object({roomId:z.string().uuid(),body:z.string().trim().min(1).max(500)});
export async function sendRoomMessage(input:{roomId:string;body:string}){const response=await fetch("/_api/rooms/messages",{method:"POST",credentials:"include",headers:{"Content-Type":"application/json"},body:superjson.stringify(schema.parse(input))});const data=superjson.parse<{message?:string}>(await response.text());if(!response.ok)throw new Error(data.message||"Unable to send room message.");}

