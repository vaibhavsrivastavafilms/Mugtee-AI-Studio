-- Mugtee Customer Service Agent tickets (28 Dec 2026)
-- Supabase SQL editor mein ek baar chalana hai. Tab tak agent jawab deta
-- rahega, bas ticket save nahi hoga aur dashboard khaali dikhega.
create table if not exists public.support_tickets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid,
  email text,
  category text not null default 'general',
  message text not null,
  agent_reply text not null,
  admin_reply text,
  status text not null default 'answered'
    check (status in ('open', 'answered', 'escalated', 'closed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists support_tickets_created_idx
  on public.support_tickets (created_at desc);
create index if not exists support_tickets_status_idx
  on public.support_tickets (status);

alter table public.support_tickets enable row level security;

-- Login user apne ticket dekh sakta hai. Likhna server (service role) se
-- hota hai, isliye insert policy jaan-bujh kar nahi di gayi.
drop policy if exists support_tickets_own_select on public.support_tickets;
create policy support_tickets_own_select
  on public.support_tickets for select
  using (auth.uid() = user_id);
