import {useEffect,useRef,useState} from "react";
import {useNavigate,useParams,useSearchParams} from "react-router-dom";
import {Room,RoomEvent,Track,Participant} from "livekit-client";
import {ArrowLeft,Mic,MicOff,Video,VideoOff,PhoneOff} from "lucide-react";
import {useAuth} from "../helpers/useAuth";
import {postLivekitToken} from "../endpoints/livekit/token_POST.schema";
import {postStartCall} from "../endpoints/calls/start_POST.schema";
import {postRespondCall} from "../endpoints/calls/respond_POST.schema";
import {useRealtimeChannel} from "../components/FlootRealtimeProvider";
import {channels} from "../helpers/realtimeChannels";
import {Button} from "../components/Button";
import styles from "./call.module.css";
export default function CallPage(){
 const {conversationId=""}=useParams();const navigate=useNavigate();const [params]=useSearchParams();const {authState}=useAuth();
 const userId=authState.type==="authenticated"?String(authState.user.id):null;const incomingId=params.get("invite");
 const localVideo=useRef<HTMLVideoElement>(null);const remoteVideo=useRef<HTMLVideoElement>(null);
 const [room,setRoom]=useState<Room|null>(null);const [remote,setRemote]=useState<Participant|null>(null);const [micOn,setMicOn]=useState(false);const [cameraOn,setCameraOn]=useState(false);const [busy,setBusy]=useState(true);const [error,setError]=useState("");const [inviteId,setInviteId]=useState<string|null>(incomingId);const [callStatus,setCallStatus]=useState(incomingId?"accepted":"starting");
 useRealtimeChannel(userId?channels.user(userId):null,(event:any)=>{
  if(event?.type!=="call_status"||String(event.conversationId)!==conversationId)return;
  if(["accepted","declined","cancelled"].includes(event.status))setCallStatus(event.status);
 });
 useEffect(()=>{
  if(authState.type==="unauthenticated"){navigate("/auth");return;}if(authState.type!=="authenticated"||incomingId)return;
  let cancelled=false;
  postStartCall({conversationId}).then(result=>{if(cancelled)return;setInviteId(result.invitationId);setCallStatus("ringing");setBusy(false);}).catch(e=>{if(!cancelled){setError(e instanceof Error?e.message:"Unable to place call.");setBusy(false);}});
  return()=>{cancelled=true;};
 },[conversationId,authState.type,navigate,incomingId]);
 useEffect(()=>{
  if(callStatus==="declined"||callStatus==="cancelled"){setError(callStatus==="declined"?"The other member declined the call.":"The call was cancelled.");setBusy(false);}
 },[callStatus]);
 useEffect(()=>{
  if(callStatus!=="accepted"||authState.type!=="authenticated")return;
  let cancelled=false;let active:Room|null=null;
  async function connect(){
   setBusy(true);setError("");
   try{
    const grant=await postLivekitToken({roomName:"call:"+conversationId});if(cancelled)return;
    active=new Room({adaptiveStream:true,dynacast:true});
    active.on(RoomEvent.ParticipantConnected,p=>{if(!cancelled)setRemote(p);});
    active.on(RoomEvent.ParticipantDisconnected,()=>{if(!cancelled)setRemote(null);});
    active.on(RoomEvent.TrackSubscribed,(track,_publication,participant)=>{if(track.kind===Track.Kind.Video&&remoteVideo.current){track.attach(remoteVideo.current);if(!cancelled)setRemote(participant);}});
    await active.connect(grant.url,grant.token);if(cancelled){await active.disconnect();return;}
    await active.localParticipant.setMicrophoneEnabled(true);await active.localParticipant.setCameraEnabled(false);
    setRoom(active);setMicOn(true);setCameraOn(false);setRemote(Array.from(active.remoteParticipants.values())[0]||null);
   }catch(e){if(!cancelled)setError(e instanceof Error?e.message:"Unable to connect the call.");}
   finally{if(!cancelled)setBusy(false);}
  }
  void connect();return()=>{cancelled=true;if(active)void active.disconnect();};
 },[callStatus,conversationId,authState.type]);
 useEffect(()=>{if(!room)return;const local=room.localParticipant.getTrackPublication(Track.Source.Camera)?.track;if(local&&localVideo.current)local.attach(localVideo.current);const peer=Array.from(room.remoteParticipants.values())[0];const remoteTrack=peer?.getTrackPublication(Track.Source.Camera)?.track;if(remoteTrack&&remoteVideo.current)remoteTrack.attach(remoteVideo.current);return()=>{local?.detach();remoteTrack?.detach();};},[room,remote]);
 async function toggleMic(){if(!room)return;const next=!micOn;try{await room.localParticipant.setMicrophoneEnabled(next);setMicOn(next);}catch(e){setError(e instanceof Error?e.message:"Microphone control failed.");}}
 async function toggleCamera(){if(!room)return;const next=!cameraOn;try{await room.localParticipant.setCameraEnabled(next);setCameraOn(next);}catch(e){setError(e instanceof Error?e.message:"Camera control failed.");}}
 async function leave(){if(room)await room.disconnect();if(inviteId&&callStatus==="ringing")await postRespondCall({invitationId:inviteId,action:"cancel"}).catch(()=>{});navigate(-1);}
 const heading=callStatus==="ringing"?"Calling…":callStatus==="accepted"?"Private voice call":"Call";
 return <main className={styles.page}><header><button onClick={()=>void leave()}><ArrowLeft size={18}/></button><span><b>{heading}</b><small>{busy?"Connecting securely…":error?"Call unavailable":callStatus==="ringing"?"Waiting for them to answer…":"Camera stays off until you turn it on"}</small></span></header><section className={styles.videos}><div className={styles.remote}>{remote?<video ref={remoteVideo} autoPlay playsInline/>:<div className={styles.placeholder}><span>♡</span><b>{callStatus==="ringing"?"Ringing…":busy?"Connecting…":"Waiting for the other person"}</b><small>{callStatus==="ringing"?"They can accept or decline the call.":"Your match must join to connect audio."}</small></div>}</div><div className={styles.local}><video ref={localVideo} autoPlay muted playsInline/>{!cameraOn&&<div className={styles.cameraDisabled}>Camera off</div>}<span>You</span></div></section>{error&&<p className={styles.error}>{error}</p>}<footer><button onClick={()=>void toggleMic()} disabled={!room} className={micOn?"":styles.off}>{micOn?<Mic size={21}/>:<MicOff size={21}/>}<small>{micOn?"Mute":"Unmute"}</small></button><button onClick={()=>void toggleCamera()} disabled={!room} className={cameraOn?"":styles.off}>{cameraOn?<Video size={21}/>:<VideoOff size={21}/>}<small>{cameraOn?"Camera on":"Camera off"}</small></button><Button variant="destructive" onClick={()=>void leave()}><PhoneOff size={17}/> {callStatus==="ringing"?"Cancel call":"End call"}</Button></footer></main>;
}
