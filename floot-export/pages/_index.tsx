import { Link, useNavigate } from "react-router-dom";
import { Heart, Compass, Radio, MessageCircle, UserRound, Wallet, Camera, ShieldCheck, LogOut, Sparkles, ChevronRight, Bell } from "lucide-react";
import { useAuth } from "../helpers/useAuth";
import styles from "./_index.module.css";

const destinations = [
  { to: "/discover", title: "Discover people", detail: "Meet people and find a connection.", icon: Compass },
  { to: "/messages", title: "Messages & matches", detail: "Continue a conversation or say hello.", icon: MessageCircle },
  { to: "/rooms", title: "Live voice rooms", detail: "Join a room or host a conversation.", icon: Radio },
  { to: "/moments", title: "Moments", detail: "Share a photo or a short video.", icon: Camera },
  { to: "/wallet", title: "Wallet & gifts", detail: "View your balance and gift activity.", icon: Wallet },
  { to: "/profile", title: "Your profile & safety", detail: "Edit your profile, verification and settings.", icon: UserRound },
];

export default function HomePage() {
  const { authState, logout } = useAuth();
  const navigate = useNavigate();
  const user = authState.type === "authenticated" ? authState.user : null;

  async function signOut() {
    await logout();
    navigate("/auth");
  }

  return <main className={styles.app}>
    <div className={styles.homeShell}>
      <header className={styles.homeHeader}>
        <Link to="/" className={styles.homeBrand}><span>m</span> mingleph</Link>
        {user ? <button className={styles.homeAvatar} onClick={() => navigate("/profile")} aria-label="Open profile">
          {user.avatarUrl ? <img src={user.avatarUrl} alt="" /> : <UserRound size={19} />}
        </button> : <Link className={styles.homeSignIn} to="/auth">Sign in</Link>}
      </header>

      {!user ? <section className={styles.welcome}>
        <span className={styles.homeEyebrow}><Heart size={14} fill="currentColor" /> A PLACE TO CONNECT</span>
        <h1>Make room for <em>real connection.</em></h1>
        <p>Meet new people, find your community and share meaningful conversations with MinglePH.</p>
        <Link className={styles.homePrimary} to="/auth">Create your account <ChevronRight size={17} /></Link>
        <Link className={styles.homeSecondary} to="/auth">Already have an account? Sign in</Link>
        <div className={styles.homeTrust}><ShieldCheck size={16} /> Adults 18+ · Respectful connections · Safety-first features</div>
      </section> : <section className={styles.memberHome}>
        <span className={styles.homeEyebrow}><Sparkles size={14} /> YOUR MINGLEPH SPACE</span>
        <h1>Welcome back,<br/><em>{user.displayName || "friend"}.</em></h1>
        <p className={styles.homeIntro}>Your space for new connections and conversations.</p>
        <div className={styles.homeNotice}><ShieldCheck size={17}/><span>Some community features require independent 18+ age assurance. Check your profile to see your verification status.</span></div>
        <div className={styles.homeSectionHead}><h2>Your space</h2><span>Choose where to go</span></div>
        <div className={styles.homeGrid}>{destinations.map(item => {
          const Icon = item.icon;
          return <Link to={item.to} className={styles.homeTile} key={item.to}>
            <span className={styles.homeTileIcon}><Icon size={20}/></span>
            <span className={styles.homeTileText}><b>{item.title}</b><small>{item.detail}</small></span>
            <ChevronRight size={17} className={styles.homeChevron}/>
          </Link>;
        })}</div>
        <button className={styles.homeLogout} onClick={() => void signOut()}><LogOut size={15}/> Sign out</button>
      </section>}

      <footer className={styles.homeFooter}>MinglePH · Built for meaningful connections · 18+</footer>
    </div>
  </main>;
}
