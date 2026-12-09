# Veriff age assurance integration

## Provider choice
Veriff was selected as the implementation candidate instead of Yoti. Veriff's public coverage page lists Philippine passports, national ID cards, driver's licenses and residence permits. Veriff also documents Filipino as a supported end-user UI language and an Age Validation product with configurable minimum age thresholds. This does not itself mean mingleph has an enabled Veriff integration or account approval.

## Required Veriff account setup
1. Contact Veriff and explicitly request **Age Validation / 18+** for a Philippine consumer social/dating app. Confirm supported Philippine document types, liveness requirements, pricing, data retention, privacy terms and production eligibility.
2. Create a dedicated Age Validation integration in Veriff Customer Portal. Configure the minimum threshold to 18 and Filipino/English languages as appropriate.
3. Set the webhook decision URL to `https://<mingleph-domain>/_api/age-assurance/veriff`.
4. Configure the exact API base URL shown for that integration in Veriff Customer Portal. Veriff announced a host update deadline of 9 December 2026; use the current host shown in the portal, not an old sample host.
5. Add these secrets to Floot server environment only:
   - `AGE_ASSURANCE_PROVIDER=veriff`
   - `VERIFF_AGE_VALIDATION_ENABLED=true` (only after Veriff confirms the integration is Age Validation configured to 18+)
   - `VERIFF_AGE_THRESHOLD=18`
   - `VERIFF_API_KEY`
   - `VERIFF_SHARED_SECRET`
   - `VERIFF_API_BASE_URL`
   - `VERIFF_CALLBACK_URL` (the public mingleph profile/verification return URL)
6. Never send API keys/shared secrets to the browser or chat.

## Implemented flow
- Signed-in active user starts verification from profile.
- Server creates a pending request and calls Veriff POST /v1/sessions with an opaque random vendorData value; no birth date, name, ID number or document image is collected by mingleph.
- The session-creation response must echo the configured API key and pass HMAC-SHA256 verification over the exact raw response body using the integration shared secret before its session ID or redirect URL is trusted. The returned hosted URL must also match Veriff's signed HTTPS host.
- Browser is redirected to Veriff's authenticated hosted verification URL.
- Veriff decision webhook is verified using HMAC-SHA256 over the exact raw request body and the integration shared secret.
- Only `verification.status=approved` can pass, and only while the operator-configured Age Validation integration and threshold are explicitly enabled.
- Veriff's documented decision states are handled explicitly: approved unlocks only after the signed decision; declined, expired and abandoned reject; resubmission_requested and review remain pending so a later final decision can be processed. Unknown states also remain pending and never unlock access.
- Request rows are locked and only pending requests can transition, making repeated callbacks idempotent. Veriff documents at-least-once webhook delivery and retries non-2xx deliveries for up to a week; the endpoint returns a successful response for recognized duplicate callbacks.
- Focused helper specs cover approved/rejected/pending status mapping and exact-raw-body HMAC verification, including tampered-payload and missing-signature rejection.
- Discovery, matching and messaging remain gated by the existing `member_profiles.age_assurance_status=verified` checks.

## Not yet live or proven
- No Veriff account credentials are connected to Floot.
- No Veriff Age Validation integration has been confirmed or configured for this project.
- No real session, Philippine document, age-threshold result, webhook or production callback has been tested.
- Do not set the enablement flags until Veriff confirms the exact integration is configured to return an 18+ Age Validation decision. A generic identity-verification approval is not enough.
- Do not store ID images, selfie media or biometric templates in mingleph.
