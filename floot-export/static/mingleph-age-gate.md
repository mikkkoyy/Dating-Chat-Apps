# MinglePH — adult access and verification migration

Run after the base and hardening migrations. This intentionally keeps newly registered accounts out of dating discovery and live rooms until an approved age-assurance provider verifies them. The signup checkbox is only an attestation, not proof of age.

```sql
create table if not exists public.age_verification_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  provider text not null,
