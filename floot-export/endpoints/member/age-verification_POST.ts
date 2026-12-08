import {db} from "../../helpers/db";
import {getServerUserSession} from "../../helpers/getServerUserSession";
import superjson from "superjson";

const json=(data:unknown,status=200)=>new Response(superjson.stringify(data),{status,headers:{"Content-Type":"application/json","Cache-Control":"no-store"}});
function toHex(bytes:Uint8Array){return Array.from(bytes,b=>b.toString(16).padStart(2,"0")).join("");}
function safeEqual(a:string,b:string){if(a.length!==b.length)return false;let diff=0;for(let i=0;i<a.length;i++)diff|=a.charCodeAt(i)^b.charCodeAt(i);return diff===0;}
async function validResponseSignature(raw:string,signature:string,secret:string){
 const key=await crypto.subtle.importKey("raw",new TextEncoder().encode(secret),{name:"HMAC",hash:"SHA-256"},false,["sign"]);
 const digest=await crypto.subtle.sign("HMAC",key,new TextEncoder().encode(raw));
 return safeEqual(toHex(new Uint8Array(digest)),signature.trim().toLowerCase());
}
export async function handle(request:Request){
 let userId:number|undefined;
 let requestId:string|undefined;
 try{
  const {user}=await getServerUserSession(request);userId=user.id;
  const env=process.env as Record<string,string|undefined>;
  const apiKey=env.VERIFF_API_KEY,base=env.VERIFF_API_BASE_URL,secret=env.VERIFF_SHARED_SECRET,callback=env.VERIFF_CALLBACK_URL;
  if(env.AGE_ASSURANCE_PROVIDER!=="veriff"||env.VERIFF_AGE_VALIDATION_ENABLED!=="true"||env.VERIFF_AGE_THRESHOLD!=="18"||!apiKey||!base||!secret||!callback)return json({message:"Age verification is not configured yet. Please try again later."},503);
  const baseUrl=new URL(base);const callbackUrl=new URL(callback);
  if(baseUrl.protocol!=="https:"||callbackUrl.protocol!=="https:"||baseUrl.username||baseUrl.password)return json({message:"Age verification configuration is invalid."},503);
  const profile=await db.selectFrom("memberProfiles").select(["accountStatus","ageAssuranceStatus"]).where("userId","=",user.id).executeTakeFirst();
  if(!profile||profile.accountStatus!=="active")return json({message:"This account cannot start verification."},403);
  if(profile.ageAssuranceStatus==="verified")return json({message:"Your age is already verified."},409);
  const existing=await db.selectFrom("ageVerificationRequests").select("id").where("userId","=",user.id).where("provider","=","veriff").where("status","=","pending").executeTakeFirst();
  if(existing)return json({message:"You already have a verification in progress. Please wait for its result."},409);
  const requestRow=await db.insertInto("ageVerificationRequests").values({userId:user.id,provider:"veriff",status:"pending"}).returning("id").executeTakeFirstOrThrow();
  requestId=String(requestRow.id);
  const vendorData=crypto.randomUUID();
  const response=await fetch(baseUrl.toString().replace(/\/+$/,"")+"/v1/sessions",{method:"POST",headers:{"Content-Type":"application/json","X-AUTH-CLIENT":apiKey},body:JSON.stringify({verification:{callback:callbackUrl.toString(),vendorData}}),signal:AbortSignal.timeout(20000)});
  if(!response.ok)throw new Error("Veriff session creation failed.");
  const rawResponse=await response.text();
  const responseSignature=response.headers.get("x-hmac-signature")||"";
  const responseApiKey=response.headers.get("x-auth-client")||"";
  if(!safeEqual(responseApiKey,apiKey)||!responseSignature||!await validResponseSignature(rawResponse,responseSignature,secret))throw new Error("Veriff response authentication failed.");
  let payload:{status?:string;verification?:{id?:string;url?:string;host?:string}};
  try{payload=JSON.parse(rawResponse) as typeof payload;}catch{throw new Error("Veriff returned an invalid session response.");}
  const sessionId=payload.verification?.id;const sessionUrl=payload.verification?.url;const sessionHost=payload.verification?.host;
  if(payload.status!=="success"||!sessionId||!sessionUrl||!sessionHost)throw new Error("Veriff returned an invalid session.");
  const hostedUrl=new URL(sessionUrl);const trustedHost=new URL(sessionHost);
  if(hostedUrl.protocol!=="https:"||trustedHost.protocol!=="https:"||hostedUrl.origin!==trustedHost.origin||hostedUrl.username||hostedUrl.password)throw new Error("Veriff returned an invalid session URL.");
  await db.updateTable("ageVerificationRequests").set({providerReference:sessionId,updatedAt:new Date()}).where("id","=",requestRow.id).where("userId","=",user.id).execute();
  return json({url:hostedUrl.toString(),requestId});
 }catch(error){
  if(requestId&&userId!==undefined)await db.updateTable("ageVerificationRequests").set({status:"expired",completedAt:new Date(),updatedAt:new Date()}).where("id","=",requestId).where("userId","=",userId).where("status","=","pending").execute().catch(()=>{});
  const message=error instanceof Error?error.message:"Unable to start age verification.";
  const auth=message.includes("Not authenticated");
  return json({message:auth?"Please sign in.":message.includes("Age verification")?message:"Unable to start age verification right now."},auth?401:400);
 }
}
