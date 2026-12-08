import {getPaymentCallbackEventFromRequest,PaymentCallbackEvent} from "@floot/payments";
import {db} from "../../helpers/db";
import {fulfillCoinTopup} from "../../helpers/fulfillCoinTopup";
import {OutputType} from "./event_POST.schema";

// floot:external — invoked by the payment provider callback, not by an app page.
export async function handle(request:Request){
 let event:PaymentCallbackEvent;
 try{event=await getPaymentCallbackEventFromRequest(request);}catch{return Response.json({error:"Invalid payment callback"} satisfies OutputType,{status:400});}
 // This build intentionally accepts preview/test payments only.
 if(event.stage!=="dev")return new Response(null,{status:404});
 if(event.type==="payment.succeeded"&&event.metadata?.minglephTopupOrderId){
  const orderId=event.metadata.minglephTopupOrderId;
  try{
   await fulfillCoinTopup({orderId,paymentIntentId:event.paymentIntentId??"",amount:event.amount??0,currency:event.currency??""});
   await db.insertInto("paymentEventReceipts").values({eventId:event.eventId,eventType:event.type,stage:event.stage}).onConflict(oc=>oc.column("eventId").doNothing()).execute();
  }catch(error){return Response.json({error:error instanceof Error?error.message:"Unable to apply payment."},{status:500});}
 }
 return Response.json({received:true} satisfies OutputType);
}
