import {useEffect,useState} from "react";
import {Phone,PhoneOff} from "lucide-react";
import {useAuth} from "../helpers/useAuth";
import {useRealtimeChannel,useRealtimeReconnect} from "./FlootRealtimeProvider";
import superjson from "superjson";
import {channels} from "../helpers/realtimeChannels";
import {listenToPush} from "../helpers/pushClient";
import {postRespondCall} from "../endpoints/calls/respond_POST.schema";
type Invite={invitationId:string;conversationId:string;callerName:string;expiresAt:string};
export default function IncomingCallPrompt(){
 const {authState}=useAuth();const [invite,setInvite]=useState<Invite|null>(null);const [busy,setBusy]=useState(false);const [error,setError]=useState("");
 const userId=authState.type==="authenticated"?String(authState.user.id):null;
 async function refreshPending(){if(!userId)return;try{const response=await fetch("/_api/calls/pending",{credentials:"include",cache:"no-store"});if(!response.ok)return;const data=superjson.parse<{invitation:Invite|null}>(await response.text());if(data.invitation&&Date.parse(data.invitation.expiresAt)>Date.now())setInvite(data.invitation);}catch{}}
 useEffect(()=>{void refreshPending();},[userId]);
 useEffect(()=>listenToPush(),[]);
 useEffect(()=>{
  const cap=(globalThis as unknown as {Capacitor?:{isNativePlatform?:()=>boolean;getPlatform?:()=>string;Plugins?:{FirebaseMessaging?:{createChannel?:(options:{id:string;name:string;importance:number;visibility:number})=>Promise<void>}}}}).Capacitor;
  if(!cap?.isNativePlatform?.()||cap.getPlatform?.()!=="android")return;
  const messaging=cap.Plugins?.FirebaseMessaging;
  if(!messaging?.createChannel)return;
  void messaging.createChannel({id:"fcm_fallback_notification_channel",name:"MinglePH notifications",importance:5,visibility:1}).catch(()=>{});
 },[]);
 useRealtimeReconnect(()=>{void refreshPending();});
 useRealtimeChannel(userId?channels.user(userId):null,(event:any)=>{
  if(event?.type==="incoming_call"&&typeof event.invitationId==="string"&&typeof event.conversationId==="string"){
   if(Date.parse(event.expiresAt)>Date.now())setInvite({invitationId:event.invitationId,conversationId:event.conversationId,callerName:String(event.callerName||"A match"),expiresAt:event.expiresAt});
  }
  if(event?.type==="call_status"&&["accepted","declined","cancelled"].includes(event.status))setInvite(current=>current&&event.invitationId===current.invitationId?null:current);
 });
 useEffect(()=>{if(!invite)return;const ms=Math.max(0,Date.parse(invite.expiresAt)-Date.now());const timer=setTimeout(()=>setInvite(null),ms);return()=>clearTimeout(timer);},[invite]);
 async function respond(action:"accept"|"decline"){
  if(!invite||busy)return;setBusy(true);setError("");
  try{const result=await postRespondCall({invitationId:invite.invitationId,action});setInvite(null);if(action==="accept")window.location.assign("/call/"+result.conversationId+"?invite="+encodeURIComponent(invite.invitationId));}
  catch(e){setError(e instanceof Error?e.message:"Unable to respond.");}
  finally{setBusy(false);}
 }
 if(!invite)return null;
 return <div style={{position:"fixed",inset:0,zIndex:10000,background:"rgba(25,14,32,.55)",display:"grid",placeItems:"center",padding:20}}><section role="dialog" aria-modal="true" aria-label="Incoming voice call" style={{width:"min(360px,100%)",borderRadius:24,background:"#fff",padding:24,boxShadow:"0 20px 70px #160c2480",textAlign:"center",color:"#35233f"}}><div style={{width:64,height:64,borderRadius:99,background:"#fbe8f0",color:"#c54e82",display:"grid",placeItems:"center",margin:"0 auto 14px"}}><Phone size={28}/></div><b style={{fontSize:20,display:"block"}}>Incoming voice call</b><p style={{margin:"8px 0 18px",color:"#796b80"}}>{invite.callerName} is calling you</p>{error&&<p role="alert" style={{color:"#b42318"}}>{error}</p>}<div style={{display:"flex",gap:12,justifyContent:"center"}}><button disabled={busy} onClick={()=>void respond("decline")} style={{border:0,borderRadius:14,padding:"12px 16px",background:"#f2edf4",color:"#6b536f",fontWeight:700,display:"flex",gap:7,alignItems:"center"}}><PhoneOff size={17}/> Decline</button><button disabled={busy} onClick={()=>void respond("accept")} style={{border:0,borderRadius:14,padding:"12px 18px",background:"#d94f8b",color:"#fff",fontWeight:700,display:"flex",gap:7,alignItems:"center"}}><Phone size={17}/> Accept</button></div><small style={{display:"block",marginTop:14,color:"#9a8b9e"}}>This invitation expires in 45 seconds.</small></section></div>;
}
