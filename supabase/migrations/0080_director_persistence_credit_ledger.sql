-- Mugtee Golden Path blockers (27 Dec 2026): project owner + credit ledger.
-- Supabase SQL Editor mein ek baar chalana hai (founder/browser kadam).
alter table public.projects add column if not exists user_id uuid references auth.users(id) on delete cascade;
alter table public.projects enable row level security;
drop policy if exists "projects self all" on public.projects;
create policy "projects self all" on public.projects
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create table if not exists public.credit_ledger (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  delta integer not null,
  reason text not null,
  idempotency_key text not null,
  created_at timestamptz not null default now(),
  unique (user_id, idempotency_key)
);
alter table public.credit_ledger enable row level security;
drop policy if exists "credit_ledger self read" on public.credit_ledger;
create policy "credit_ledger self read" on public.credit_ledger
  for select using (auth.uid() = user_id);
