export async function handle() {
  const env = process.env as unknown as Record<string, string | undefined>;
  const supabaseUrl = env.SUPABASE_URL;
  const supabaseAnonKey = env.SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseAnonKey) {
    return Response.json({ configured: false });
  }
  return Response.json({ configured: true, supabaseUrl, supabaseAnonKey });
}
