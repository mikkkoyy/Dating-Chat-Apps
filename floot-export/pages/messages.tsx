import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Search, MessageCircle, Heart } from "lucide-react";
import { getMemberConversations, type ConversationItem } from "../endpoints/member/conversations_GET.schema";
import { getMemberMatches, type MatchItem } from "../endpoints/member/matches_GET.schema";
import { getCallHistory, type CallHistoryItem } from "../endpoints/calls/history_GET.schema";
import { Phone, PhoneIncoming, PhoneOutgoing, PhoneMissed } from "lucide-react";
import styles from "./inbox.module.css";

export default function InboxPage() {
  const navigate = useNavigate();
  const [items, setItems] = useState<ConversationItem[]>([]);
  const [matches, setMatches] = useState<MatchItem[]>([]);
  const [calls, setCalls] = useState<CallHistoryItem[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    Promise.all([getMemberConversations(), getMemberMatches(), getCallHistory()]).then(([inbox, matchData, callData]) => {
      if (active) { setItems(inbox.conversations); setMatches(matchData.matches); setCalls(callData.calls); }
    }).catch(e => { if (active) { setError(e instanceof Error ? e.message : "Unable to load your connections."); if ((e instanceof Error ? e.message : "").toLowerCase().includes("sign in")) navigate("/auth"); } })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [navigate]);
  const filtered = useMemo(() => items.filter(item => item.peerName.toLowerCase().includes(query.toLowerCase())), [items, query]);
  return <main className={styles.page}>
    <header><Link to="/"><ArrowLeft size={19}/></Link><h1>Connections</h1><span/></header>
    <section className={styles.matches}><div className={styles.sectionTitle}><Heart size={16}/> <b>New matches</b></div>
      {matches.length ? <div className={styles.matchStrip}>{matches.map(match => <button key={match.conversationId} onClick={() => navigate(`/messages/${match.conversationId}`)}><span className={styles.avatar}>{match.avatarUrl ? <img src={match.avatarUrl} alt=""/> : match.displayName.slice(0,1).toUpperCase()}</span><small>{match.displayName}</small></button>)}</div> : <p className={styles.hint}>When someone likes you back, your match will appear here.</p>}
    </section>
    {calls.length > 0 && <section className={styles.list}><div className={styles.sectionTitle}><Phone size={16}/> <b>Recent calls</b></div>
      {calls.map(call => <button className={styles.row} key={call.id} onClick={() => navigate(`/call/${call.conversationId}`)}><span className={styles.avatar}>{call.peerAvatar ? <img src={call.peerAvatar} alt=""/> : call.peerName.slice(0,1).toUpperCase()}</span><span className={styles.details}><b>{call.peerName}</b><small>{call.direction === "incoming" ? <PhoneIncoming size={13}/> : <PhoneOutgoing size={13}/>} {call.status === "missed" ? "Missed call" : call.status === "declined" ? "Declined" : call.status === "cancelled" ? "Cancelled" : "Call ended"}</small></span><time>{new Date(call.createdAt).toLocaleDateString([], {month:"short",day:"numeric"})}</time>{call.status === "missed" && call.direction === "incoming" && <i className={styles.unread}><PhoneMissed size={13}/></i>}</button>)}
    </section>}
    <div className={styles.search}><Search size={17}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search conversations"/></div>
    <section className={styles.list}><div className={styles.sectionTitle}><MessageCircle size={16}/> <b>Messages</b></div>
      {loading && <p className={styles.empty}>Loading your connections…</p>}{error && <p className={styles.error}>{error}</p>}
      {!loading && !error && filtered.length===0 && <div className={styles.emptyState}><MessageCircle size={28}/><b>No conversations yet</b><small>Start by discovering people and making a mutual match.</small><Link to="/discover">Discover people</Link></div>}
      {filtered.map(item=><button className={styles.row} key={item.id} onClick={()=>navigate(`/messages/${item.id}`)}><span className={styles.avatar}>{item.avatarUrl ? <img src={item.avatarUrl} alt=""/> : item.peerName.slice(0,1).toUpperCase()}</span><span className={styles.details}><b>{item.peerName}</b><small>{item.lastMessage || "You matched — say hello!"}</small></span><time>{new Date(item.lastMessageAt).toLocaleDateString([], {month:"short",day:"numeric"})}</time>{item.unreadCount>0&&<i className={styles.unread}>{item.unreadCount}</i>}</button>)}
    </section>
  </main>;
}