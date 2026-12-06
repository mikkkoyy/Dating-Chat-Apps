import {z} from "zod";
import superjson from "superjson";
export const schema=z.object({title:z.string().trim().min(2).max(64),topic:z.string().trim().max(120).default(""),maxSpeakers:z.union([z.literal(4),z.literal(6),z.literal(8),z.literal(12),z.literal(16)]).default(8)});
export type InputType=z.infer<typeof schema>;
export async function createVoiceRoom(input:InputType):Promise<{id:string}>{
 const response=await fetch("/_api/rooms/create",{method:"POST",credentials:"include",headers:{"Content-Type":"application/json"},body:superjson.stringify(schema.parse(input))});
 const data=superjson.parse<{id:string;message?:string}>(await response.text());if(!response.ok)throw new Error(data.message||"Unable to create room.");return data;
}
