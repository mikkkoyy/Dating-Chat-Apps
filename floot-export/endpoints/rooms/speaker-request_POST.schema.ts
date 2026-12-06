import {z} from "zod";import superjson from "superjson";
export const schema=z.object({roomId:z.string().uuid()});
export type InputType=z.infer<typeof schema>;
export async function requestRoomSpeaker(roomId:string){const body=schema.parse({roomId});const response=await fetch("/_api/rooms/speaker-request",{method:"POST",credentials:"include",headers:{"Content-Type":"application/json"},body:superjson.stringify(body)});const data=superjson.parse<{status:string;message?:string}>(await response.text());if(!response.ok)throw new Error(data.message||"Unable to request the microphone.");return data;}

