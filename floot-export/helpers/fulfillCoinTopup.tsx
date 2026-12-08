import {db} from "./db";

export async function fulfillCoinTopup(input:{orderId:string;paymentIntentId:string;amount:number;currency:string}){
 return db.transaction().execute(async trx=>{
  const order=await trx.selectFrom("coinTopupOrders").selectAll().where("id","=",input.orderId).forUpdate().executeTakeFirst();
  if(!order)throw new Error("Top-up order was not found.");
  if(order.currency.toLowerCase()!==input.currency.toLowerCase()||Number(order.amountPhp)!==input.amount)throw new Error("Payment amount does not match the top-up order.");
  if(order.status==="paid")return {credited:false,balance:null as string|null};
  if(order.status!=="pending")throw new Error("Top-up order is not payable.");
  if(order.paymentIntentId&&order.paymentIntentId!==input.paymentIntentId)throw new Error("Payment intent does not match this order.");
  await trx.insertInto("walletAccounts").values({userId:order.userId}).onConflict(oc=>oc.column("userId").doNothing()).execute();
  const account=await trx.selectFrom("walletAccounts").select("balance").where("userId","=",order.userId).forUpdate().executeTakeFirstOrThrow();
  const next=BigInt(account.balance)+BigInt(order.coins);
  await trx.updateTable("walletAccounts").set({balance:next.toString(),updatedAt:new Date()}).where("userId","=",order.userId).execute();
  await trx.insertInto("walletLedger").values({userId:order.userId,amount:String(order.coins),balanceAfter:next.toString(),entryType:"coin_topup",referenceType:"coin_topup_order",referenceId:String(order.id),idempotencyKey:"coin-topup:"+String(order.id)}).execute();
  await trx.updateTable("coinTopupOrders").set({status:"paid",paymentIntentId:input.paymentIntentId,creditedAt:new Date(),updatedAt:new Date()}).where("id","=",order.id).execute();
  return {credited:true,balance:next.toString()};
 });
}
