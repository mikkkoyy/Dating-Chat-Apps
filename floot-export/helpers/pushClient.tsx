import { VAPID_PUBLIC_KEY } from "./_publicConfigs";
import { postPushSubscription } from "../endpoints/push/subscription_POST.schema";

export const SHOW_NOTIFICATIONS_WHILE_APP_OPEN = false;

function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(base64);
