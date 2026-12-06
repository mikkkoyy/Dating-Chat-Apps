import { getValidSession, getSupabasePublicConfig } from "./supabaseRest";

type MessageRow = { id: string; conversation_id: string; sender_id: string; body: string; media_url: string | null; message_type: string; created_at: string };

export async function subscribeToMessages(conversationId: string, onMessage: (message: MessageRow) => void, onStatus?: (status: string) => void) {
  const config = await getSupabasePublicConfig();
  const session = await getValidSession();
  if (!config.configured || !config.supabaseUrl || !config.supabaseAnonKey || !session?.access_token) throw new Error("Sign in and connect Supabase to open realtime chat.");
  let stopped = false;
