import superjson from "superjson";
export type OutputType={status:string;requestStatus:string|null;providerConfigured:boolean;provider:string;requestId:string|null;updatedAt:Date|null};
export const getAgeVerificationStatus=async():Promise<OutputType>=>{const response=await fetch("/_api/member/age-verification",{credentials:"include",cache:"no-store"});const data=superjson.parse<{message?:string}&OutputType>(await response.text());if(!response.ok)throw new Error(data.message||"Unable to load age-verification status.");return data;};

