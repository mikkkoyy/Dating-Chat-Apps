# MinglePH — Supabase security and realtime follow-up migration

Run this after `mingleph-supabase-setup.md`. It creates the signup profile trigger, mutual-match automation, safer column grants, and row-filtered realtime publication membership.

```sql
create or replace function public.mingleph_create_profile()
returns trigger language plpgsql security definer set search_path = public as $$
declare display_name_value text;
begin
