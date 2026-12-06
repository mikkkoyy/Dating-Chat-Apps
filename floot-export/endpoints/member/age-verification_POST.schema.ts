import superjson from "superjson";
export const startAgeVerification=async():Promise<{url:string;requestId:string}>=>{const response=await fetch("/_api/member/age-verification",{method:"POST",credentials:"include",headers:{"Content-Type":"application/json"},body:superjson.stringify({})});const data=superjson.parse<{url?:string;requestId?:string;message?:string}>(await response.text());if(!response.ok||!data.url||!data.requestId)throw new Error(data.message||"Unable to start age verification.");return {url:data.url,requestId:data.requestId};};

