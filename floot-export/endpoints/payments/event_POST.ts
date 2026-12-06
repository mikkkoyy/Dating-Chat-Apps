import {getPaymentCallbackEventFromRequest,PaymentCallbackEvent} from "@floot/payments";
import {db} from "../../helpers/db";
import {fulfillCoinTopup} from "../../helpers/fulfillCoinTopup";
import {OutputType} from "./event_POST.schema";

// floot:external — invoked by the payment provider callback, not by an app page.
export async function handle(request:Request){
 let event:PaymentCallbackEvent;
 try{event=await getPaymentCallbackEventFromRequest(request);}catch{return Response.json({error:"Invalid payment callback"} satisfies OutputType,{status:400});}
