import {useEffect,useState} from "react";
import {Phone,PhoneOff} from "lucide-react";
import {useAuth} from "../helpers/useAuth";
import {useRealtimeChannel,useRealtimeReconnect} from "./FlootRealtimeProvider";
import superjson from "superjson";
import {channels} from "../helpers/realtimeChannels";
import {listenToPush} from "../helpers/pushClient";
import {postRespondCall} from "../endpoints/calls/respond_POST.schema";
type Invite={invitationId:string;conversationId:string;callerName:string;expiresAt:string};
