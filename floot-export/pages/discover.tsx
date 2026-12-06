import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Heart, X, Sparkles, ShieldCheck, SlidersHorizontal } from "lucide-react";
import superjson from "superjson";
import { useAuth } from "../helpers/useAuth";
import { postMemberSwipe } from "../endpoints/member/swipe_POST.schema";
import styles from "./discover.module.css";
type Profile={id:number;display_name:string;birth_date:string|null;bio:string;city:string;avatar_url:string|null;interests:string[];is_verified:boolean};
function ageFrom(date:string|null){if(!date)return null;const d=new Date(date);const n=new Date();let a=n.getFullYear()-d.getFullYear();if(n.getMonth()<d.getMonth()||(n.getMonth()===d.getMonth()&&n.getDate()<d.getDate()))a--;return a;}
