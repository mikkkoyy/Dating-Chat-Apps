import {db} from "../../helpers/db";
import {getServerUserSession} from "../../helpers/getServerUserSession";
import {getPaymentsClientConfig} from "@floot/payments";
import {getOrCreateStripePriceId} from "../../helpers/getOrCreateStripePriceId";
import {createStripeCheckoutSession} from "../../helpers/createStripeCheckoutSession";
import superjson from "superjson";

const packages={
 coins_100_php49_v1:{name:"100 Mingle Coins",coins:100,amount:4900,price:49},
 coins_250_php99_v1:{name:"250 Mingle Coins",coins:250,amount:9900,price:99},
 coins_600_php199_v1:{name:"600 Mingle Coins",coins:600,amount:19900,price:199},
} as const;
const json=(data:unknown,status=200)=>new Response(superjson.stringify(data),{status,headers:{"Content-Type":"application/json","Cache-Control":"no-store"}});
export async function handle(request:Request){
 try{
  const {user}=await getServerUserSession(request);
  const {isLiveMode}=await getPaymentsClientConfig();
  if(isLiveMode)return json({message:"Live coin purchases are not enabled yet."},403);
  const body=superjson.parse<{packageKey?:string}>(await request.text());
  const key=body.packageKey as keyof typeof packages;const selected=packages[key];
  if(!selected)return json({message:"Choose a valid coin package."},400);
  const profile=await db.selectFrom("memberProfiles").select(["accountStatus","ageAssuranceStatus"]).where("userId","=",user.id).executeTakeFirst();
  if(!profile||profile.accountStatus!=="active"||profile.ageAssuranceStatus!=="verified")return json({message:"Independent adult verification is required before purchases."},403);
  const order=await db.insertInto("coinTopupOrders").values({userId:user.id,packageKey:key,coins:String(selected.coins),amountPhp:String(selected.amount),currency:"php",status:"pending"}).returning("id").executeTakeFirstOrThrow();
  try{
   const priceId=await getOrCreateStripePriceId({key,name:selected.name+" (PHP)",amount:selected.amount,currency:"php"});
   const metadata={minglephTopupOrderId:String(order.id),minglephUserId:String(user.id),minglephPackageKey:key,minglephCoins:String(selected.coins)};
   const session=await createStripeCheckoutSession(request,{mode:"payment",line_items:[{price:priceId,quantity:1}],metadata,payment_intent_data:{metadata},billing_address_collection:"auto"});
   await db.updateTable("coinTopupOrders").set({checkoutSessionId:session.id,updatedAt:new Date()}).where("id","=",order.id).execute();
   return json({url:session.url,orderId:String(order.id)});
  }catch(error){
   await db.updateTable("coinTopupOrders").set({status:"failed",updatedAt:new Date()}).where("id","=",order.id).execute();
   throw error;
  }
 }catch(error){const message=error instanceof Error?error.message:"Unable to start checkout.";const status=message.includes("Not authenticated")?401:message.includes("payments_not_ready")?503:400;return json({message:status===503?"Payments are temporarily unavailable.":status===401?"Please sign in.":message},status);}
}
