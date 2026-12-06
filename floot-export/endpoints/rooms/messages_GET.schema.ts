import superjson from "superjson";
export type RoomMessage={id:string;body:string;senderId:number;senderName:string;createdAt:Date};
export async function getRoomMessages(roomId:string){const response=await fetch("/_api/rooms/messages?roomId="+encodeURIComponent(roomId),{credentials:"include",cache:"no-store"});const data=superjson.parse<{messages:RoomMessage[];message?:string}>(await response.text());if(!response.ok)throw new Error(data.message||"Unable to load room chat.");return data.messages;}
