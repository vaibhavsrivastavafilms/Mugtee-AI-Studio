-- Welcome + achievement mail (Vaibhav, 28 Dec 2026).
-- Ek achievement par ek mail: unique (user_id, event_type, dedupe_key).
-- Referral har dost par alag dedupe_key, baaki sab 'once'.
-- profiles.email_opt_out: user mail band kar sakta hai (unsubscribe link).

create table if not exists public.email_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  event_type text not null check (event_type in
    ('welcome','first_video','first_paid_pack','referral','seven_day')),
  dedupe_key text not null default 'once',
  status text not null default 'pending' check (status in
    ('pending','sent','queued_no_provider','deferred','failed')),
  meta jsonb not null default '{}'::jsonb,
  sent_at timestamptz,
  created_at timestamptz not null default now(),
  unique (user_id, event_type, dedupe_key)
);

create index if not exists email_events_status_idx
  on public.email_events (status, created_at);

alter table public.profiles
  add column if not exists email_opt_out boolean not null default false;

alter table public.email_events enable row level security;

drop policy if exists email_events_own_select on public.email_events;
create policy email_events_own_select on public.email_events
  for select using (auth.uid() = user_id);
-- Likhna sirf service role se hota hai (RLS bypass), user khud nahi likh sakta.
