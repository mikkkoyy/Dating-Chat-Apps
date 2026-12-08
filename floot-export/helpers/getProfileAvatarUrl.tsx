import { getUrl } from "@floot/storage";

export async function getProfileAvatarUrl(value: string | null | undefined): Promise<string | null> {
  if (!value) return null;
  if (!value.startsWith("profiles/")) return value;
  const result = await getUrl({ visibility: "private", filename: value, expiresInSeconds: 900 });
  return result.ok ? result.url : null;
}