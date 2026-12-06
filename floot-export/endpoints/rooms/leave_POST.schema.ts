import {z} from "zod";import superjson from "superjson";
export const schema=z.object({roomId:z.string().uuid()});
export async function leaveVoiceRoom(roomId:string){const response=await fetch("/_api/rooms/leave",{method:"POST",credentials:"include",headers:{"Content-Type":"application/json"},body:superjson.stringify(schema.parse({roomId}))});if(!response.ok){const data=superjson.parse<{message?:string}>(await response.text());throw new Error(data.message||"Unable to leave room.");}}

