import superjson from "superjson";
export type MatchItem = { conversationId: string; peerId: number; displayName: string; avatarUrl: string | null; matchedAt: Date };
export type OutputType = { matches: MatchItem[] };
export const getMemberMatches = async (): Promise<OutputType> => {
  const response = await fetch("/_api/member/matches", { credentials: "include" });
  const data = superjson.parse<{ message?: string } & OutputType>(await response.text());
  if (!response.ok) throw new Error(data.message || "Unable to load matches.");
  return data;
};
