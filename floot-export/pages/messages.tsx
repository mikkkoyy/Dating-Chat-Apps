import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Search, MessageCircle, Heart } from "lucide-react";
import { getMemberConversations, type ConversationItem } from "../endpoints/member/conversations_GET.schema";
import { getMemberMatches, type MatchItem } from "../endpoints/member/matches_GET.schema";
import { getCallHistory, type CallHistoryItem } from "../endpoints/calls/history_GET.schema";
import { Phone, PhoneIncoming, PhoneOutgoing, PhoneMissed } from "lucide-react";
import styles from "./inbox.module.css";

