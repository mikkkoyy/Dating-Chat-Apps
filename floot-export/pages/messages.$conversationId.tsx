import { FormEvent, useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Send, ShieldCheck, Flag, Ban, Gift, Phone } from "lucide-react";
import superjson from "superjson";
import { getMemberMessages, type MessageItem } from "../endpoints/member/messages_GET.schema";
import { postMemberMessage } from "../endpoints/member/messages_POST.schema";
import { postMemberSafety } from "../endpoints/member/safety_POST.schema";
import { sendVirtualGift } from "../endpoints/wallet/gift_POST.schema";
import { useRealtimeChannel, useRealtimeConnectionStatus } from "../components/FlootRealtimeProvider";
