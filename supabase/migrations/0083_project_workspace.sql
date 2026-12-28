-- Project workspace (Vaibhav, 28 Dec 2026): har project card asal
-- editing workspace khole — script, characters, voice, visuals,
-- timeline, export status. Supabase SQL Editor mein ek baar chalana hai.
alter table public.projects add column if not exists workspace jsonb;
alter table public.projects add column if not exists status text default 'draft';
alter table public.projects add column if not exists updated_at timestamptz default now();
-- RLS policy "projects self all" (0080) owner filter pehle se lagati hai.
