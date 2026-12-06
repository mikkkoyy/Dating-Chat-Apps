import superjson from "superjson";
export type MessageItem = { id: string; senderId: number; body: string; createdAt: Date; readAt: Date | null };
export type OutputType = { messages: MessageItem[]; currentUserId: number; peerId: number; peerName: string };
export const getMemberMessages = async (conversationId: string): Promise<OutputType> => {
  const response = await fetch(`/_api/member/messages?conversationId=${encodeURIComponent(conversationId)}`, { credentials: "include" });
  const data = superjson.parse<{ message?: string } & OutputType>(await response.text());
  if (!response.ok) throw new Error(data.message || "Unable to load this conversation.");
  return data;
};
