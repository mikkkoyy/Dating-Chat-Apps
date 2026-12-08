import { FormEvent, useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Send, ShieldCheck, Flag, Ban, Gift, Phone } from "lucide-react";
import superjson from "superjson";
import { getMemberMessages, type MessageItem } from "../endpoints/member/messages_GET.schema";
import { postMemberMessage } from "../endpoints/member/messages_POST.schema";
import { postMemberSafety } from "../endpoints/member/safety_POST.schema";
import { sendVirtualGift } from "../endpoints/wallet/gift_POST.schema";
import { useRealtimeChannel, useRealtimeConnectionStatus } from "../components/FlootRealtimeProvider";
import { channels } from "../helpers/realtimeChannels";
import styles from "./conversation.module.css";

type GiftItem={id:string;name:string;emoji:string;coinPrice:string};
export default function ConversationPage() {
  const { conversationId = "" } = useParams();
  const navigate = useNavigate();
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [currentUserId, setCurrentUserId] = useState<number | null>(null);
  const [peerId, setPeerId] = useState<number | null>(null);
  const [peerName, setPeerName] = useState("Your match");
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [giftOpen,setGiftOpen]=useState(false);
  const [gifts,setGifts]=useState<GiftItem[]>([]);
  const [giftNotice,setGiftNotice]=useState("");
  const endRef = useRef<HTMLDivElement>(null);
  const status = useRealtimeConnectionStatus();
  useRealtimeChannel(conversationId && /^\d+$/.test(conversationId) ? channels.conversation(conversationId) : null, event => {
    if (event?.type !== "message" || !event.message?.id) return;
    setMessages(previous => previous.some(m => m.id === event.message.id) ? previous : [...previous, event.message]);
  });
  useEffect(() => {
    let active = true;
    getMemberMessages(conversationId).then(data => {
      if (!active) return;
      setCurrentUserId(data.currentUserId);setMessages(data.messages);setPeerId(data.peerId);setPeerName(data.peerName);
    }).catch(e => { if (active) { setError(e instanceof Error ? e.message : "Unable to load this conversation."); if ((e instanceof Error ? e.message : "").includes("sign in")) navigate("/auth"); } })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [conversationId, navigate]);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [messages]);
  async function send(event: FormEvent) {
    event.preventDefault(); const body = text.trim();if (!body || busy) return;
    setBusy(true); setError("");
    try { const result = await postMemberMessage({ conversationId, body }); setMessages(previous => previous.some(m => m.id === result.message.id) ? previous : [...previous, result.message]); setText(""); }
    catch (e) { setError(e instanceof Error ? e.message : "Message could not be sent."); }
    finally { setBusy(false); }
  }
  async function openGifts(){
    setGiftOpen(v=>!v);setGiftNotice("");if(gifts.length)return;
    try{const response=await fetch("/_api/wallet",{credentials:"include",cache:"no-store"});const data=superjson.parse<{gifts:GiftItem[];message?:string}>(await response.text());if(!response.ok)throw new Error(data.message||"Unable to load gifts.");setGifts(data.gifts);}
    catch(e){setError(e instanceof Error?e.message:"Unable to load gifts.");}
  }
  async function giveGift(gift:GiftItem){
    if(!peerId||busy)return;setBusy(true);setError("");setGiftNotice("");
    try{const result=await sendVirtualGift({recipientId:peerId,conversationId,giftId:gift.id,idempotencyKey:crypto.randomUUID()});setGiftNotice(result.replayed?"Gift already processed.":`You sent ${gift.emoji} ${gift.name} to ${peerName} for ${gift.coinPrice} coins.`);}
    catch(e){setError(e instanceof Error?e.message:"Unable to send gift.");}
    finally{setBusy(false);}
  }
  async function safety(action: "block" | "report") {
    if (!peerId || busy) return;
    const confirmed = window.confirm(action === "block" ? "Block this member? You will no longer be able to message each other." : "Report this member for review?");
    if (!confirmed) return;setBusy(true);
    try { await postMemberSafety({ targetId: peerId, action, category: action === "report" ? "other" : undefined, details: "" }); if (action === "block") navigate("/messages"); else setError("Report submitted. Thank you for helping keep mingleph safe."); }
    catch (e) { setError(e instanceof Error ? e.message : "Unable to complete this action."); }
    finally { setBusy(false); }
  }
  return <main className={styles.page}>
    <header className={styles.header}><Link to="/messages" aria-label="Back to connections"><ArrowLeft size={19}/></Link><div className={styles.peer}><span>{peerName.slice(0,1).toUpperCase()}</span><div><b>{peerName}</b><small>{status === "connected" ? "Live connection" : "Private chat"}</small></div></div>{peerId!==null&&<Link to={`/call/${conversationId}`} aria-label="Start a voice call"><Phone size={17}/></Link>}<button aria-label="Send a gift" disabled={!peerId||busy||loading} onClick={()=>void openGifts()}><Gift size={17}/></button><button aria-label="Block member" disabled={!peerId || busy} onClick={()=>void safety("block")}><Ban size={17}/></button><button aria-label="Report member" disabled={!peerId || busy} onClick={()=>void safety("report")}><Flag size={17}/></button></header>
    <section className={styles.thread}><div className={styles.encryption}><ShieldCheck size={14}/> Private messages are visible only to members of this match.</div>
      {loading && <p className={styles.empty}>Loading messages…</p>}
      {!loading && messages.length===0 && <div className={styles.empty}><span>♡</span><b>Start with a hello.</b><small>Keep it kind, genuine and respectful.</small></div>}
      {messages.map(m=><div key={m.id} className={`${styles.message} ${m.senderId === currentUserId ? styles.mine : styles.theirs}`}><p>{m.body}</p><time>{new Date(m.createdAt).toLocaleTimeString([], {hour:"2-digit",minute:"2-digit"})}</time></div>)}
      {error && <p className={styles.error}>{error}</p>}{giftNotice&&<p className={styles.giftNotice}>{giftNotice}</p>}<div ref={endRef}/>
    </section>
    {giftOpen&&<section className={styles.giftTray}><div><b>Send a gift</b><button type="button" onClick={()=>setGiftOpen(false)}>Close</button></div>{gifts.map(g=><button key={g.id} type="button" disabled={busy} onClick={()=>void giveGift(g)}><span>{g.emoji}</span><b>{g.name}</b><small>{Number(g.coinPrice).toLocaleString()} coins</small></button>)}{!gifts.length&&<small>Loading gifts…</small>}</section>}
    <form className={styles.composer} onSubmit={send}><input value={text} onChange={e=>setText(e.target.value)} placeholder="Write a message…" maxLength={4000} disabled={busy || loading}/><button disabled={!text.trim() || busy || loading} aria-label="Send message"><Send size={18}/></button></form>
  </main>;
}
