import {z} from "zod";import superjson from "superjson";
export const schema=z.object({roomId:z.string().uuid()});
export async function joinVoiceRoom(roomId:string){
 const response=await fetch("/_api/rooms/join",{method:"POST",credentials:"include",headers:{"Content-Type":"application/json"},body:superjson.stringify(schema.parse({roomId}))});
 const data=superjson.parse<{roomName:string;role:string;message?:string;requests?:{userId:number;displayName:string;createdAt:Date}[]}>(await response.text());if(!response.ok)throw new Error(data.message||"Unable to join room.");return data;
}
