import { FormEvent, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Heart, ShieldCheck } from "lucide-react";
import { postRegister } from "../endpoints/auth/register_with_password_POST.schema";
import { postLogin } from "../endpoints/auth/login_with_password_POST.schema";
import { PasswordResetForm } from "../components/PasswordResetForm";
import { useAuth } from "../helpers/useAuth";
import styles from "./auth.module.css";

export default function AuthPage() {
  const navigate = useNavigate();
  const { onLogin } = useAuth();
  const [mode, setMode] = useState<"signup" | "login">("signup");
  const [resetting, setResetting] = useState(false);
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [ageConfirmed, setAgeConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault(); setBusy(true); setError(""); setNotice("");
    try {
      if (mode === "signup") {
        if (!ageConfirmed) throw new Error("You must confirm that you are 18 or older.");
        const result = await postRegister({ email: email.trim(), password, displayName: displayName.trim(), ageConfirmed: true });
        onLogin(result.user); navigate("/");
      } else {
        const result = await postLogin({ email: email.trim(), password });
        onLogin(result.user); navigate("/");
      }
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to continue."); }
    finally { setBusy(false); }
  }

  return <main className={styles.page}><div className={styles.panel}>
    <Link to="/" className={styles.back}><ArrowLeft size={17}/> Back to mingleph</Link>
    <div className={styles.brand}><Heart size={20} fill="currentColor"/> mingleph</div>
    {resetting ? <><h1>Reset your password.</h1><PasswordResetForm defaultEmail={email} onCancel={()=>setResetting(false)} onDone={()=>{setResetting(false);setNotice("Password updated. Sign in with your new password.");}} /></> : <>
      <h1>{mode === "signup" ? "Your next hello starts here." : "Welcome back."}</h1>
      <p>{mode === "signup" ? "Make room for new connections and real conversations." : "Sign in to continue your conversations."}</p>
      <div className={styles.switcher}><button type="button" className={mode === "signup" ? styles.selected : ""} onClick={()=>{setMode("signup");setError("");}}>Create account</button><button type="button" className={mode === "login" ? styles.selected : ""} onClick={()=>{setMode("login");setError("");}}>Sign in</button></div>
      <form onSubmit={submit} className={styles.form}>
        {mode === "signup" && <label>Display name<input value={displayName} onChange={e=>setDisplayName(e.target.value)} required minLength={2} maxLength={32}/></label>}
        <label>Email address<input type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} required/></label>
        <label>Password<input type="password" autoComplete={mode === "signup" ? "new-password" : "current-password"} value={password} onChange={e=>setPassword(e.target.value)} required minLength={mode === "signup" ? 8 : 1}/></label>
        {mode === "signup" && <label className={styles.check}><input type="checkbox" checked={ageConfirmed} onChange={e=>setAgeConfirmed(e.target.checked)}/><span>I confirm I am 18 years old or older and agree to the community rules.</span></label>}
        {error && <p className={styles.error}>{error}</p>}{notice && <p className={styles.notice}>{notice}</p>}
        <button disabled={busy}>{busy ? "Please wait…" : mode === "signup" ? "Create my account" : "Sign in"}</button>
      </form>
      {mode === "login" && <button type="button" className={styles.resetLink} onClick={()=>setResetting(true)}>Forgot password?</button>}
    </>}
    <div className={styles.safe}><ShieldCheck size={16}/><span>18+ community. Age attestation is not identity or age verification.</span></div>
    <p className={styles.note}>By continuing, you agree to use MinglePH respectfully and follow our safety guidelines.</p>
  </div></main>;
}
