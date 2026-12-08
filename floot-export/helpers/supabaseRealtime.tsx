import { getValidSession, getSupabasePublicConfig } from "./supabaseRest";

type MessageRow = { id: string; conversation_id: string; sender_id: string; body: string; media_url: string | null; message_type: string; created_at: string };

export async function subscribeToMessages(conversationId: string, onMessage: (message: MessageRow) => void, onStatus?: (status: string) => void) {
  const config = await getSupabasePublicConfig();
  const session = await getValidSession();
  if (!config.configured || !config.supabaseUrl || !config.supabaseAnonKey || !session?.access_token) throw new Error("Sign in and connect Supabase to open realtime chat.");
  let stopped = false;
  let socket: WebSocket | null = null;
  let heartbeat: ReturnType<typeof setInterval> | null = null;
  let retry: ReturnType<typeof setTimeout> | null = null;
  let ref = 0;
  let delay = 1000;
  const topic = `realtime:conversation:${conversationId}`;
  const nextRef = () => String(++ref);
  const clearTimers = () => { if (heartbeat) clearInterval(heartbeat); if (retry) clearTimeout(retry); heartbeat = null; retry = null; };

  const connect = () => {
    if (stopped) return;
    const wsBase = config.supabaseUrl!.replace(/^https:/, "wss:").replace(/^http:/, "ws:").replace(/\/$/, "");
    const url = new URL(`${wsBase}/realtime/v1/websocket`);
    url.searchParams.set("apikey", config.supabaseAnonKey!);
    url.searchParams.set("vsn", "2.0.0");
    socket = new WebSocket(url.toString());
    socket.onopen = () => {
      delay = 1000;
      const joinRef = nextRef();
      socket?.send(JSON.stringify([joinRef, joinRef, topic, "phx_join", {
        config: {
          broadcast: { ack: false, self: false },
          presence: { enabled: false },
          postgres_changes: [{ event: "INSERT", schema: "public", table: "messages", filter: `conversation_id=eq.${conversationId}` }],
          private: false,
        },
        access_token: session.access_token,
      }]));
      heartbeat = setInterval(() => {
        if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify([null, nextRef(), "phoenix", "heartbeat", {}]));
      }, 25000);
      onStatus?.("connected");
    };
    socket.onmessage = event => {
      try {
        const packet = JSON.parse(String(event.data));
        if (!Array.isArray(packet) || packet.length < 5) return;
        const eventName = packet[3];
        const payload = packet[4] || {};
        if (eventName === "postgres_changes") {
          const row = payload.data?.record || payload.record;
          if (row?.id && row.conversation_id === conversationId) onMessage(row as MessageRow);
        }
        if (eventName === "phx_reply" && payload.status === "error") onStatus?.("subscription_error");
      } catch { onStatus?.("message_error"); }
    };
    socket.onerror = () => onStatus?.("connection_error");
    socket.onclose = () => {
      clearTimers();
      if (!stopped) {
        onStatus?.("reconnecting");
        retry = setTimeout(connect, delay);
        delay = Math.min(delay * 2, 15000);
      }
    };
  };
  connect();
  return () => { stopped = true; clearTimers(); if (socket && socket.readyState === WebSocket.OPEN) socket.close(1000, "chat closed"); };
}