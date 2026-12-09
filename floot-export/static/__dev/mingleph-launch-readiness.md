# MinglePH — implementation and launch readiness

Last reviewed: 9 December 2026

## Verified in the current project

- Email/password authentication and profile editing.
- Discovery, likes, mutual matches, conversations and text chat.
- Blocking and reporting endpoints; block enforcement in discovery, swipes, direct messages and room entry/chat/token checks.
- Voice-room creation, membership, speaker requests, moderation and room chat.
- Call invitation flow, incoming-call prompt, call history and LiveKit token endpoint.
- Moments upload/finalize flow.
- Server-authoritative coin wallet, gift ledger and preview-only Stripe checkout.
- Device notification opt-in controls.
- Private profile photo upload and replacement, with server-issued upload URLs, image signature/size validation, private storage, short-lived read URLs, and cleanup of replaced files.
- Light, mobile-first MinglePH visual system with blush-pink/lavender accents; the sign-in screen uses the fluffy white bunny background and responsive app routes remain intact.

## Implemented but not live-verified

- Voice/video media: LiveKit token generation is implemented, but no LiveKit URL/API key/API secret is connected. Real calls and room audio cannot work until credentials are configured and tested with two real accounts/devices.
- Age assurance: Veriff integration points and webhook validation are implemented, but there is no Veriff account credential or confirmed Age Validation 18+ integration. Signup attestation is not age verification; all gated features must remain locked.
- Payments: Stripe is preview/test-only. Do not enable live checkout or publish the test-only payment callback.
- Push: browser/native subscription flow exists, but actual device delivery still needs a real device subscription and end-to-end test.
- Native calling: no iOS CallKit/PushKit incoming-call integration is configured; ordinary push is not equivalent to native call UI.
- The latest room-leave cleanup change typechecks, but Floot reported a sandbox lambda upload failure after save. The preview backend may be stale until a successful deploy is observed.
- The root home page has now been changed from demo profiles/chats/rooms to a real signed-in member hub with links to the implemented app routes; signed-out visitors see the account entry screen. This change typechecks and the existing test suite passes. Real-account and real-device feature flows still need hands-on testing.
- Realtime now starts only after the auth session is authenticated and is closed while the session is loading or signed out. This prevents anonymous token requests on the welcome/sign-up screens; the server still independently requires an active account with verified adult status before issuing a realtime token.

## Remaining product work before claiming feature completeness

1. Connect and test a genuine Veriff Age Validation integration configured for 18+; verify approved, rejected, pending, expired and webhook-retry paths.
2. Connect LiveKit server credentials; add provider-side participant removal/mute enforcement so a block, room removal, room end or moderation action also revokes an already-issued media session. Current database role changes alone cannot revoke an existing LiveKit token/session.
3. Test two-user calls and multi-user rooms on real devices, including disconnect/reconnect, host ending a room, blocked users already connected, and speaker mute/remove.
4. Complete device push delivery tests and decide whether native iOS CallKit/VoIP support is required for launch.
5. Complete direct-message media/voice-note support with private storage, validation and access controls. Profile photo upload is implemented; verify it end-to-end with a signed-in test account and a real image before launch.
6. Implement and authorize an admin moderation console, including report review, account suspension/appeals and audit history.
7. Implement VIP/subscription entitlements and subscription lifecycle handling if VIP remains in the product scope.
8. Finish payment test cases (success, decline, cancel, duplicate webhook, refund/reversal policy) and only then design a separately approved live-payment release.
9. Reconcile the original Supabase target architecture with the current Floot-managed Postgres/auth implementation. Do not claim Supabase Auth/Storage/Realtime/Edge Functions are deployed; the current code uses Floot services and its database.
10. Perform full accessibility, mobile layout, privacy, security and store-policy review; then prepare a release build only when explicitly requested.

## Release controls

- The project is not published.
- Do not publish while Veriff is unconfigured, LiveKit is unconfigured, or payment callbacks remain test-only.
- Do not create fake age-verified accounts or manually credit coins to simulate payment.
- Do not enable paid services, upgrade plans or purchase add-ons without explicit user approval.
- Preserve backward-compatible endpoint request/response shapes for the native app.

## Android APK preparation — 6 December 2026

- Android application id is already set to `com.mingleph.social`.
- Home-screen label is `MinglePH`.
- App icon is configured at `/_cdn/static/755491ea-cb94-4d59-a8f4-db111a8d5672.png`.
- Android 12+ launch background and native Android/iOS inset system bars are configured to `#fff9fb` with dark system icons, matching the current app background.
- No custom splash image is configured yet; the native build can use the platform's generated/default splash until a branded splash is approved.
- The project is still unpublished. Native APK creation has NOT been started.
- Current workspace build allowance: 0 of 2 used, 2 remaining through 31 December 2026. This is a shared native app-build allowance; reserve a build until the release candidate passes checks.
- Before creating a distributable APK: fix the demo-first home screen and verify signed-in app navigation; finish real-device Android testing; connect and verify LiveKit and age assurance or keep dependent features safely unavailable; verify push permissions/delivery; complete privacy, permissions and store-policy review.
- To create a downloadable Android APK, the owner must explicitly start the mobile publish/build flow. The build action can also publish the web app; do not invoke it as part of preparation. Set Android APK output on, and inspect `mobileBuild` in publish status after the job completes.
