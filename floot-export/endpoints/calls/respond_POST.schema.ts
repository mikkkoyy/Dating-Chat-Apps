import { z } from "zod";
import superjson from "superjson";
export const schema=z.object({invitationId:z.string().uuid(),action:z.enum(["accept","decline","cancel"])});
export type InputType=z.infer<typeof schema>;
export type OutputType={ok:true;status:string;conversationId:string};
export const postRespondCall=async(body:InputType):Promise<OutputType>=>{
 const response=await fetch("/_api/calls/respond",{method:"POST",credentials:"include",headers:{"Content-Type":"application/json"},body:superjson.stringify(schema.parse(body))});
 const data=superjson.parse<OutputType|{error?:string}>(await response.text());
 if(!response.ok)throw new Error((data as {error?:string}).error||"Unable to respond to call.");
 return data as OutputType;
};
