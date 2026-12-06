import {useEffect,useState} from "react";
import {Link,useNavigate} from "react-router-dom";
import {ArrowLeft,Headphones,Mic2,Plus,RefreshCw,Users,Radio,ShieldCheck} from "lucide-react";
import {useAuth} from "../helpers/useAuth";
import {getVoiceRooms,type VoiceRoomItem} from "../endpoints/rooms_GET.schema";
import {Button} from "../components/Button";
import styles from "./rooms.module.css";
export default function RoomsPage(){
 const navigate=useNavigate();const {authState}=useAuth();const [rooms,setRooms]=useState<VoiceRoomItem[]>([]);const [loading,setLoading]=useState(true);const [error,setError]=useState("");
