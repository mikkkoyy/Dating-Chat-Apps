# MinglePH — virtual gifts migration

Run after the base Supabase schema and hardening migrations. This migration keeps gift debits server-authoritative and idempotent. A gift creates a chat event; it does not mint coins for the recipient.

```sql
alter table public.gifts add column if not exists emoji text not null default '🎁';
insert into public.gifts(id,name,image_url,coin_price,emoji,is_active) values
('10000000-0000-4000-8000-000000000001','Rose','',10,'🌹',true),
('10000000-0000-4000-8000-000000000002','Coffee','',25,'☕',true),
