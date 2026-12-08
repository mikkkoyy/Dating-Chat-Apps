import { upload } from "@floot/storage";
import { getServerUserSession } from "../../helpers/getServerUserSession";
import { schema } from "./avatar-upload_POST.schema";
import superjson from "superjson";

const json = (data: unknown, status = 200) => new Response(superjson.stringify(data), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });

export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);
    const input = schema.parse(superjson.parse(await request.text()));
    const filename = `profile-temp/${user.id}/${crypto.randomUUID()}.${input.contentType === "image/jpeg" ? "jpg" : input.contentType === "image/png" ? "png" : "webp"}`;
    const result = await upload({ visibility: "private", filename, contentType: input.contentType, sizeBytes: input.sizeBytes, ifAbsent: true });
    if (!result.ok) return json({ message: result.error.message }, 503);
    return json({ filename, presignedUrl: result.presignedUrl, headers: result.headers });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to prepare photo upload.";
    return json({ message: message.includes("Not authenticated") ? "Please sign in." : "Invalid photo upload." }, message.includes("Not authenticated") ? 401 : 400);
  }
}