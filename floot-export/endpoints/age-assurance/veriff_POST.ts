// floot:external
export const flootPreviewPublic = true;
export const flootPublic = true;
import {db} from "../../helpers/db";
import {mapVeriffDecision,verifyVeriffHmac} from "../../helpers/veriffSecurity";
export async function handle(request:Request){
 const env=process.env as Record<string,string|undefined>;
 if(env.AGE_ASSURANCE_PROVIDER!=="veriff"||env.VERIFF_AGE_VALIDATION_ENABLED!=="true"||env.VERIFF_AGE_THRESHOLD!=="18"||!env.VERIFF_SHARED_SECRET||!env.VERIFF_API_KEY)return new Response("Not configured",{status:404});
 if((request.headers.get("x-auth-client")||"")!==env.VERIFF_API_KEY)return Response.json({error:"Invalid sender"},{status:401});
 const raw=await request.text();const signature=request.headers.get("x-hmac-signature")||"";
 if(!signature||!await verifyVeriffHmac(raw,signature,env.VERIFF_SHARED_SECRET))return Response.json({error:"Invalid signature"},{status:401});
 let payload:{status?:string;verification?:{id?:string;status?:string}|null};
 try{payload=JSON.parse(raw) as typeof payload;}catch{return Response.json({error:"Invalid payload"},{status:400});}
 const sessionId=payload.verification?.id;const decision=payload.verification?.status;
 if(payload.status!=="success"||!sessionId||!decision)return Response.json({error:"Missing decision reference"},{status:400});
 const mapped=mapVeriffDecision(decision);
 const row=await db.selectFrom("ageVerificationRequests").select(["id","userId","status"]).where("provider","=","veriff").where("providerReference","=",sessionId).executeTakeFirst();
 if(!row)return Response.json({error:"Unknown verification session"},{status:404});
 if(row.status!=="pending")return Response.json({received:true,duplicate:true});
 if(mapped==="pending")return Response.json({received:true});
 await db.transaction().execute(async trx=>{
  const locked=await trx.selectFrom("ageVerificationRequests").select(["id","userId","status"]).where("id","=",row.id).forUpdate().executeTakeFirst();
  if(!locked||locked.status!=="pending")return;
  await trx.updateTable("ageVerificationRequests").set({status:mapped,completedAt:new Date(),updatedAt:new Date()}).where("id","=",locked.id).execute();
  await trx.updateTable("memberProfiles").set({ageAssuranceStatus:mapped==="verified"?"verified":"rejected",updatedAt:new Date()}).where("userId","=",locked.userId).execute();
 });
 return Response.json({received:true});
}
