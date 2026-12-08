import {mapVeriffDecision,verifyVeriffHmac} from "./veriffSecurity";

describe("Veriff webhook security helpers",()=>{
 it("accepts only an approved decision as verified",()=>{
  expect(mapVeriffDecision("approved")).toBe("verified");
  expect(mapVeriffDecision("declined")).toBe("rejected");
  expect(mapVeriffDecision("expired")).toBe("rejected");
  expect(mapVeriffDecision("abandoned")).toBe("rejected");
  expect(mapVeriffDecision("resubmission_requested")).toBe("pending");
  expect(mapVeriffDecision("review")).toBe("pending");
  expect(mapVeriffDecision("unknown")).toBe("pending");
 });
 it("verifies the exact raw payload and rejects a changed payload",async()=>{
  const raw='{"status":"success","verification":{"id":"session-1","status":"approved"}}';
  const secret="test-shared-secret";
  const key=await crypto.subtle.importKey("raw",new TextEncoder().encode(secret),{name:"HMAC",hash:"SHA-256"},false,["sign"]);
  const digest=await crypto.subtle.sign("HMAC",key,new TextEncoder().encode(raw));
  const signature=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,"0")).join("");
  expect(await verifyVeriffHmac(raw,signature,secret)).toBeTrue();
  expect(await verifyVeriffHmac(raw+" ",signature,secret)).toBeFalse();
  expect(await verifyVeriffHmac(raw,"",secret)).toBeFalse();
 });
});