import {db} from "./db";

export async function fulfillCoinTopup(input:{orderId:string;paymentIntentId:string;amount:number;currency:string}){
 return db.transaction().execute(async trx=>{
  const order=await trx.selectFrom("coinTopupOrders").selectAll().where("id","=",input.orderId).forUpdate().executeTakeFirst();
  if(!order)throw new Error("Top-up order was not found.");
  if(order.currency.toLowerCase()!==input.currency.toLowerCase()||Number(order.amountPhp)!==input.amount)throw new Error("Payment amount does not match the top-up order.");
  if(order.status==="paid")return {credited:false,balance:null as string|null};
  if(order.status!=="pending")throw new Error("Top-up order is not payable.");
