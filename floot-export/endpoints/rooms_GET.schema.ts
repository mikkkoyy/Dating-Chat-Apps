import superjson from "superjson";
export type VoiceRoomItem = { id:string; title:string; topic:string; hostId:number; hostName:string; hostAvatarUrl:string|null; maxSpeakers:number; speakerCount:number; listenerCount:number; createdAt:Date };
export async function getVoiceRooms():Promise<{rooms:VoiceRoomItem[]}>{
  const response=await fetch("/_api/rooms",{credentials:"include",cache:"no-store"});
  const data=superjson.parse<{rooms:VoiceRoomItem[];message?:string}>(await response.text());
  if(!response.ok)throw new Error(data.message||"Unable to load voice rooms.");
  return data;
}
