import superjson from "superjson";
export type CallHistoryItem = { id: string; conversationId: string; peerName: string; peerAvatar: string | null; direction: "incoming" | "outgoing"; status: "missed" | "declined" | "cancelled" | "ended"; createdAt: Date };
export type OutputType = { calls: CallHistoryItem[] };
export const getCallHistory = async (): Promise<OutputType> => {
  const response = await fetch("/_api/calls/history", { credentials: "include", cache: "no-store" });
  const data = superjson.parse<OutputType | { error?: string }>(await response.text());
  if (!response.ok) throw new Error((data as { error?: string }).error || "Unable to load call history.");
  return data as OutputType;
};
