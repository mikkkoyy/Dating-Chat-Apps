export type MingleSession = { access_token: string; refresh_token: string; expires_at?: number; user: { id: string; email?: string; user_metadata?: Record<string, unknown> } };
type PublicConfig = { configured: boolean; supabaseUrl?: string; supabaseAnonKey?: string };
const SESSION_KEY = "mingleph.session.v1";
let configPromise: Promise<PublicConfig> | null = null;
let refreshPromise: Promise<MingleSession | null> | null = null;

async function getConfig(): Promise<PublicConfig> {
  if (!configPromise) configPromise = fetch("/_api/public-config").then(async r => { if (!r.ok) throw new Error("Unable to load MinglePH configuration."); return r.json() as Promise<PublicConfig>; }).catch(e => { configPromise = null; throw e; });
  return configPromise;
