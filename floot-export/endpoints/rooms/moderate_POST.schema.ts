import {z} from "zod";import superjson from "superjson";
export const schema=z.object({roomId:z.string().uuid(),targetUserId:z.number().int().positive(),action:z.enum(["approve","decline","remove","mute","unmute"])});
export type InputType=z.infer<typeof schema>;
export async function moderateVoiceRoom(input:InputType){const body=schema.parse(input);const response=await fetch("/_api/rooms/moderate",{method:"POST",credentials:"include",headers:{"Content-Type":"application/json"},body:superjson.stringify(body)});const data=superjson.parse<{ok?:boolean;message?:string}>(await response.text());if(!response.ok)throw new Error(data.message||"Unable to moderate this room.");return data;}

