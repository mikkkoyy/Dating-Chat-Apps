# MinglePH — Floot source export

This directory contains a source snapshot exported from Floot project **MinglePH**.

## Layout
The original Floot paths are preserved beneath this directory, including `pages/`, `components/`, `endpoints/`, `helpers/`, and `static/`.

## Platform dependencies and portability
This is a Floot React/TypeScript project snapshot, not a drop-in replacement for the Flutter/Dart application at the repository root. The app uses Floot-managed runtime, PostgreSQL database, authentication/session services, and endpoint hosting. Those hosted services and their configuration are not recreated by copying source files.

External integrations include LiveKit and Stripe. Credentials and private runtime configuration are intentionally not exported. LiveKit calling requires configured credentials and server-side token issuance; Stripe must be configured before live payments. Age-assurance integration requires an independently configured provider. Signup self-attestation is not verified age.

Before running outside Floot, migrate or reimplement backend/runtime adapters, configure environment variables and secrets securely, review database schema and authorization, and run appropriate security/build checks. No production database rows, user records, sessions, secrets, or private developer-only files are included.

This is a source snapshot only. It does not publish, deploy, build an APK, or configure external services.
