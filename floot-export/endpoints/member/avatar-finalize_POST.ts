import { copy, getInfo, getUrl, remove } from "@floot/storage";
import { db } from "../../helpers/db";
import { getServerUserSession } from "../../helpers/getServerUserSession";
import { schema } from "./avatar-finalize_POST.schema";
import superjson from "superjson";

const json = (data: unknown, status = 200) => new Response(superjson.stringify(data), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });

function matchesImage(bytes: Uint8Array, contentType: string) {
  if (contentType === "image/jpeg") return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (contentType === "image/png") return bytes.length >= 8 && [137,80,78,71,13,10,26,10].every((v, i) => bytes[i] === v);
  return bytes.length >= 12 && String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" && String.fromCharCode(...bytes.slice(8, 12)) === "WEBP";
}

export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);
    const input = schema.parse(superjson.parse(await request.text()));
    const prefix = `profile-temp/${user.id}/`;
    if (!input.filename.startsWith(prefix) || !/^[a-f0-9-]{36}\.(jpg|png|webp)$/.test(input.filename.slice(prefix.length))) return json({ message: "Invalid photo upload." }, 400);
    const info = await getInfo({ visibility: "private", filename: input.filename });
    if (!info.ok || !info.exists || info.sizeBytes < 1 || info.sizeBytes > 8 * 1024 * 1024) return json({ message: "The uploaded photo is missing or too large." }, 400);
    const source = await getUrl({ visibility: "private", filename: input.filename, expiresInSeconds: 300 });
    if (!source.ok) return json({ message: source.error.message }, 503);
    const bytes = new Uint8Array(await (await fetch(source.url, { cache: "no-store" })).arrayBuffer());
    if (bytes.byteLength !== info.sizeBytes || !matchesImage(bytes, input.contentType)) return json({ message: "The uploaded file is not a valid supported image." }, 400);
    const extension = input.contentType === "image/jpeg" ? "jpg" : input.contentType === "image/png" ? "png" : "webp";
    const filename = `profiles/${user.id}/${crypto.randomUUID()}.${extension}`;
    const saved = await copy({ visibility: "private", from: input.filename, to: filename, sourceEtag: info.etag, ifAbsent: true });
    if (!saved.ok) return json({ message: saved.error.message }, 503);
    const previous = await db.selectFrom("memberProfiles").select("avatarUrl").where("userId", "=", user.id).executeTakeFirst();
    try {
      await db.transaction().execute(async trx => {
        await trx.updateTable("memberProfiles").set({ avatarUrl: filename, updatedAt: new Date() }).where("userId", "=", user.id).execute();
        await trx.updateTable("users").set({ avatarUrl: filename, updatedAt: new Date() }).where("id", "=", user.id).execute();
      });
    } catch (error) {
      await remove({ visibility: "private", filename });
      throw error;
    }
    await remove({ visibility: "private", filename: input.filename });
    if (previous?.avatarUrl?.startsWith("profiles/") && previous.avatarUrl !== filename) await remove({ visibility: "private", filename: previous.avatarUrl });
    const read = await getUrl({ visibility: "private", filename, expiresInSeconds: 900 });
    return json({ avatarUrl: read.ok ? read.url : null });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to save profile photo.";
    return json({ message: message.includes("Not authenticated") ? "Please sign in." : "Unable to save profile photo." }, message.includes("Not authenticated") ? 401 : 400);
  }
}