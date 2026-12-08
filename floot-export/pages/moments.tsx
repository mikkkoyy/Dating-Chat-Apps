import { FormEvent, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Camera, Clock3, Send, Sparkles, ShieldCheck } from "lucide-react";
import superjson from "superjson";
import { useAuth } from "../helpers/useAuth";
import { createMomentUpload } from "../endpoints/moments/upload_POST.schema";
import { finalizeMoment } from "../endpoints/moments/finalize_POST.schema";
import styles from "./moments.module.css";

type Moment = { id: string; userId: number; displayName: string; avatarUrl: string | null; mediaUrl: string; caption: string; createdAt: string; expiresAt: string };
const MAX_BYTES = 20 * 1024 * 1024;
const ALLOWED = ["image/jpeg", "image/png", "image/webp", "image/gif", "video/mp4", "video/webm"];

export default function MomentsPage() {
  const navigate = useNavigate();
  const { authState } = useAuth();
  const [file, setFile] = useState<File | null>(null);
  const [caption, setCaption] = useState("");
  const [items, setItems] = useState<Moment[]>([]);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [eligible, setEligible] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function load() {
    const response = await fetch("/_api/moments", { credentials: "include", cache: "no-store" });
    const data = superjson.parse<{ eligible?: boolean; moments?: Moment[]; message?: string }>(await response.text());
    if (!response.ok && response.status !== 403) throw new Error(data.message || "Unable to load moments.");
    setEligible(Boolean(data.eligible));
    setItems(data.moments || []);
    if (response.status === 403) setNotice(data.message || "Adult verification is required to view moments.");
  }

  useEffect(() => {
    if (authState.type === "unauthenticated") { navigate("/auth"); return; }
    if (authState.type !== "authenticated") return;
    let active = true;
    void load().catch(e => { if (active) setError(e instanceof Error ? e.message : "Unable to load moments."); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [authState, navigate]);

  async function publish(event: FormEvent) {
    event.preventDefault();
    if (!file || !eligible || busy) return;
    setBusy(true); setError(""); setNotice("");
    try {
      const prepared = await createMomentUpload({ contentType: file.type as "image/jpeg" | "image/png" | "image/webp" | "image/gif" | "video/mp4" | "video/webm", sizeBytes: file.size, caption: caption.trim() });
      const put = await fetch(prepared.presignedUrl, { method: "PUT", headers: prepared.headers, body: file });
      if (!put.ok) throw new Error("Media upload failed. Please try again.");
      await finalizeMoment(prepared.momentId);
      setFile(null); setCaption(""); setNotice("Your moment is live for 24 hours."); await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to publish your moment.");
    } finally { setBusy(false); }
  }

  return <main className={styles.page}>
    <header><Link to="/"><ArrowLeft size={19}/></Link><b>Moments</b><span><Clock3 size={14}/> 24 hours</span></header>
    <section className={styles.body}>
      <div className={styles.intro}><Sparkles size={18}/><div><h1>Little moments, big connections.</h1><p>Share a photo or short video. Moments disappear after 24 hours.</p></div></div>
      {!eligible && !loading && <div className={styles.locked}><ShieldCheck size={20}/><b>Adult verification required</b><p>{notice || "Moments will unlock after an independent age-assurance provider verifies your age. Your signup confirmation alone is not verification."}</p><Link to="/profile">View verification status</Link></div>}
      {eligible && <form className={styles.composer} onSubmit={publish}>
        <label className={styles.upload}>{file ? <span>{file.name}</span> : <><Camera size={21}/><b>Add a photo or video</b><small>JPG, PNG, WebP, GIF, MP4 or WebM · Up to 20 MB</small></>}<input type="file" accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm" onChange={e => { const next = e.target.files?.[0] || null; setFile(next); setError(next && (!ALLOWED.includes(next.type) || next.size > MAX_BYTES) ? "Choose a supported image/video up to 20 MB." : ""); }}/></label>
        <textarea value={caption} onChange={e => setCaption(e.target.value)} maxLength={240} placeholder="Write a little something…"/>
        <button disabled={!file || !ALLOWED.includes(file.type) || file.size > MAX_BYTES || busy}><Send size={16}/>{busy ? "Sharing…" : "Share moment"}</button>
      </form>}
      {error && <p className={styles.error}>{error}</p>}{notice && eligible && <p className={styles.notice}>{notice}</p>}
      <h2>Recent moments</h2>
      {loading && <p className={styles.empty}>Loading moments…</p>}
      {!loading && eligible && items.length === 0 && <p className={styles.empty}>No moments yet. Be the first to share something.</p>}
      <div className={styles.grid}>{items.map(item => <article className={styles.card} key={item.id}>
        <div className={styles.cardHead}><span>{item.avatarUrl ? <img src={item.avatarUrl} alt=""/> : item.displayName.slice(0, 1).toUpperCase()}</span><b>{item.displayName}</b><small>{new Date(item.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</small></div>
        {/\.(mp4|webm)(\?|$)/i.test(item.mediaUrl) ? <video src={item.mediaUrl} controls playsInline/> : <img className={styles.media} src={item.mediaUrl} alt="Moment"/>}
        {item.caption && <p>{item.caption}</p>}
      </article>)}</div>
    </section>
  </main>;
}
