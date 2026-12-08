import superjson from "superjson";
export type ConversationItem = { id: string; peerId: number; peerName: string; avatarUrl: string | null; lastMessage: string | null; lastMessageAt: Date; unreadCount: number };
export type OutputType = { conversations: ConversationItem[] };
export const getMemberConversations = async (): Promise<OutputType> => {
  const response = await fetch("/_api/member/conversations", { credentials: "include" });
  const text = await response.text();
  const data = superjson.parse<{ message?: string } & OutputType>(text);
  if (!response.ok) throw new Error(data.message || "Unable to load conversations.");
  return data;
};