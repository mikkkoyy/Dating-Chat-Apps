function toHex(bytes:Uint8Array){return Array.from(bytes,b=>b.toString(16).padStart(2,"0")).join("");}
function safeEqual(a:string,b:string){if(a.length!==b.length)return false;let diff=0;for(let i=0;i<a.length;i++)diff|=a.charCodeAt(i)^b.charCodeAt(i);return diff===0;}
export async function verifyVeriffHmac(raw:string,signature:string,secret:string){
 if(!signature||!secret)return false;
 const key=await crypto.subtle.importKey("raw",new TextEncoder().encode(secret),{name:"HMAC",hash:"SHA-256"},false,["sign"]);
 const digest=await crypto.subtle.sign("HMAC",key,new TextEncoder().encode(raw));
 return safeEqual(toHex(new Uint8Array(digest)),signature.trim().toLowerCase());
}
export function mapVeriffDecision(decision:string):"verified"|"rejected"|"pending"{
 if(decision==="approved")return "verified";
 if(["declined","expired","abandoned"].includes(decision))return "rejected";
 return "pending";
}