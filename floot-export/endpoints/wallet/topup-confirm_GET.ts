import {db} from "../../helpers/db";
import {getServerUserSession} from "../../helpers/getServerUserSession";
import {getPaymentsClientConfig,stripeRequest} from "@floot/payments";
import {fulfillCoinTopup} from "../../helpers/fulfillCoinTopup";
import superjson from "superjson";
const json=(data:unknown,status=200)=>new Response(superjson.stringify(data),{status,headers:{"Content-Type":"application/json","Cache-Control":"no-store"}});
export async function handle(request:Request){
 try{
  const {user}=await getServerUserSession(request);const sessionId=new URL(request.url).searchParams.get("sessionId");
  if(!sessionId||!sessionId.startsWith("cs_"))return json({message:"Checkout session is invalid."},400);
  const order=await db.selectFrom("coinTopupOrders").selectAll().where("checkoutSessionId","=",sessionId).where("userId","=",user.id).executeTakeFirst();
  if(!order)return json({message:"Top-up order was not found."},404);
  if(order.status==="paid")return json({status:"paid"});
  const {isLiveMode}=await getPaymentsClientConfig();if(isLiveMode)return json({message:"Live purchases are not enabled."},403);
  const session=await stripeRequest<{id:string;payment_status:string;payment_intent:string|null;amount_total:number|null;currency:string|null;metadata:Record<string,string>}>({method:"GET",path:"/v1/checkout/sessions/"+sessionId});
  if(session.id!==sessionId||session.payment_status!=="paid"||!session.payment_intent||session.metadata?.minglephTopupOrderId!==String(order.id))return json({status:"pending"});
  await fulfillCoinTopup({orderId:String(order.id),paymentIntentId:session.payment_intent,amount:session.amount_total??0,currency:session.currency??""});
  return json({status:"paid"});
 }catch(error){const message=error instanceof Error?error.message:"Unable to confirm payment.";const status=message.includes("Not authenticated")?401:400;return json({message:status===401?"Please sign in.":message},status);}
}
