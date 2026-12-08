export type MingleSession = { access_token: string; refresh_token: string; expires_at?: number; user: { id: string; email?: string; user_metadata?: Record<string, unknown> } };
type PublicConfig = { configured: boolean; supabaseUrl?: string; supabaseAnonKey?: string };
const SESSION_KEY = "mingleph.session.v1";
let configPromise: Promise<PublicConfig> | null = null;
let refreshPromise: Promise<MingleSession | null> | null = null;

async function getConfig(): Promise<PublicConfig> {
  if (!configPromise) configPromise = fetch("/_api/public-config").then(async r => { if (!r.ok) throw new Error("Unable to load MinglePH configuration."); return r.json() as Promise<PublicConfig>; }).catch(e => { configPromise = null; throw e; });
  return configPromise;
}
export async function getSupabasePublicConfig(): Promise<PublicConfig> { return getConfig(); }
export function getStoredSession(): MingleSession | null {
  if (typeof window === "undefined") return null;
  try { const v = localStorage.getItem(SESSION_KEY); return v ? JSON.parse(v) as MingleSession : null; } catch { return null; }
}
function storeSession(session: MingleSession | null) {
  if (typeof window === "undefined") return;
  if (session) {
    const raw = session as MingleSession & { expires_in?: number };
    const normalized = { ...session, expires_at: session.expires_at || Math.floor(Date.now()/1000) + (raw.expires_in || 3600) };
    localStorage.setItem(SESSION_KEY, JSON.stringify(normalized));
  } else localStorage.removeItem(SESSION_KEY);
}
async function authRequest(path: string, body?: Record<string, unknown>, token?: string) {
  const c = await getConfig();
  if (!c.configured || !c.supabaseUrl || !c.supabaseAnonKey) throw new Error("Supabase is not connected yet. Finish the secure Supabase connection in project setup.");
  const r = await fetch(`${c.supabaseUrl.replace(/\/$/, "")}/auth/v1/${path}`, { method: body ? "POST" : "GET", headers: { apikey: c.supabaseAnonKey, "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.msg || data.message || data.error_description || data.error || "Authentication failed.");
  return data;
}
export async function signUp(input: { email: string; password: string; displayName: string }) {
  const data = await authRequest("signup", { email: input.email, password: input.password, data: { display_name: input.displayName.trim(), age_confirmed: true } });
  if (data.access_token && data.refresh_token && data.user) storeSession(data as MingleSession);
  return { session: getStoredSession(), needsEmailConfirmation: !data.access_token };
}
export async function signIn(email: string, password: string) { const data = await authRequest("token?grant_type=password", { email, password }); storeSession(data as MingleSession); return data as MingleSession; }
export async function signOut() { const s = getStoredSession(); if (s?.access_token) { try { await authRequest("logout", {}, s.access_token); } catch { /* always clear local session */ } } storeSession(null); }
export async function getValidSession(): Promise<MingleSession | null> {
  const current = getStoredSession();
  if (!current) return null;
  if (!current.expires_at || current.expires_at > Math.floor(Date.now()/1000) + 60) return current;
  if (!current.refresh_token) { storeSession(null); return null; }
  if (!refreshPromise) refreshPromise = authRequest("token?grant_type=refresh_token", { refresh_token: current.refresh_token }).then(data => { storeSession(data as MingleSession); return getStoredSession(); }).catch(() => { storeSession(null); return null; }).finally(() => { refreshPromise = null; });
  return refreshPromise;
}
export async function getCurrentUser() { const s = await getValidSession(); if (!s?.access_token) return null; try { return await authRequest("user", undefined, s.access_token); } catch { storeSession(null); return null; } }
export async function supabaseRest(path: string, init: RequestInit = {}) {
  const c = await getConfig(); const s = await getValidSession();
  if (!c.configured || !c.supabaseUrl || !c.supabaseAnonKey) throw new Error("Supabase is not connected yet.");
  const r = await fetch(`${c.supabaseUrl.replace(/\/$/, "")}/rest/v1/${path}`, { ...init, headers: { apikey: c.supabaseAnonKey, ...(s?.access_token ? { Authorization: `Bearer ${s.access_token}` } : {}), "Content-Type": "application/json", ...(init.headers || {}) } });
  const t = await r.text(); if (!r.ok) throw new Error(t || `Supabase request failed (${r.status}).`); return t ? JSON.parse(t) : null;
}

export async function uploadProfileImage(file: File, userId: string) {
  const c = await getConfig(); const s = await getValidSession();
  if (!c.configured || !c.supabaseUrl || !c.supabaseAnonKey || !s?.access_token) throw new Error("Sign in and connect Supabase before uploading a profile photo.");
  if (!file.type.startsWith("image/") || file.size > 8 * 1024 * 1024) throw new Error("Choose an image smaller than 8 MB.");
  const extension = file.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
  const path = `${userId}/avatar-${Date.now()}.${extension}`;
  const response = await fetch(`${c.supabaseUrl.replace(/\/$/, "")}/storage/v1/object/profile-public/${path}`, {
    method: "POST",
    headers: { apikey: c.supabaseAnonKey, Authorization: `Bearer ${s.access_token}`, "Content-Type": file.type, "x-upsert": "true" },
    body: file,
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.message || result.error || "Photo upload failed.");
  return `${c.supabaseUrl.replace(/\/$/, "")}/storage/v1/object/public/profile-public/${path}`;
}

export async function uploadMomentMedia(file: File, userId: string) {
  const c = await getConfig(); const s = await getValidSession();
  if (!c.configured || !c.supabaseUrl || !c.supabaseAnonKey || !s?.access_token) throw new Error("Sign in and connect Supabase before sharing a moment.");
  if (!(file.type.startsWith("image/") || file.type.startsWith("video/")) || file.size > 20 * 1024 * 1024) throw new Error("Choose a photo or video smaller than 20 MB.");
  const extension = file.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || (file.type.startsWith("video/") ? "mp4" : "jpg");
  const path = `${userId}/moment-${Date.now()}.${extension}`;
  const response = await fetch(`${c.supabaseUrl.replace(/\/$/, "")}/storage/v1/object/moments-public/${path}`, { method: "POST", headers: { apikey: c.supabaseAnonKey, Authorization: `Bearer ${s.access_token}`, "Content-Type": file.type, "x-upsert": "false" }, body: file });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.message || result.error || "Moment upload failed.");
  return `${c.supabaseUrl.replace(/\/$/, "")}/storage/v1/object/public/moments-public/${path}`;
}