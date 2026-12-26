-- Mugtee ALL migrations 0001-0079 consolidated, run in Supabase SQL Editor

-- ===== supabase/migrations/0001_init.sql =====
-- Table Tales · Production OS
-- Run this in your Supabase SQL editor.
-- Drops are commented out; uncomment if you need a clean slate.

-- create extension if not exists "pgcrypto";

-- ============ CONTENT PIECES ============
create table if not exists public.content_pieces (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  description text,
  status text not null default 'idea',          -- idea|scripting|shooting|editing|scheduled|published
  platform text not null default 'youtube',     -- youtube|instagram|tiktok|twitter|linkedin
  thumbnail text,
  scheduled_at timestamptz,
  due_date date,
  assignee text,
  tags text[] default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ============ CREW ============
create table if not exists public.crew (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  role text,
  email text,
  avatar_url text,
  status text default 'active',                  -- active|busy|offline
  created_at timestamptz not null default now()
);

-- ============ SHOOTS ============
create table if not exists public.shoots (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  date date,
  start_time time,
  end_time time,
  location text,
  crew_ids uuid[] default '{}',
  status text default 'planned',                 -- planned|today|wrapped
  notes text,
  created_at timestamptz not null default now()
);

-- ============ MEDIA ============
create table if not exists public.media (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  type text default 'image',                     -- image|video|audio
  url text,
  thumbnail text,
  size_bytes bigint,
  content_id uuid references public..select(id) on delete set null,
  created_at timestamptz not null default now()
);

-- ============ TEAM ACTIVITY ============
create table if not exists public.team_activity (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  actor text,
  action text,
  target text,
  created_at timestamptz not null default now()
);

-- ============ ROW LEVEL SECURITY ============
alter table public.content_pieces enable row level security;
alter table public.crew           enable row level security;
alter table public.shoots         enable row level security;
alter table public.media          enable row level security;
alter table public.team_activity  enable row level security;

-- Polymorphic policy helper macro (one for each table)
do $$
begin
  -- Content pieces
  begin
    create policy "owner read"   on public.content_pieces for select to authenticated using (user_id = auth.uid());
    create policy "owner insert" on public.content_pieces for insert to authenticated with check (user_id = auth.uid());
    create policy "owner update" on public.content_pieces for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
    create policy "owner delete" on public.content_pieces for delete to authenticated using (user_id = auth.uid());
  exception when duplicate_object then null; end;

  -- Crew
  begin
    create policy "owner read"   on public.crew for select to authenticated using (user_id = auth.uid());
    create policy "owner insert" on public.crew for insert to authenticated with check (user_id = auth.uid());
    create policy "owner update" on public.crew for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
    create policy "owner delete" on public.crew for delete to authenticated using (user_id = auth.uid());
  exception when duplicate_object then null; end;

  -- Shoots
  begin
    create policy "owner read"   on public.shoots for select to authenticated using (user_id = auth.uid());
    create policy "owner insert" on public.shoots for insert to authenticated with check (user_id = auth.uid());
    create policy "owner update" on public.shoots for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
    create policy "owner delete" on public.shoots for delete to authenticated using (user_id = auth.uid());
  exception when duplicate_object then null; end;

  -- Media
  begin
    create policy "owner read"   on public.media for select to authenticated using (user_id = auth.uid());
    create policy "owner insert" on public.media for insert to authenticated with check (user_id = auth.uid());
    create policy "owner update" on public.media for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
    create policy "owner delete" on public.media for delete to authenticated using (user_id = auth.uid());
  exception when duplicate_object then null; end;

  -- Team activity
  begin
    create policy "owner read"   on public.team_activity for select to authenticated using (user_id = auth.uid());
    create policy "owner insert" on public.team_activity for insert to authenticated with check (user_id = auth.uid());
  exception when duplicate_object then null; end;
end $$;

-- ============ REALTIME ============
alter publication supabase_realtime add table public.content_pieces;
alter publication supabase_realtime add table public.crew;
alter publication supabase_realtime add table public.shoots;
alter publication supabase_realtime add table public.media;
alter publication supabase_realtime add table public.team_activity;

-- ===== supabase/migrations/0002_storage.sql =====
-- Phase 3A.1: Storage bucket + RLS for Table Tales media
-- Paste this into Supabase SQL Editor after the initial migration.

-- Create the storage bucket (public-read so signed-URL fetches aren't needed for previews).
insert into storage.buckets (id, name, public)
values ('media', 'media', true)
on conflict (id) do nothing;

-- Per-user folder isolation: first segment of object name must equal auth.uid().
do $$
begin
  begin
    create policy "media owner upload" on storage.objects
      for insert to authenticated
      with check ( bucket_id = 'media' and (storage.foldername(name))[1] = auth.uid()::text );
  exception when duplicate_object then null; end;

  begin
    create policy "media owner update" on storage.objects
      for update to authenticated
      using ( bucket_id = 'media' and (storage.foldername(name))[1] = auth.uid()::text );
  exception when duplicate_object then null; end;

  begin
    create policy "media owner delete" on storage.objects
      for delete to authenticated
      using ( bucket_id = 'media' and (storage.foldername(name))[1] = auth.uid()::text );
  exception when duplicate_object then null; end;

  -- Public read of the bucket is already allowed because public=true.
end $$;

-- ===== supabase/migrations/0003_workspaces.sql =====
-- Phase 3C: Workspaces table for per-user studio settings
-- One row per user (unique on user_id). Run in Supabase SQL Editor.

create table if not exists public.workspaces (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique not null references auth.users(id) on delete cascade,
  name text not null default 'My Studio',
  logo_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.workspaces enable row level security;

do $$
begin
  begin
    create policy "owner read"   on public.workspaces for select to authenticated using (user_id = auth.uid());
  exception when duplicate_object then null; end;
  begin
    create policy "owner insert" on public.workspaces for insert to authenticated with check (user_id = auth.uid());
  exception when duplicate_object then null; end;
  begin
    create policy "owner update" on public.workspaces for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
  exception when duplicate_object then null; end;
end $$;

alter publication supabase_realtime add table public.workspaces;

-- ===== supabase/migrations/0004_archive_themes.sql =====
-- Phase 3D + 3E: Soft-delete, archive, and theme support.
-- Run in Supabase SQL Editor. Idempotent.

alter table public.content_pieces add column if not exists archived boolean default false;
alter table public.content_pieces add column if not exists deleted_at timestamptz;

alter table public.crew add column if not exists archived boolean default false;
alter table public.crew add column if not exists deleted_at timestamptz;

alter table public.shoots add column if not exists archived boolean default false;
alter table public.shoots add column if not exists deleted_at timestamptz;

alter table public.media add column if not exists archived boolean default false;
alter table public.media add column if not exists deleted_at timestamptz;

alter table public.workspaces add column if not exists theme text default 'gold';

-- Helpful partial indexes for active rows
create index if not exists content_pieces_active_idx on public.content_pieces (user_id) where deleted_at is null;
create index if not exists crew_active_idx           on public.crew (user_id)           where deleted_at is null;
create index if not exists shoots_active_idx         on public.shoots (user_id)         where deleted_at is null;
create index if not exists media_active_idx          on public.media (user_id)          where deleted_at is null;

-- ===== supabase/migrations/0005_automation.sql =====
-- Phase 5A: Notifications, reminders, publishing queue, recurring workflows.
-- Run in Supabase SQL Editor. Idempotent.

-- ============ NOTIFICATIONS ============
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  message text,
  type text default 'info',
  link text,
  read boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.notifications enable row level security;
do $$ begin
  begin create policy "owner read"   on public.notifications for select to authenticated using (user_id = auth.uid()); exception when duplicate_object then null; end;
  begin create policy "owner insert" on public.notifications for insert to authenticated with check (user_id = auth.uid()); exception when duplicate_object then null; end;
  begin create policy "owner update" on public.notifications for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid()); exception when duplicate_object then null; end;
  begin create policy "owner delete" on public.notifications for delete to authenticated using (user_id = auth.uid()); exception when duplicate_object then null; end;
end $$;
alter publication supabase_realtime add table public.notifications;
create index if not exists notifications_user_unread_idx on public.notifications (user_id, read) where read = false;

-- ============ REMINDER FIELDS ============
alter table public.content_pieces add column if not exists reminder_at timestamptz;
alter table public.content_pieces add column if not exists reminder_sent boolean default false;
alter table public.shoots         add column if not exists reminder_at timestamptz;
alter table public.shoots         add column if not exists reminder_sent boolean default false;

-- ============ PUBLISHING QUEUE ============
create table if not exists public.publishing_queue (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  content_id uuid references public..select(id) on delete cascade,
  platform text,
  scheduled_for timestamptz,
  status text not null default 'queued',
  retry_count int not null default 0,
  error text,
  created_at timestamptz not null default now()
);
alter table public.publishing_queue enable row level security;
do $$ begin
  begin create policy "owner read"   on public.publishing_queue for select to authenticated using (user_id = auth.uid()); exception when duplicate_object then null; end;
  begin create policy "owner insert" on public.publishing_queue for insert to authenticated with check (user_id = auth.uid()); exception when duplicate_object then null; end;
  begin create policy "owner update" on public.publishing_queue for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid()); exception when duplicate_object then null; end;
  begin create policy "owner delete" on public.publishing_queue for delete to authenticated using (user_id = auth.uid()); exception when duplicate_object then null; end;
end $$;
alter publication supabase_realtime add table public.publishing_queue;

-- ============ RECURRING WORKFLOWS ============
create table if not exists public.recurring_workflows (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  description text,
  frequency text not null default 'weekly',
  next_run timestamptz,
  enabled boolean not null default true,
  last_run timestamptz,
  created_at timestamptz not null default now()
);
alter table public.recurring_workflows enable row level security;
do $$ begin
  begin create policy "owner read"   on public.recurring_workflows for select to authenticated using (user_id = auth.uid()); exception when duplicate_object then null; end;
  begin create policy "owner insert" on public.recurring_workflows for insert to authenticated with check (user_id = auth.uid()); exception when duplicate_object then null; end;
  begin create policy "owner update" on public.recurring_workflows for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid()); exception when duplicate_object then null; end;
  begin create policy "owner delete" on public.recurring_workflows for delete to authenticated using (user_id = auth.uid()); exception when duplicate_object then null; end;
end $$;
alter publication supabase_realtime add table public.recurring_workflows;

-- ===== supabase/migrations/0006_ai.sql =====
-- Phase 6A: Viral Script Engine. Adds dedicated script field on content_pieces.
-- Run in Supabase SQL Editor. Idempotent.

alter table public.content_pieces add column if not exists script text;

-- ===== supabase/migrations/0007_scheduling.sql =====
-- Phase 7B: Production timeline scheduling. Adds 3 production-date columns.
-- Run in Supabase SQL Editor. Idempotent.
-- Note: existing column `scheduled_at` continues to serve as the publish date.

alter table public.content_pieces add column if not exists script_due_date timestamptz;
alter table public.content_pieces add column if not exists shoot_date       timestamptz;
alter table public.content_pieces add column if not exists edit_due_date    timestamptz;

create index if not exists content_pieces_script_due_idx on public.content_pieces (user_id, script_due_date) where script_due_date is not null;
create index if not exists content_pieces_shoot_date_idx on public.content_pieces (user_id, shoot_date)      where shoot_date      is not null;
create index if not exists content_pieces_edit_due_idx   on public.content_pieces (user_id, edit_due_date)   where edit_due_date   is not null;

-- ===== supabase/migrations/0008_instagram.sql =====
-- Phase 8: Instagram Publishing MVP.
-- Run in Supabase SQL Editor. Idempotent.

-- ============ INSTAGRAM ACCOUNTS ============
create table if not exists public.instagram_accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  ig_business_id text not null,
  page_id text not null,
  page_access_token text not null,
  username text,
  connected_at timestamptz not null default now(),
  expires_at timestamptz,
  unique (user_id)
);
alter table public.instagram_accounts enable row level security;
do $$ begin
  begin create policy "owner read"   on public.instagram_accounts for select to authenticated using (user_id = auth.uid()); exception when duplicate_object then null; end;
  begin create policy "owner insert" on public.instagram_accounts for insert to authenticated with check (user_id = auth.uid()); exception when duplicate_object then null; end;
  begin create policy "owner update" on public.instagram_accounts for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid()); exception when duplicate_object then null; end;
  begin create policy "owner delete" on public.instagram_accounts for delete to authenticated using (user_id = auth.uid()); exception when duplicate_object then null; end;
end $$;
alter publication supabase_realtime add table public.instagram_accounts;

-- ============ CONTENT MEDIA URL ============
alter table public.content_pieces add column if not exists media_url text;

-- ============ QUEUE POST METADATA ============
alter table public.publishing_queue add column if not exists post_url text;
alter table public.publishing_queue add column if not exists published_at timestamptz;

-- ===== supabase/migrations/0009_sponsor_clicks.sql =====
-- Phase — Sponsor click tracking + affiliate analytics.
-- Minimal table: one row per click. `rewarded=true` only for the first click per user+sponsor per UTC day.
-- RLS: users can read their own rows; the server (with cookie session) inserts on their behalf.

create table if not exists public.sponsor_clicks (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid references auth.users(id) on delete set null,
  sponsor       text not null,
  rewarded      boolean not null default false,
  credits_given integer not null default 0,
  created_at    timestamptz not null default now()
);

create index if not exists sponsor_clicks_user_day_idx
  on public.sponsor_clicks (user_id, sponsor, ((created_at at time zone 'utc')::date));

create index if not exists sponsor_clicks_sponsor_idx
  on public.sponsor_clicks (sponsor, created_at desc);

alter table public.sponsor_clicks enable row level security;

drop policy if exists "sponsor_clicks self read" on public.sponsor_clicks;
create policy "sponsor_clicks self read"
  on public.sponsor_clicks for select
  using (auth.uid() = user_id);

drop policy if exists "sponsor_clicks self insert" on public.sponsor_clicks;
create policy "sponsor_clicks self insert"
  on public.sponsor_clicks for insert
  with check (auth.uid() = user_id);

-- ===== supabase/migrations/0010_profile_trial.sql =====
-- Phase V1.1 — 7-day Pro trial on first Google login.
-- Single lightweight profiles table. ONLY 4 trial fields. RLS scoped to auth.uid().

create table if not exists public.profiles (
  id                 uuid primary key references auth.users(id) on delete cascade,
  plan_type          text not null default 'FREE' check (plan_type in ('FREE', 'PRO_TRIAL', 'PRO')),
  trial_started_at   timestamptz,
  trial_ends_at      timestamptz,
  trial_claimed      boolean not null default false,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);

create index if not exists profiles_plan_idx on public.profiles (plan_type);
create index if not exists profiles_trial_ends_idx on public.profiles (trial_ends_at) where trial_ends_at is not null;

alter table public.profiles enable row level security;

drop policy if exists "profiles self read" on public.profiles;
create policy "profiles self read"
  on public.profiles for select
  using (auth.uid() = id);

drop policy if exists "profiles self upsert" on public.profiles;
create policy "profiles self upsert"
  on public.profiles for insert
  with check (auth.uid() = id);

drop policy if exists "profiles self update" on public.profiles;
create policy "profiles self update"
  on public.profiles for update
  using (auth.uid() = id);

-- Auto-touch updated_at on update
create or replace function public.touch_profiles_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

drop trigger if exists profiles_touch on public.profiles;
create trigger profiles_touch before update on public.profiles
  for each row execute function public.touch_profiles_updated_at();

-- ===== supabase/migrations/0011_project_assets.sql =====
-- =============================================================
-- MUGTEE V2.1 — Project asset storage (images / voiceovers / videos / music / exports)
-- One unified table keyed by `project_id` (= content_pieces.id) so every generated
-- asset belongs to its project. Future-ready: kind enum extensible, metadata jsonb.
-- RLS: only the project owner can read/write their own assets.
-- =============================================================
create table if not exists public.project_assets (
  id           uuid primary key default gen_random_uuid(),
  project_id   uuid not null references public..select(id) on delete cascade,
  user_id      uuid not null references auth.users(id) on delete cascade,
  kind         text not null check (kind in ('image', 'voiceover', 'video', 'music', 'export', 'prompt')),
  url          text,           -- public URL into supabase storage (or external)
  storage_path text,            -- bucket path for storage objects (null for external/in-place)
  mime_type    text,
  title        text,
  prompt       text,            -- the prompt that produced this asset (image gen / voiceover script / etc.)
  metadata     jsonb not null default '{}'::jsonb,
  created_at   timestamptz not null default now()
);

create index if not exists project_assets_project_idx on public.project_assets (project_id, created_at desc);
create index if not exists project_assets_user_idx    on public.project_assets (user_id, created_at desc);
create index if not exists project_assets_kind_idx    on public.project_assets (project_id, kind, created_at desc);

alter table public.project_assets enable row level security;

drop policy if exists "assets self read"   on public.project_assets;
create policy "assets self read"   on public.project_assets for select using (auth.uid() = user_id);

drop policy if exists "assets self insert" on public.project_assets;
create policy "assets self insert" on public.project_assets for insert with check (auth.uid() = user_id);

drop policy if exists "assets self delete" on public.project_assets;
create policy "assets self delete" on public.project_assets for delete using (auth.uid() = user_id);

-- Storage bucket for AI-generated assets.
-- Public so URLs can be embedded directly (we never store sensitive data here).
insert into storage.buckets (id, name, public)
values ('project-assets', 'project-assets', true)
on conflict (id) do nothing;

-- Storage RLS: authenticated users can upload + read their own folder.
drop policy if exists "project assets read public" on storage.objects;
create policy "project assets read public"
  on storage.objects for select
  using (bucket_id = 'project-assets');

drop policy if exists "project assets self upload" on storage.objects;
create policy "project assets self upload"
  on storage.objects for insert
  with check (bucket_id = 'project-assets' and auth.role() = 'authenticated');

drop policy if exists "project assets self delete" on storage.objects;
create policy "project assets self delete"
  on storage.objects for delete
  using (bucket_id = 'project-assets' and auth.role() = 'authenticated');

-- ===== supabase/migrations/0012_activity_memory.sql =====
-- =============================================================
-- MUGTEE V3.5 — Creator Memory + Activity Timeline
-- Extends the EXISTING `team_activity` table (Live Pulse data source) with
-- per-project event tracking. Zero new tables, zero new RLS — we ride on
-- the same owner-only policies already in place.
--
-- New columns:
--   project_id  → joins to content_pieces.id (nullable for legacy/global events)
--   event_type  → typed event taxonomy (e.g. 'script_generated', 'voiceover_generated')
--   metadata    → optional jsonb context (word count, asset count, mode, etc.)
--
-- IDEMPOTENT: safe to re-run.
-- =============================================================
alter table public.team_activity
  add column if not exists project_id uuid references public.content_pieces(id) on delete cascade,
  add column if not exists event_type text,
  add column if not exists metadata   jsonb not null default '{}'::jsonb;

-- Fast per-project timeline queries (chronological).
create index if not exists team_activity_project_idx
  on public.team_activity (project_id, created_at desc)
  where project_id is not null;

-- Fast event-type filtering (used by stage derivation + Live Pulse icons).
create index if not exists team_activity_event_idx
  on public.team_activity (user_id, event_type, created_at desc)
  where event_type is not null;

-- ===== supabase/migrations/0013_analytics_events.sql =====
-- =============================================================
-- MUGTEE V4.0 — Lightweight Analytics Events Table
--
-- Single thin table for product analytics + visitor tracking. Dual-writes from
-- the client (PostHog optional, this table always) so we have first-party data
-- even when no PostHog key is configured.
--
-- DESIGN: anon-insertable (we need to log unauthenticated visitor events such as
-- `visitor_opened_site`, `pricing_opened`, `agency_demo_clicked`). user_id is
-- nullable for those. Reads are admin-only via a service-role API endpoint —
-- normal authenticated users CANNOT scrape the table.
--
-- IDEMPOTENT — safe to re-run.
-- =============================================================
create table if not exists public.analytics_events (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid references auth.users(id) on delete set null,
  session_id  text,
  event_type  text not null,
  metadata    jsonb not null default '{}'::jsonb,
  url         text,
  referrer    text,
  device      text,
  country     text,
  created_at  timestamptz not null default now()
);

create index if not exists analytics_events_event_idx on public.analytics_events (event_type, created_at desc);
create index if not exists analytics_events_user_idx  on public.analytics_events (user_id, created_at desc) where user_id is not null;
create index if not exists analytics_events_session_idx on public.analytics_events (session_id, created_at desc) where session_id is not null;

alter table public.analytics_events enable row level security;

-- Anyone (anon + auth) can insert events — we don’t want to drop visitor signals.
drop policy if exists analytics_events_insert on public.analytics_events;
create policy analytics_events_insert on public.analytics_events
  for insert to anon, authenticated with check (true);

-- Nobody can read the raw table from the client. Reads happen via the service-role
-- API endpoint /api/analytics/summary, which gates by ADMIN_USER_IDS env var.
drop policy if exists analytics_events_select on public.analytics_events;
create policy analytics_events_select on public.analytics_events
  for select to authenticated using (false);

-- ===== supabase/migrations/0014_cinematic_projects.sql =====
-- MUGTEE — Lightweight cinematic creator project persistence.
-- Single table, no over-normalization. Owner-only via RLS.

create table if not exists public.cinematic_projects (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  title       text not null default 'Untitled project',
  prompt      text not null default '',
  style       text not null default 'cinematic',
  duration    integer not null default 60,
  script      text not null default '',
  scenes      jsonb not null default '[]'::jsonb,
  voice       jsonb,
  captions    jsonb not null default '{"text":""}'::jsonb,
  status      text not null default 'create',
  updated_at  timestamptz not null default now(),
  created_at  timestamptz not null default now()
);

create index if not exists cinematic_projects_user_updated_idx
  on public.cinematic_projects (user_id, updated_at desc);

alter table public.cinematic_projects enable row level security;

drop policy if exists "cinematic_projects self read" on public.cinematic_projects;
create policy "cinematic_projects self read"
  on public.cinematic_projects for select
  using (auth.uid() = user_id);

drop policy if exists "cinematic_projects self insert" on public.cinematic_projects;
create policy "cinematic_projects self insert"
  on public.cinematic_projects for insert
  with check (auth.uid() = user_id);

drop policy if exists "cinematic_projects self update" on public.cinematic_projects;
create policy "cinematic_projects self update"
  on public.cinematic_projects for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "cinematic_projects self delete" on public.cinematic_projects;
create policy "cinematic_projects self delete"
  on public.cinematic_projects for delete
  using (auth.uid() = user_id);

-- ===== supabase/migrations/0015_project_video_urls.sql =====
-- Faceless render outputs on cinematic_projects
alter table public.cinematic_projects
  add column if not exists video_url text,
  add column if not exists thumbnail_url text;

-- ===== supabase/migrations/0016_unified_projects.sql =====
-- Unified creator OS — mode + Virlo metadata on cinematic_projects.
-- video_url / thumbnail_url already added in 0015.

alter table public.cinematic_projects
  add column if not exists mode text not null default 'director',
  add column if not exists virlo jsonb;

create index if not exists cinematic_projects_user_mode_idx
  on public.cinematic_projects (user_id, mode, updated_at desc);

-- ===== supabase/migrations/0017_project_archive_fields.sql =====
-- Unified cinematic library archive fields.
-- video_url / thumbnail_url: 0015. mode / virlo: 0016. storyboard: quick-cut scene archive mirror.

alter table public.cinematic_projects
  add column if not exists storyboard jsonb;

create index if not exists cinematic_projects_user_status_idx
  on public.cinematic_projects (user_id, status, updated_at desc);

-- ===== supabase/migrations/0018_cinematic_phase2_fields.sql =====
-- Phase 2 Quick Cut fields: language lock, transcript source, variation history, Virlo script/style.

alter table public.cinematic_projects
  add column if not exists language text,
  add column if not exists input_type text,
  add column if not exists original_transcript text,
  add column if not exists variation_history jsonb,
  add column if not exists visual_style jsonb,
  add column if not exists viral_script jsonb;

-- ===== supabase/migrations/0019_generation_recovery.sql =====
-- Generation recovery: track pipeline status for resume after failures.

alter table public.cinematic_projects
  add column if not exists generation_status text,
  add column if not exists generation_step text,
  add column if not exists generation_error text,
  add column if not exists last_completed_step text;

comment on column public.cinematic_projects.generation_status is
  'pending | generating | completed | failed';
comment on column public.cinematic_projects.generation_step is
  'hook | script | visual_direction | storyboard | voice | export';
comment on column public.cinematic_projects.generation_error is
  'User-safe error summary when generation_status = failed';
comment on column public.cinematic_projects.last_completed_step is
  'Last pipeline step that completed successfully before fail or pause';

-- ===== supabase/migrations/0020_creator_validation.sql =====
-- Phase 1.6 — Creator validation infrastructure (analytics, feedback, metrics, funnel views)
-- Idempotent — safe to re-run.
-- Assumes analytics_events schema: id, created_at, user_id, session_id, event, page, metadata

-- Schema validation (fail fast with a helpful message)
do $$
begin
  if not exists (
    select 1
    from information_schema.tables
    where table_schema = 'public'
      and table_name = 'analytics_events'
  ) then
    raise exception
      '0020_creator_validation: public.analytics_events does not exist. Run the analytics_events migration first.';
  end if;

  if not exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'analytics_events'
      and column_name = 'event'
  ) then
    raise exception
      '0020_creator_validation: analytics_events.event column missing. Deployed schema must use column "event" (not event_type/event_name).';
  end if;

  if not exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'analytics_events'
      and column_name = 'user_id'
  ) then
    raise exception
      '0020_creator_validation: analytics_events.user_id column missing.';
  end if;

  if not exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'analytics_events'
      and column_name = 'created_at'
  ) then
    raise exception
      '0020_creator_validation: analytics_events.created_at column missing.';
  end if;
end $$;

-- Funnel query indexes (user-level aggregation; no project_id on analytics_events)
create index if not exists analytics_events_event_created_idx
  on public.analytics_events (event, created_at desc);

create index if not exists analytics_events_user_created_idx
  on public.analytics_events (user_id, created_at desc);

-- Users may only attach their own user_id on insert
drop policy if exists analytics_events_insert on public.analytics_events;
create policy analytics_events_insert on public.analytics_events
  for insert to anon, authenticated
  with check (user_id is null or user_id = auth.uid());

-- Post-export quality feedback
create table if not exists public.creator_feedback (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users(id) on delete cascade,
  project_id    uuid references public.cinematic_projects(id) on delete set null,
  rating        text not null check (rating in ('excellent', 'good', 'average', 'weak')),
  feedback_text text,
  created_at    timestamptz not null default now()
);

create index if not exists creator_feedback_user_idx
  on public.creator_feedback (user_id, created_at desc);

create index if not exists creator_feedback_rating_idx
  on public.creator_feedback (rating, created_at desc);

alter table public.creator_feedback enable row level security;

drop policy if exists creator_feedback_insert on public.creator_feedback;
create policy creator_feedback_insert on public.creator_feedback
  for insert to authenticated
  with check (auth.uid() = user_id);

drop policy if exists creator_feedback_select_self on public.creator_feedback;
create policy creator_feedback_select_self on public.creator_feedback
  for select to authenticated
  using (auth.uid() = user_id);

-- Per-creator trust score + aggregates (updated by app on feedback / read path)
create table if not exists public.creator_metrics (
  user_id      uuid primary key references auth.users(id) on delete cascade,
  trust_score  smallint not null default 50 check (trust_score >= 0 and trust_score <= 100),
  aggregates   jsonb not null default '{}'::jsonb,
  updated_at   timestamptz not null default now()
);

alter table public.creator_metrics enable row level security;

drop policy if exists creator_metrics_select_self on public.creator_metrics;
create policy creator_metrics_select_self on public.creator_metrics
  for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists creator_metrics_upsert_self on public.creator_metrics;
create policy creator_metrics_upsert_self on public.creator_metrics
  for insert to authenticated
  with check (auth.uid() = user_id);

drop policy if exists creator_metrics_update_self on public.creator_metrics;
create policy creator_metrics_update_self on public.creator_metrics
  for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Funnel: daily event counts for admin SQL dashboards (user-level; column = event)
create or replace view public.creator_funnel_daily as
select
  date_trunc('day', e.created_at)::date as day,
  count(*) filter (where e.event in ('homepage_visit', 'visitor_opened_site')) as landing_events,
  count(distinct e.user_id) filter (where e.event = 'signup_completed' and e.user_id is not null) as signups,
  count(distinct e.user_id) filter (where e.event = 'project_created' and e.user_id is not null) as first_projects,
  count(distinct e.user_id) filter (where e.event = 'generation_completed' and e.user_id is not null) as generations_done,
  count(distinct e.user_id) filter (where e.event = 'storyboard_viewed' and e.user_id is not null) as storyboard_viewers,
  count(distinct e.user_id) filter (where e.event = 'export_completed' and e.user_id is not null) as exporters
from public.analytics_events e
group by 1
order by 1 desc;

-- Funnel conversion snapshot (all-time rolling; filter in API by created_at)
create or replace view public.creator_funnel_snapshot as
with users as (
  select distinct user_id from public.analytics_events where user_id is not null
),
steps as (
  select
    u.user_id,
    exists (
      select 1 from public.analytics_events e
      where e.user_id = u.user_id
        and e.event in ('homepage_visit', 'visitor_opened_site')
    ) as did_land,
    exists (
      select 1 from public.analytics_events e
      where e.user_id = u.user_id and e.event = 'signup_completed'
    ) as did_signup,
    exists (
      select 1 from public.analytics_events e
      where e.user_id = u.user_id and e.event = 'project_created'
    ) as did_project,
    exists (
      select 1 from public.analytics_events e
      where e.user_id = u.user_id and e.event = 'generation_completed'
    ) as did_generate,
    exists (
      select 1 from public.analytics_events e
      where e.user_id = u.user_id and e.event = 'storyboard_viewed'
    ) as did_storyboard,
    exists (
      select 1 from public.analytics_events e
      where e.user_id = u.user_id and e.event = 'export_completed'
    ) as did_export,
    exists (
      select 1 from public.analytics_events e
      where e.user_id = u.user_id
        and e.event in ('generation_started', 'homepage_visit', 'visitor_opened_site')
        and e.created_at > (
          select max(e2.created_at) from public.analytics_events e2
          where e2.user_id = u.user_id and e2.event = 'export_completed'
        )
    ) as did_return
  from users u
)
select
  count(*)::int as total_creators,
  count(*) filter (where did_land)::int as landed,
  count(*) filter (where did_signup)::int as signed_up,
  count(*) filter (where did_project)::int as created_project,
  count(*) filter (where did_generate)::int as first_generation,
  count(*) filter (where did_storyboard)::int as viewed_storyboard,
  count(*) filter (where did_export)::int as exported,
  count(*) filter (where did_return)::int as returned_after_export
from steps;

comment on view public.creator_funnel_daily is 'Daily funnel stage counts for creator validation admin.';
comment on view public.creator_funnel_snapshot is 'Per-creator funnel flags aggregated for conversion / dropoff metrics.';

-- ===== supabase/migrations/0021_script_beats.sql =====
-- Canonical reel-native script beats on cinematic_projects.
-- Pipeline: Hook → scriptBeats → Payoff → CTA → Storyboard → Voice → Video

alter table public.cinematic_projects
  add column if not exists script_beats jsonb;

comment on column public.cinematic_projects.script_beats is
  'Reel-native script structure: { beats: [{narration,duration,emotion}], payoff?, cta? }. Flat script column kept for legacy export.';

-- ===== supabase/migrations/0022_reel_render.sql =====
-- Reel render tracking for Remotion MP4 exports (1080x1920 vertical).

alter table public.cinematic_projects
  add column if not exists reel_status text,
  add column if not exists reel_url text,
  add column if not exists reel_rendered_at timestamptz;

comment on column public.cinematic_projects.reel_status is
  'Remotion reel pipeline: pending | assembling | rendering | ready | failed';

comment on column public.cinematic_projects.reel_url is
  'Public URL for final-reel.mp4 in Supabase Storage bucket reels/{project-id}/';

comment on column public.cinematic_projects.reel_rendered_at is
  'Timestamp when reel_url was last written by the render pipeline';

-- Public read for reels bucket (upload restricted to authenticated service role / RLS policies).
insert into storage.buckets (id, name, public)
values ('reels', 'reels', true)
on conflict (id) do update set public = excluded.public;

drop policy if exists "reels read public" on storage.objects;
create policy "reels read public"
  on storage.objects for select
  using (bucket_id = 'reels');

drop policy if exists "reels authenticated upload" on storage.objects;
create policy "reels authenticated upload"
  on storage.objects for insert
  with check (bucket_id = 'reels' and auth.role() = 'authenticated');

drop policy if exists "reels authenticated update" on storage.objects;
create policy "reels authenticated update"
  on storage.objects for update
  using (bucket_id = 'reels' and auth.role() = 'authenticated');

-- ===== supabase/migrations/0023_creator_profile.sql =====
-- Phase 2.3 — Creator Memory Profile on user profiles row.
-- JSON document: creatorName, primaryPlatform, contentStyle, tone, audience, channelDescription.

alter table public.profiles
  add column if not exists creator_profile jsonb not null default '{}'::jsonb;

comment on column public.profiles.creator_profile is
  'Creator Memory Profile — persistent voice/platform/style context for AI generation.';

-- ===== supabase/migrations/0023_showcase_share.sql =====
-- Phase 2.7 — Opt-in public showcase (default private).

alter table public.cinematic_projects
  add column if not exists share_as_showcase boolean not null default false;

comment on column public.cinematic_projects.share_as_showcase is
  'When true, project may appear on the public Made With Mugtee homepage gallery (sanitized fields only).';

create index if not exists cinematic_projects_showcase_idx
  on public.cinematic_projects (share_as_showcase, updated_at desc)
  where share_as_showcase = true;

-- ===== supabase/migrations/0024_usage_limits.sql =====
-- Phase 2.8 — Usage counters on profiles for plan limit foundation.

alter table public.profiles
  add column if not exists projects_count integer not null default 0,
  add column if not exists generations_count integer not null default 0,
  add column if not exists exports_count integer not null default 0,
  add column if not exists renders_count integer not null default 0;

comment on column public.profiles.projects_count is 'Lifetime projects created (FREE plan cap).';
comment on column public.profiles.generations_count is 'Lifetime AI generations (FREE plan cap).';
comment on column public.profiles.exports_count is 'Lifetime exports / creator packs (FREE plan cap).';
comment on column public.profiles.renders_count is 'Lifetime MP4 reel renders (FREE plan cap).';

-- ===== supabase/migrations/0025_founding_creator_feedback.sql =====
-- Phase 3.1 — Founding Creator Beta Program + post-generation project feedback
-- Idempotent — safe to re-run.

create table if not exists public.founding_creator_applications (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users(id) on delete cascade,
  name         text not null,
  email        text not null,
  platform     text not null,
  creator_type text not null,
  volume       text not null,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  unique (user_id)
);

create index if not exists founding_creator_applications_created_idx
  on public.founding_creator_applications (created_at desc);

alter table public.founding_creator_applications enable row level security;

drop policy if exists founding_creator_applications_select_self on public.founding_creator_applications;
create policy founding_creator_applications_select_self on public.founding_creator_applications
  for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists founding_creator_applications_insert_self on public.founding_creator_applications;
create policy founding_creator_applications_insert_self on public.founding_creator_applications
  for insert to authenticated
  with check (auth.uid() = user_id);

drop policy if exists founding_creator_applications_update_self on public.founding_creator_applications;
create policy founding_creator_applications_update_self on public.founding_creator_applications
  for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Post-generation feedback (1–5 stars per project)
create table if not exists public.project_feedback (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users(id) on delete cascade,
  project_id uuid references public.cinematic_projects(id) on delete set null,
  rating     smallint not null check (rating >= 1 and rating <= 5),
  comment    text,
  created_at timestamptz not null default now(),
  unique (user_id, project_id)
);

create index if not exists project_feedback_user_idx
  on public.project_feedback (user_id, created_at desc);

create index if not exists project_feedback_rating_idx
  on public.project_feedback (rating, created_at desc);

alter table public.project_feedback enable row level security;

drop policy if exists project_feedback_insert_self on public.project_feedback;
create policy project_feedback_insert_self on public.project_feedback
  for insert to authenticated
  with check (auth.uid() = user_id);

drop policy if exists project_feedback_select_self on public.project_feedback;
create policy project_feedback_select_self on public.project_feedback
  for select to authenticated
  using (auth.uid() = user_id);

comment on table public.founding_creator_applications is 'Founding Creator Beta Program applications (one row per user).';
comment on table public.project_feedback is 'Post-generation usefulness feedback (1–5 stars, once per project).';

-- ===== supabase/migrations/0026_referrals.sql =====
-- Phase 3.5 — Creator Referral Program

alter table public.profiles
  add column if not exists referral_code text unique,
  add column if not exists referral_bonus_generations integer not null default 0,
  add column if not exists referral_creator_plan_bonus boolean not null default false,
  add column if not exists referral_invites_sent integer not null default 0;

comment on column public.profiles.referral_code is 'Unique invite code for mugtee.in/invite/{code}.';
comment on column public.profiles.referral_bonus_generations is 'Extra generation cap from referral milestones.';
comment on column public.profiles.referral_creator_plan_bonus is 'Unlocked at 10 successful referrals (extended limits).';
comment on column public.profiles.referral_invites_sent is 'Referral link visits / share clicks.';

create table if not exists public.referrals (
  id              uuid primary key default gen_random_uuid(),
  referrer_id     uuid not null references auth.users(id) on delete cascade,
  invitee_id      uuid not null unique references auth.users(id) on delete cascade,
  code            text not null,
  reward_granted  boolean not null default false,
  created_at      timestamptz not null default now()
);

create index if not exists referrals_referrer_idx on public.referrals (referrer_id);
create index if not exists referrals_code_idx on public.referrals (code);

alter table public.referrals enable row level security;

drop policy if exists "referrals referrer read" on public.referrals;
create policy "referrals referrer read"
  on public.referrals for select
  using (auth.uid() = referrer_id);

-- ===== supabase/migrations/0027_upgrade_waitlist.sql =====
-- Phase 4 — Monetization validation: upgrade interest waitlist (no Stripe yet).
-- Idempotent — safe to re-run.

create table if not exists public.upgrade_waitlist (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid references auth.users(id) on delete set null,
  name          text not null,
  email         text not null,
  plan_interest text not null check (plan_interest in ('free', 'creator', 'pro')),
  created_at    timestamptz not null default now(),
  unique (email, plan_interest)
);

create index if not exists upgrade_waitlist_created_idx
  on public.upgrade_waitlist (created_at desc);

create index if not exists upgrade_waitlist_plan_idx
  on public.upgrade_waitlist (plan_interest, created_at desc);

alter table public.upgrade_waitlist enable row level security;

-- Inserts go through the API (service role). Users may read their own rows.
drop policy if exists upgrade_waitlist_select_self on public.upgrade_waitlist;
create policy upgrade_waitlist_select_self on public.upgrade_waitlist
  for select to authenticated
  using (user_id is not null and auth.uid() = user_id);

comment on table public.upgrade_waitlist is 'Phase 4 upgrade waitlist — name, email, plan interest before billing launch.';

-- ===== supabase/migrations/0028_creator_interviews.sql =====
-- Phase 5 — Growth Engine: creator interview fields on founding applications.
-- Idempotent — safe to re-run.

alter table public.founding_creator_applications
  add column if not exists pain_points text,
  add column if not exists requested_features text,
  add column if not exists feedback text;

comment on column public.founding_creator_applications.pain_points is
  'Optional creator pain points captured during founding program or interview.';
comment on column public.founding_creator_applications.requested_features is
  'Optional comma-separated or free-text feature requests from founding creators.';
comment on column public.founding_creator_applications.feedback is
  'Optional qualitative feedback from founder interviews or onboarding.';

-- ===== supabase/migrations/0029_feature_usage_events.sql =====
-- Phase 6 — Internal feature usage intelligence (admin-only reads via service role).
-- Idempotent — safe to re-run.

create table if not exists public.feature_usage_events (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid references auth.users(id) on delete set null,
  feature    text not null,
  project_id uuid,
  created_at timestamptz not null default now()
);

create index if not exists feature_usage_events_feature_created_idx
  on public.feature_usage_events (feature, created_at desc);

create index if not exists feature_usage_events_user_feature_idx
  on public.feature_usage_events (user_id, feature);

alter table public.feature_usage_events enable row level security;

drop policy if exists feature_usage_events_insert on public.feature_usage_events;
create policy feature_usage_events_insert on public.feature_usage_events
  for insert to authenticated
  with check (user_id is not null and auth.uid() = user_id);

comment on table public.feature_usage_events is 'Phase 6 internal feature usage events for admin intelligence.';

-- ===== supabase/migrations/0030_creator_exit_feedback.sql =====
-- Phase 10 — Creator Exit Intelligence (exit feedback on churn signals)
-- Idempotent — safe to re-run.

create table if not exists public.creator_exit_feedback (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid references auth.users(id) on delete set null,
  trigger      text not null,
  reason       text not null,
  comment      text,
  creator_type text,
  created_at   timestamptz not null default now()
);

create index if not exists creator_exit_feedback_created_idx
  on public.creator_exit_feedback (created_at desc);

create index if not exists creator_exit_feedback_reason_idx
  on public.creator_exit_feedback (reason, created_at desc);

create index if not exists creator_exit_feedback_trigger_idx
  on public.creator_exit_feedback (trigger, created_at desc);

alter table public.creator_exit_feedback enable row level security;

drop policy if exists creator_exit_feedback_insert_self on public.creator_exit_feedback;
create policy creator_exit_feedback_insert_self on public.creator_exit_feedback
  for insert to authenticated
  with check (auth.uid() = user_id);

drop policy if exists creator_exit_feedback_select_self on public.creator_exit_feedback;
create policy creator_exit_feedback_select_self on public.creator_exit_feedback
  for select to authenticated
  using (auth.uid() = user_id);

comment on table public.creator_exit_feedback is 'Exit-intent feedback when users hit limits, leave pricing, export, or churn.';

-- ===== supabase/migrations/0031_revenue_events.sql =====
-- Phase 8 — Early revenue validation (no Stripe). Idempotent.

create table if not exists public.revenue_events (
  id            uuid primary key default gen_random_uuid(),
  event_type    text not null check (
    event_type in (
      'pricing_page_visits',
      'upgrade_clicks',
      'plan_interest',
      'payment_attempts'
    )
  ),
  plan_interest text check (plan_interest is null or plan_interest in ('free', 'creator', 'pro')),
  user_id       uuid references auth.users(id) on delete set null,
  session_id    text,
  source        text,
  metadata      jsonb not null default '{}'::jsonb,
  created_at    timestamptz not null default now()
);

create index if not exists revenue_events_type_created_idx
  on public.revenue_events (event_type, created_at desc);

create index if not exists revenue_events_plan_created_idx
  on public.revenue_events (plan_interest, created_at desc)
  where plan_interest is not null;

alter table public.revenue_events enable row level security;

-- Inserts via API (service role). No client SELECT.
drop policy if exists revenue_events_insert on public.revenue_events;
create policy revenue_events_insert on public.revenue_events
  for insert to authenticated, anon
  with check (true);

comment on table public.revenue_events is 'Phase 8 revenue validation — pricing visits, upgrade clicks, plan interest, payment attempts (waitlist / upgrade CTA).';

-- ===== supabase/migrations/0032_reel_job_id.sql =====
-- Track active Remotion reel export job id for serverless poll recovery.

alter table public.cinematic_projects
  add column if not exists reel_job_id text;

comment on column public.cinematic_projects.reel_job_id is
  'In-flight reel export job id (reel-{uuid}-{ts}); cleared when reel_url is written';

create index if not exists cinematic_projects_reel_job_id_idx
  on public.cinematic_projects (reel_job_id)
  where reel_job_id is not null;

-- ===== supabase/migrations/0033_sidekick_creator_profile.sql =====
-- Mugtee Vision 2.0 — Creator identity for Sidekick.
-- Stored on profiles.creator_profile (jsonb, see 0023_creator_profile.sql).
-- Fields: creatorName, primaryPlatform, niche, creatorGoal, contentStyle, experience, tone, audience, channelDescription

create index if not exists profiles_creator_profile_gin
  on public.profiles using gin (creator_profile);

comment on column public.profiles.creator_profile is
  'Creator Sidekick profile — name, platform, niche, goal, style, experience; injected into generation.';

-- ===== supabase/migrations/0034_creator_profiles.sql =====
-- Mugtee Creator Sidekick Foundation Phase 1 — dedicated creator identity table.
-- Separate from projects; one row per user. Syncs with profiles.creator_profile JSONB for legacy reads.

create table if not exists public.creator_profiles (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null unique references auth.users(id) on delete cascade,
  creator_name      text,
  platform          text,
  niche             text,
  creator_goal      text,
  content_style     text,
  experience_level  text,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create index if not exists creator_profiles_user_id_idx on public.creator_profiles (user_id);

alter table public.creator_profiles enable row level security;

drop policy if exists "creator_profiles self read" on public.creator_profiles;
create policy "creator_profiles self read"
  on public.creator_profiles for select
  using (auth.uid() = user_id);

drop policy if exists "creator_profiles self insert" on public.creator_profiles;
create policy "creator_profiles self insert"
  on public.creator_profiles for insert
  with check (auth.uid() = user_id);

drop policy if exists "creator_profiles self update" on public.creator_profiles;
create policy "creator_profiles self update"
  on public.creator_profiles for update
  using (auth.uid() = user_id);

create or replace function public.touch_creator_profiles_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

drop trigger if exists creator_profiles_touch on public.creator_profiles;
create trigger creator_profiles_touch before update on public.creator_profiles
  for each row execute function public.touch_creator_profiles_updated_at();

-- Backfill from existing profiles.creator_profile JSONB (0023).
insert into public.creator_profiles (
  user_id,
  creator_name,
  platform,
  niche,
  creator_goal,
  content_style,
  experience_level
)
select
  p.id,
  nullif(trim(p.creator_profile->>'creatorName'), ''),
  nullif(trim(p.creator_profile->>'primaryPlatform'), ''),
  nullif(trim(p.creator_profile->>'niche'), ''),
  nullif(trim(p.creator_profile->>'creatorGoal'), ''),
  nullif(trim(p.creator_profile->>'contentStyle'), ''),
  nullif(trim(p.creator_profile->>'experience'), '')
from public.profiles p
where p.creator_profile is not null
  and p.creator_profile <> '{}'::jsonb
  and (
    coalesce(p.creator_profile->>'creatorName', '') <> ''
    or coalesce(p.creator_profile->>'primaryPlatform', '') <> ''
    or coalesce(p.creator_profile->>'niche', '') <> ''
    or coalesce(p.creator_profile->>'creatorGoal', '') <> ''
    or coalesce(p.creator_profile->>'contentStyle', '') <> ''
    or coalesce(p.creator_profile->>'experience', '') <> ''
  )
on conflict (user_id) do update set
  creator_name     = coalesce(excluded.creator_name, creator_profiles.creator_name),
  platform         = coalesce(excluded.platform, creator_profiles.platform),
  niche            = coalesce(excluded.niche, creator_profiles.niche),
  creator_goal     = coalesce(excluded.creator_goal, creator_profiles.creator_goal),
  content_style    = coalesce(excluded.content_style, creator_profiles.content_style),
  experience_level = coalesce(excluded.experience_level, creator_profiles.experience_level),
  updated_at       = now();

comment on table public.creator_profiles is
  'Creator Sidekick identity — name, platform, niche, goal, style, experience; source of truth for Phase 1.';

-- ===== supabase/migrations/0035_story_bible.sql =====
-- Mugtee Storyboard Continuity Engine — persistent visual bible per project.
alter table public.cinematic_projects
  add column if not exists story_bible jsonb;

comment on column public.cinematic_projects.story_bible is
  'StoryBible continuity: character, palette, environment, camera, mood, locks';

-- ===== supabase/migrations/0036_project_edits.sql =====
-- Mugtee Director Edit — non-destructive rewrite audit trail per project.
create table if not exists public.project_edits (
  id             uuid primary key default gen_random_uuid(),
  project_id     uuid not null references public.cinematic_projects(id) on delete cascade,
  content_type   text not null,
  before_text    text not null,
  after_text     text not null,
  rewrite_action text not null,
  created_at     timestamptz not null default now()
);

create index if not exists project_edits_project_idx
  on public.project_edits (project_id, created_at desc);

alter table public.project_edits enable row level security;

drop policy if exists "project_edits owner read" on public.project_edits;
create policy "project_edits owner read"
  on public.project_edits for select
  using (
    exists (
      select 1 from public.cinematic_projects p
      where p.id = project_id and p.user_id = auth.uid()
    )
  );

drop policy if exists "project_edits owner insert" on public.project_edits;
create policy "project_edits owner insert"
  on public.project_edits for insert
  with check (
    exists (
      select 1 from public.cinematic_projects p
      where p.id = project_id and p.user_id = auth.uid()
    )
  );

comment on table public.project_edits is
  'Director Edit rewrite history — before/after text per highlight rewrite accept';

-- ===== supabase/migrations/0037_workspace_preferences.sql =====
-- Mugtee Creator Command Center — per-project workspace layout persistence.
-- Chosen table: cinematic_projects (not profiles) because timeline_state and
-- workspace_layout are project-scoped; panel_preferences here mirror localStorage
-- for cross-device resume. User-global UI prefs remain in studio-workspace-store.

alter table public.cinematic_projects
  add column if not exists workspace_layout jsonb not null default '{}'::jsonb,
  add column if not exists timeline_state jsonb not null default '{}'::jsonb,
  add column if not exists panel_preferences jsonb not null default '{}'::jsonb;

comment on column public.cinematic_projects.workspace_layout is
  'Command Center shell layout — sidebar/timeline/director column visibility and sizes.';
comment on column public.cinematic_projects.timeline_state is
  'Command Center pipeline — last active stage, collapsed nodes, scene focus.';
comment on column public.cinematic_projects.panel_preferences is
  'Command Center panel prefs — continuity expanded, director panel open; synced from client when saved.';

-- ===== supabase/migrations/0038_motion_engine.sql =====
-- Mugtee Cinematic Motion Engine V1
-- Preset catalog + per-project scene motion assignments.
--
-- Storage choice: scene_motion lives on cinematic_projects (jsonb) rather than a
-- separate scene_motion table — one project row already holds scenes/voice/story
-- bible; motion is keyed by scene id and stays colocated with the reel payload.

create table if not exists public.motion_presets (
  id            uuid primary key default gen_random_uuid(),
  slug          text not null unique,
  name          text not null,
  description   text not null default '',
  remotion_config jsonb not null default '{}'::jsonb,
  ffmpeg_filter jsonb not null default '{}'::jsonb,
  category      text not null default 'ken_burns',
  created_at    timestamptz not null default now()
);

alter table public.cinematic_projects
  add column if not exists scene_motion jsonb not null default '{}'::jsonb;

comment on column public.cinematic_projects.scene_motion is
  'Per-scene motion preset assignments: { "<sceneId>": { "presetId": "push_in", "params": {}, "source": "auto|manual" } }';

comment on table public.motion_presets is
  'Ken Burns / pan / drift presets for Remotion reel export';

-- Seed default presets (idempotent via slug)
insert into public.motion_presets (slug, name, description, remotion_config, ffmpeg_filter, category)
values
  (
    'documentary_drift',
    'Documentary Drift',
    'Subtle handheld-style drift — observational documentary tone.',
    '{"scaleFrom":1.04,"scaleTo":1.08,"translateXFrom":-8,"translateXTo":10,"translateYFrom":4,"translateYTo":-6,"easing":"linear"}'::jsonb,
    '{"filter":"zoompan=z=''min(zoom+0.0008,1.08)'':d=125:x=''iw/2-(iw/zoom/2)+8*sin(on/20)'':y=''ih/2-(ih/zoom/2)+4*cos(on/25)''"}'::jsonb,
    'drift'
  ),
  (
    'historical_push_in',
    'Historical Push-In',
    'Deliberate slow push — gravitas for history and legacy beats.',
    '{"scaleFrom":1,"scaleTo":1.14,"translateXFrom":0,"translateXTo":0,"translateYFrom":2,"translateYTo":-4,"easing":"ease-out"}'::jsonb,
    '{"filter":"zoompan=z=''min(zoom+0.0010,1.14)'':d=125:x=iw/2-(iw/zoom/2):y=ih/2-(ih/zoom/2)"}'::jsonb,
    'ken_burns'
  ),
  (
    'battle_tracking',
    'Battle Tracking',
    'Low handheld tracking with tension shake — conflict sequences.',
    '{"scaleFrom":1.12,"scaleTo":1.14,"translateXFrom":-22,"translateXTo":22,"translateYFrom":6,"translateYTo":-8,"easing":"linear"}'::jsonb,
    '{"filter":"zoompan=z=1.12:d=125:x=''iw/2-(iw/zoom/2)+12*sin(on/8)'':y=''ih/2-(ih/zoom/2)+6*sin(on/11)''"}'::jsonb,
    'pan'
  ),
  (
    'luxury_reveal',
    'Luxury Reveal',
    'Elegant pull-back reveal with soft light drift — premium tone.',
    '{"scaleFrom":1.14,"scaleTo":1.04,"translateXFrom":0,"translateXTo":0,"translateYFrom":-6,"translateYTo":0,"easing":"ease-out"}'::jsonb,
    '{"filter":"zoompan=z=''if(lte(zoom,1.0),1.14,max(1.001,zoom-0.0009))'':d=125:x=iw/2-(iw/zoom/2):y=ih/2-(ih/zoom/2)"}'::jsonb,
    'ken_burns'
  ),
  (
    'emotional_close_up',
    'Emotional Close-Up',
    'Intimate slow push — faces, confession, and peak emotion.',
    '{"scaleFrom":1.02,"scaleTo":1.2,"translateXFrom":0,"translateXTo":0,"translateYFrom":0,"translateYTo":-8,"easing":"ease-out"}'::jsonb,
    '{"filter":"zoompan=z=''min(zoom+0.0016,1.2)'':d=125:x=iw/2-(iw/zoom/2):y=ih/2-(ih/zoom/2)"}'::jsonb,
    'ken_burns'
  ),
  (
    'ancient_civilization',
    'Ancient Civilization',
    'Layered parallax drift with atmospheric dust — ruins and epic past.',
    '{"scaleFrom":1.05,"scaleTo":1.13,"translateXFrom":-14,"translateXTo":14,"translateYFrom":0,"translateYTo":0,"parallaxOffset":22,"easing":"ease-out"}'::jsonb,
    '{"filter":"split[a][b];[a]scale=1.08,crop=iw:ih[c];[b]scale=1.13,crop=iw:ih[d];[c][d]overlay"}'::jsonb,
    'parallax'
  ),
  (
    'push_in',
    'Push In',
    'Slow Ken Burns push toward subject — hook and peak moments.',
    '{"scaleFrom":1,"scaleTo":1.18,"translateXFrom":0,"translateXTo":0,"translateYFrom":0,"translateYTo":0,"easing":"ease-out"}'::jsonb,
    '{"filter":"zoompan=z=''min(zoom+0.0015,1.18)'':d=125:x=iw/2-(iw/zoom/2):y=ih/2-(ih/zoom/2)"}'::jsonb,
    'ken_burns'
  ),
  (
    'pull_out',
    'Pull Out',
    'Reveal widening frame — tension release and context beats.',
    '{"scaleFrom":1.16,"scaleTo":1.02,"translateXFrom":0,"translateXTo":0,"translateYFrom":0,"translateYTo":0,"easing":"ease-out"}'::jsonb,
    '{"filter":"zoompan=z=''if(lte(zoom,1.0),1.16,max(1.001,zoom-0.0012))'':d=125:x=iw/2-(iw/zoom/2):y=ih/2-(ih/zoom/2)"}'::jsonb,
    'ken_burns'
  ),
  (
    'slow_pan_left',
    'Slow Pan Left',
    'Horizontal drift left across the frame.',
    '{"scaleFrom":1.1,"scaleTo":1.1,"translateXFrom":28,"translateXTo":-28,"translateYFrom":0,"translateYTo":0,"easing":"linear"}'::jsonb,
    '{"filter":"zoompan=z=1.1:d=125:x=''if(lte(on,1),0,x-1)'':y=ih/2-(ih/zoom/2)"}'::jsonb,
    'pan'
  ),
  (
    'slow_pan_right',
    'Slow Pan Right',
    'Horizontal drift right across the frame.',
    '{"scaleFrom":1.1,"scaleTo":1.1,"translateXFrom":-28,"translateXTo":28,"translateYFrom":0,"translateYTo":0,"easing":"linear"}'::jsonb,
    '{"filter":"zoompan=z=1.1:d=125:x=''if(lte(on,1),0,x+1)'':y=ih/2-(ih/zoom/2)"}'::jsonb,
    'pan'
  ),
  (
    'documentary_drift',
    'Documentary Drift',
    'Subtle handheld-style drift — observational documentary tone.',
    '{"scaleFrom":1.04,"scaleTo":1.08,"translateXFrom":-8,"translateXTo":10,"translateYFrom":4,"translateYTo":-6,"easing":"linear"}'::jsonb,
    '{"filter":"zoompan=z=''min(zoom+0.0008,1.08)'':d=125:x=''iw/2-(iw/zoom/2)+8*sin(on/20)'':y=''ih/2-(ih/zoom/2)+4*cos(on/25)''"}'::jsonb,
    'drift'
  ),
  (
    'orbit',
    'Orbit',
    'Gentle rotational orbit around center — dynamic without AI video.',
    '{"scaleFrom":1.08,"scaleTo":1.12,"translateXFrom":0,"translateXTo":0,"translateYFrom":0,"translateYTo":0,"rotateFrom":-0.6,"rotateTo":0.6,"easing":"ease-out"}'::jsonb,
    '{"filter":"rotate=0.006*sin(2*PI*t/8):c=none:ow=iw:oh=ih"}'::jsonb,
    'orbit'
  ),
  (
    'depth_parallax',
    'Depth Parallax',
    'Foreground/background separation via layered scale drift.',
    '{"scaleFrom":1.06,"scaleTo":1.14,"translateXFrom":-12,"translateXTo":12,"translateYFrom":0,"translateYTo":0,"parallaxOffset":18,"easing":"ease-out"}'::jsonb,
    '{"filter":"split[a][b];[a]scale=1.08,crop=iw:ih[c];[b]scale=1.14,crop=iw:ih[d];[c][d]overlay"}'::jsonb,
    'parallax'
  ),
  (
    'subtle_zoom',
    'Subtle Zoom',
    'Barely-there zoom — calm hold scenes and aftertaste.',
    '{"scaleFrom":1,"scaleTo":1.06,"translateXFrom":0,"translateXTo":0,"translateYFrom":0,"translateYTo":0,"easing":"ease-out"}'::jsonb,
    '{"filter":"zoompan=z=''min(zoom+0.0006,1.06)'':d=125:x=iw/2-(iw/zoom/2):y=ih/2-(ih/zoom/2)"}'::jsonb,
    'ken_burns'
  )
on conflict (slug) do update set
  name = excluded.name,
  description = excluded.description,
  remotion_config = excluded.remotion_config,
  ffmpeg_filter = excluded.ffmpeg_filter,
  category = excluded.category;

alter table public.motion_presets enable row level security;

drop policy if exists "motion_presets public read" on public.motion_presets;
create policy "motion_presets public read"
  on public.motion_presets for select
  using (true);

-- ===== supabase/migrations/0039_creative_companion.sql =====
-- Mugtee Human Creative Companion System
-- Creative brief + director notes on projects; creator memory on profiles; reflections table.

alter table public.cinematic_projects
  add column if not exists creative_brief jsonb not null default '{}'::jsonb,
  add column if not exists director_notes jsonb not null default '[]'::jsonb,
  add column if not exists director_session_counts jsonb not null default '{}'::jsonb;

comment on column public.cinematic_projects.creative_brief is
  'Discovery brief: theme, emotion, audience_reaction, protagonist, tone, takeaway';
comment on column public.cinematic_projects.director_notes is
  'Array of { id, text, sceneRef?, createdAt, sessionId } — max 3 notes per session enforced in API';
comment on column public.cinematic_projects.director_session_counts is
  'Map sessionId → comment count for 3-per-session cap';

alter table public.creator_profiles
  add column if not exists creator_memory jsonb not null default '{}'::jsonb;

comment on column public.creator_profiles.creator_memory is
  'Companion memory: favoriteNiches, preferredHookStyle, preferredTone, preferredVisualStyle, preferredDuration, commonThemes';

create table if not exists public.creator_reflections (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  project_id  uuid not null references public.cinematic_projects(id) on delete cascade,
  highlight   text not null check (highlight in ('hook', 'story', 'visuals', 'ending', 'voice')),
  created_at  timestamptz not null default now()
);

create index if not exists creator_reflections_user_idx
  on public.creator_reflections (user_id, created_at desc);
create index if not exists creator_reflections_project_idx
  on public.creator_reflections (project_id);

alter table public.creator_reflections enable row level security;

drop policy if exists "creator_reflections self read" on public.creator_reflections;
create policy "creator_reflections self read"
  on public.creator_reflections for select
  using (auth.uid() = user_id);

drop policy if exists "creator_reflections self insert" on public.creator_reflections;
create policy "creator_reflections self insert"
  on public.creator_reflections for insert
  with check (auth.uid() = user_id);

comment on table public.creator_reflections is
  'Post-export reflection — which part of the reel felt strongest';

-- ===== supabase/migrations/0040_creator_feedback.sql =====
-- Moment-of-use creator feedback (extends creator_feedback from 0020)
-- Idempotent — safe to re-run.

alter table public.creator_feedback
  add column if not exists feedback_type text,
  add column if not exists improvement_reason text,
  add column if not exists export_readiness text,
  add column if not exists suggestion_text text;

alter table public.creator_feedback alter column rating drop not null;

alter table public.creator_feedback drop constraint if exists creator_feedback_rating_check;
alter table public.creator_feedback add constraint creator_feedback_rating_check
  check (
    rating is null
    or rating in (
      'excellent', 'good', 'average', 'weak',
      'helpful', 'needs_improvement'
    )
  );

alter table public.creator_feedback drop constraint if exists creator_feedback_feedback_type_check;
alter table public.creator_feedback add constraint creator_feedback_feedback_type_check
  check (
    feedback_type is null
    or feedback_type in ('output_rating', 'export_satisfaction', 'suggestion')
  );

alter table public.creator_feedback drop constraint if exists creator_feedback_improvement_reason_check;
alter table public.creator_feedback add constraint creator_feedback_improvement_reason_check
  check (
    improvement_reason is null
    or improvement_reason in (
      'hook_weak',
      'script_generic',
      'storyboard_unclear',
      'caption_weak',
      'not_my_niche',
      'other'
    )
  );

alter table public.creator_feedback drop constraint if exists creator_feedback_export_readiness_check;
alter table public.creator_feedback add constraint creator_feedback_export_readiness_check
  check (
    export_readiness is null
    or export_readiness in ('used_as_is', 'minor_edits', 'major_edits')
  );

create index if not exists creator_feedback_type_idx
  on public.creator_feedback (feedback_type, created_at desc);

create index if not exists creator_feedback_improvement_idx
  on public.creator_feedback (improvement_reason, created_at desc)
  where improvement_reason is not null;

comment on table public.creator_feedback is
  'Creator feedback: legacy quality ratings, output ratings, export satisfaction, suggestions.';

-- ===== supabase/migrations/0041_creator_mission.sql =====
-- Mugtee V3 Generation Mission System — XP, streaks, achievements, daily quests on creator_profiles.

alter table public.creator_profiles
  add column if not exists creator_xp int not null default 0,
  add column if not exists creator_level int not null default 1,
  add column if not exists mission_streak jsonb not null default '{"count":0,"lastDate":null}'::jsonb,
  add column if not exists achievements jsonb not null default '[]'::jsonb,
  add column if not exists daily_quests jsonb not null default '{}'::jsonb,
  add column if not exists last_active_date date,
  add column if not exists mission_stats jsonb not null default '{"scriptsCompleted":0,"hooksCompleted":0,"videosCompleted":0,"bestStoryScore":0}'::jsonb;

comment on column public.creator_profiles.creator_xp is 'Total creator XP from mission milestones.';
comment on column public.creator_profiles.creator_level is 'Creator level derived from XP (1–50).';
comment on column public.creator_profiles.mission_streak is 'Consecutive active days: { count, lastDate }.';
comment on column public.creator_profiles.achievements is 'Unlocked achievement IDs array.';
comment on column public.creator_profiles.daily_quests is 'Daily quest progress keyed by quest id.';
comment on column public.creator_profiles.mission_stats is 'Lifetime counters for achievements and quests.';

-- ===== supabase/migrations/0042_companion_memory_os.sql =====
-- Mugtee V3 Companion Memory OS
-- Extends creator_profiles with DNA, relationship, memory graph; event tables for learning loop.

-- Option A: extend creator_profiles
alter table public.creator_profiles
  add column if not exists creator_dna jsonb not null default '{}'::jsonb,
  add column if not exists relationship_level text not null default 'explorer'
    check (relationship_level in ('explorer', 'collaborator', 'partner', 'director', 'creative_soulmate')),
  add column if not exists relationship_score int not null default 0
    check (relationship_score >= 0),
  add column if not exists memory_graph jsonb not null default '{}'::jsonb,
  add column if not exists learning_events jsonb not null default '[]'::jsonb;

comment on column public.creator_profiles.creator_dna is
  'Creator DNA: creatorType, audience, format, emotionalTrigger, voice, visualStyle';
comment on column public.creator_profiles.relationship_level is
  'Companion relationship tier: explorer → creative_soulmate';
comment on column public.creator_profiles.relationship_score is
  'Cumulative engagement score driving relationship_level';
comment on column public.creator_profiles.memory_graph is
  'Lightweight knowledge graph: topics, projects, hooks linked by edges';
comment on column public.creator_profiles.learning_events is
  'Recent inline learning events (max ~50, trimmed in app)';

-- Option B: event + journal + learning tables
create table if not exists public.creator_events (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  event_type  text not null,
  project_id  uuid references public.cinematic_projects(id) on delete set null,
  payload     jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now()
);

create index if not exists creator_events_user_created_idx
  on public.creator_events (user_id, created_at desc);
create index if not exists creator_events_type_idx
  on public.creator_events (user_id, event_type);

alter table public.creator_events enable row level security;

drop policy if exists "creator_events self read" on public.creator_events;
create policy "creator_events self read"
  on public.creator_events for select
  using (auth.uid() = user_id);

drop policy if exists "creator_events self insert" on public.creator_events;
create policy "creator_events self insert"
  on public.creator_events for insert
  with check (auth.uid() = user_id);

create table if not exists public.creator_journal (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  project_id  uuid references public.cinematic_projects(id) on delete set null,
  entry_type  text not null default 'snapshot',
  title       text,
  hook        text,
  theme       text,
  payload     jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now()
);

create index if not exists creator_journal_user_created_idx
  on public.creator_journal (user_id, created_at desc);

alter table public.creator_journal enable row level security;

drop policy if exists "creator_journal self read" on public.creator_journal;
create policy "creator_journal self read"
  on public.creator_journal for select
  using (auth.uid() = user_id);

drop policy if exists "creator_journal self insert" on public.creator_journal;
create policy "creator_journal self insert"
  on public.creator_journal for insert
  with check (auth.uid() = user_id);

create table if not exists public.creator_learning (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  project_id  uuid references public.cinematic_projects(id) on delete set null,
  summary     text not null,
  worked      jsonb not null default '[]'::jsonb,
  improve     jsonb not null default '[]'::jsonb,
  learned     jsonb not null default '[]'::jsonb,
  created_at  timestamptz not null default now()
);

create index if not exists creator_learning_user_created_idx
  on public.creator_learning (user_id, created_at desc);

alter table public.creator_learning enable row level security;

drop policy if exists "creator_learning self read" on public.creator_learning;
create policy "creator_learning self read"
  on public.creator_learning for select
  using (auth.uid() = user_id);

drop policy if exists "creator_learning self insert" on public.creator_learning;
create policy "creator_learning self insert"
  on public.creator_learning for insert
  with check (auth.uid() = user_id);

comment on table public.creator_events is
  'Learning loop events: hook_accept, regen, export, feedback, project_save';
comment on table public.creator_journal is
  'Creator journal snapshots — ideas, script refs per project';
comment on table public.creator_learning is
  'Post-project reflection summaries from Memory OS';

-- ===== supabase/migrations/0043_creator_agent.sql =====
-- Mugtee V4 Autonomous Creator Agent — opportunity feed, ideas, weekly plan, competitors, agent missions.

create table if not exists public.creator_opportunities (
  id                  uuid primary key default gen_random_uuid(),
  user_id             uuid not null references auth.users(id) on delete cascade,
  title               text not null,
  type                text not null default 'high_opportunity'
    check (type in ('high_opportunity', 'emerging_trend', 'underserved_niche', 'low_competition')),
  description         text,
  opportunity_score   int not null default 50 check (opportunity_score between 0 and 100),
  competition_score   int not null default 50 check (competition_score between 0 and 100),
  viral_potential     int not null default 50 check (viral_potential between 0 and 100),
  payload             jsonb not null default '{}'::jsonb,
  feed_date           date not null default (current_date),
  created_at          timestamptz not null default now()
);

create index if not exists creator_opportunities_user_feed_idx
  on public.creator_opportunities (user_id, feed_date desc, created_at desc);

alter table public.creator_opportunities enable row level security;

drop policy if exists "creator_opportunities self read" on public.creator_opportunities;
create policy "creator_opportunities self read"
  on public.creator_opportunities for select
  using (auth.uid() = user_id);

drop policy if exists "creator_opportunities self insert" on public.creator_opportunities;
create policy "creator_opportunities self insert"
  on public.creator_opportunities for insert
  with check (auth.uid() = user_id);

drop policy if exists "creator_opportunities self update" on public.creator_opportunities;
create policy "creator_opportunities self update"
  on public.creator_opportunities for update
  using (auth.uid() = user_id);

drop policy if exists "creator_opportunities self delete" on public.creator_opportunities;
create policy "creator_opportunities self delete"
  on public.creator_opportunities for delete
  using (auth.uid() = user_id);

create table if not exists public.creator_ideas (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  raw_text    text not null,
  parsed      jsonb not null default '{}'::jsonb,
  status      text not null default 'captured'
    check (status in ('captured', 'suggested', 'project_started', 'archived')),
  project_id  uuid references public.cinematic_projects(id) on delete set null,
  created_at  timestamptz not null default now()
);

create index if not exists creator_ideas_user_created_idx
  on public.creator_ideas (user_id, created_at desc);

alter table public.creator_ideas enable row level security;

drop policy if exists "creator_ideas self read" on public.creator_ideas;
create policy "creator_ideas self read"
  on public.creator_ideas for select
  using (auth.uid() = user_id);

drop policy if exists "creator_ideas self insert" on public.creator_ideas;
create policy "creator_ideas self insert"
  on public.creator_ideas for insert
  with check (auth.uid() = user_id);

drop policy if exists "creator_ideas self update" on public.creator_ideas;
create policy "creator_ideas self update"
  on public.creator_ideas for update
  using (auth.uid() = user_id);

create table if not exists public.creator_weekly_plan (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  week_start  date not null,
  plan        jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (user_id, week_start)
);

create index if not exists creator_weekly_plan_user_week_idx
  on public.creator_weekly_plan (user_id, week_start desc);

alter table public.creator_weekly_plan enable row level security;

drop policy if exists "creator_weekly_plan self read" on public.creator_weekly_plan;
create policy "creator_weekly_plan self read"
  on public.creator_weekly_plan for select
  using (auth.uid() = user_id);

drop policy if exists "creator_weekly_plan self insert" on public.creator_weekly_plan;
create policy "creator_weekly_plan self insert"
  on public.creator_weekly_plan for insert
  with check (auth.uid() = user_id);

drop policy if exists "creator_weekly_plan self update" on public.creator_weekly_plan;
create policy "creator_weekly_plan self update"
  on public.creator_weekly_plan for update
  using (auth.uid() = user_id);

create table if not exists public.creator_competitors (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  name        text not null,
  channel_url text,
  platform    text,
  notes       text,
  metadata    jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now()
);

create index if not exists creator_competitors_user_idx
  on public.creator_competitors (user_id, created_at desc);

alter table public.creator_competitors enable row level security;

drop policy if exists "creator_competitors self read" on public.creator_competitors;
create policy "creator_competitors self read"
  on public.creator_competitors for select
  using (auth.uid() = user_id);

drop policy if exists "creator_competitors self insert" on public.creator_competitors;
create policy "creator_competitors self insert"
  on public.creator_competitors for insert
  with check (auth.uid() = user_id);

drop policy if exists "creator_competitors self update" on public.creator_competitors;
create policy "creator_competitors self update"
  on public.creator_competitors for update
  using (auth.uid() = user_id);

drop policy if exists "creator_competitors self delete" on public.creator_competitors;
create policy "creator_competitors self delete"
  on public.creator_competitors for delete
  using (auth.uid() = user_id);

-- Agent missions extend mission system — links to daily quests / XP without duplicating creator_profiles columns.
create table if not exists public.creator_missions (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users(id) on delete cascade,
  mission_key   text not null,
  title         text not null,
  description   text,
  agent_label   text,
  status        text not null default 'active'
    check (status in ('active', 'completed', 'skipped', 'expired')),
  xp_reward     int not null default 0,
  payload       jsonb not null default '{}'::jsonb,
  due_date      date,
  completed_at  timestamptz,
  created_at    timestamptz not null default now()
);

create index if not exists creator_missions_user_status_idx
  on public.creator_missions (user_id, status, created_at desc);

alter table public.creator_missions enable row level security;

drop policy if exists "creator_missions self read" on public.creator_missions;
create policy "creator_missions self read"
  on public.creator_missions for select
  using (auth.uid() = user_id);

drop policy if exists "creator_missions self insert" on public.creator_missions;
create policy "creator_missions self insert"
  on public.creator_missions for insert
  with check (auth.uid() = user_id);

drop policy if exists "creator_missions self update" on public.creator_missions;
create policy "creator_missions self update"
  on public.creator_missions for update
  using (auth.uid() = user_id);

comment on table public.creator_opportunities is 'Cached daily opportunity feed items personalized by creator DNA and memory.';
comment on table public.creator_ideas is 'Autonomous idea capture — raw notes parsed into structured suggestions.';
comment on table public.creator_weekly_plan is 'Weekly content roadmap: shorts, reels, long-form, experimental slots.';
comment on table public.creator_competitors is 'Manually added competitor channels for pattern-based insights.';
comment on table public.creator_missions is 'Agent-driven missions linked to mission system XP and quests.';

-- ===== supabase/migrations/0044_creator_multiverse.sql =====
-- Mugtee V5 Creator Multiverse — HQ evolution, worlds, reputation, story vault, sidekick evolution.

alter table public.creator_profiles
  add column if not exists creator_world text
    check (creator_world is null or creator_world in (
      'documentary', 'cinema', 'business', 'history', 'luxury', 'education', 'motivation'
    )),
  add column if not exists creator_reputation jsonb not null default '{
    "consistency": 0,
    "quality": 0,
    "publishing": 0,
    "engagement": 0,
    "learning": 0,
    "rank": "beginner"
  }'::jsonb,
  add column if not exists creator_hq_level int not null default 1
    check (creator_hq_level >= 1 and creator_hq_level <= 100),
  add column if not exists sidekick_personality jsonb not null default '{
    "preset": "wise_mentor",
    "voice": "warm",
    "humour": "light",
    "relationshipStyle": "collaborative"
  }'::jsonb,
  add column if not exists sidekick_evolution_tier int not null default 1
    check (sidekick_evolution_tier >= 1 and sidekick_evolution_tier <= 10),
  add column if not exists legendary_projects jsonb not null default '[]'::jsonb,
  add column if not exists story_vault_entries jsonb not null default '[]'::jsonb,
  add column if not exists hall_of_fame jsonb not null default '{}'::jsonb;

comment on column public.creator_profiles.creator_world is
  'Creator multiverse world: documentary|cinema|business|history|luxury|education|motivation';
comment on column public.creator_profiles.creator_reputation is
  'Reputation scores + rank derived from activity signals';
comment on column public.creator_profiles.creator_hq_level is
  'HQ visual tier 1–100 derived from creator XP';
comment on column public.creator_profiles.sidekick_personality is
  'Sidekick voice/humour/relationship preset affecting commentary tone';
comment on column public.creator_profiles.sidekick_evolution_tier is
  'Sidekick evolution tier 1–10 derived from creator level';
comment on column public.creator_profiles.legendary_projects is
  'Exceptional project refs: [{ projectId, title, score, exportedAt }]';
comment on column public.creator_profiles.story_vault_entries is
  'Cached timeline entries from projects + memory';
comment on column public.creator_profiles.hall_of_fame is
  'Best scripts, scores, streaks cache for multiverse home';

-- ===== supabase/migrations/0045_creator_decisions.sql =====
-- Creator Decision Engine — decision history on profiles + event tuning

alter table public.creator_profiles
  add column if not exists decision_history jsonb not null default '[]'::jsonb;

comment on column public.creator_profiles.decision_history is
  'Recent decision_shown / decision_accepted entries for tuning (max ~40 in app)';

-- ===== supabase/migrations/0046_performance_indexes.sql =====
-- Performance indexes (idempotent). Core composites already exist:
--   cinematic_projects (user_id, updated_at desc) — 0014
--   creator_events (user_id, created_at desc) — 0042

create index if not exists cinematic_projects_user_id_idx
  on public.cinematic_projects (user_id);

-- ===== supabase/migrations/0047_timeline_json.sql =====
-- Mugtee Timeline Editor — persisted Remotion timeline JSON (Phase 1 MVP)
alter table public.cinematic_projects
  add column if not exists timeline_json jsonb;

comment on column public.cinematic_projects.timeline_json is
  'Mugtee Timeline Editor project JSON (scenes, audio, captions, motion) for Remotion preview/export.';

-- ===== supabase/migrations/0048_mp4_export_funnel.sql =====
-- MP4 export funnel — failure visibility view (analytics_events.event = mp4_failed)
-- Idempotent — safe to re-run.

create index if not exists analytics_events_mp4_failed_idx
  on public.analytics_events (created_at desc)
  where event = 'mp4_failed';

create or replace view public.mp4_export_failures as
select
  e.id,
  e.created_at::date as date,
  e.user_id,
  coalesce(e.metadata->>'projectId', e.metadata->>'project_id') as project_id,
  coalesce(e.metadata->>'error_code', 'Export Request Failed') as error,
  coalesce(e.metadata->>'stage', 'unknown') as stage,
  left(coalesce(e.metadata->>'message', ''), 500) as message,
  e.metadata,
  e.page
from public.analytics_events e
where e.event = 'mp4_failed';

comment on view public.mp4_export_failures is
  'Structured MP4 export failures for founder debugging (service-role reads only).';

-- ===== supabase/migrations/0049_style_templates.sql =====
-- Mugtee style templates — cinematic continuity presets for Quick Cut / Director flows.

create table if not exists public.style_templates (
  id                    text primary key,
  name                  text not null,
  category              text not null,
  description           text not null default '',
  thumbnail             text not null default '',
  mood                  text not null default '',
  camera_language       text not null default '',
  color_palette         text not null default '',
  visual_style          text not null default '',
  animation_style       text not null default 'cinematic',
  character_consistency text not null default '',
  prompt_prefix         text not null default '',
  created_at            timestamptz not null default now()
);

comment on table public.style_templates is
  'Built-in cinematic style presets — mood, camera, palette, and prompt prefix for continuity.';

alter table public.style_templates enable row level security;

drop policy if exists "style_templates public read" on public.style_templates;
create policy "style_templates public read"
  on public.style_templates for select
  using (true);

alter table public.cinematic_projects
  add column if not exists style_template_id text references public.style_templates(id) on delete set null;

comment on column public.cinematic_projects.style_template_id is
  'Selected style template slug for continuity presets (migration 0049).';

create index if not exists cinematic_projects_style_template_idx
  on public.cinematic_projects (style_template_id)
  where style_template_id is not null;

-- Seed 20 built-in templates (ids match lib/templates/builtin-templates.ts)
insert into public.style_templates (
  id, name, category, description, thumbnail,
  mood, camera_language, color_palette, visual_style, animation_style,
  character_consistency, prompt_prefix
) values
(
  'ancient-empires-archive', 'Ancient Empires Archive', 'History',
  'Archival authority for faceless history — parchment tones, slow reveals, and evidence-first narration.',
  'history-empires',
  'Mysterious, authoritative, time-worn gravitas',
  'Slow dolly through ruins, wide establishing to intimate artifact close-ups',
  'Sepia warmth, stone grey, deep bronze accents',
  'Archival documentary stills — tactile grain, museum lighting',
  'documentary',
  'No on-screen host; recurring symbolic hands or silhouettes only when needed',
  'Cinematic history archive aesthetic. Evidence-first, no sensationalism. Vertical 9:16.'
),
(
  'forgotten-dynasties', 'Forgotten Dynasties', 'History',
  'Dynasty-scale storytelling with map beats, court intrigue, and legacy framing for long-form cuts.',
  'history-dynasty',
  'Epic restraint, courtly tension, legacy weight',
  'Symmetrical wide shots, ceremonial push-ins, map overlays implied in framing',
  'Imperial crimson, ink black, aged gold leaf',
  'Painterly historical drama — controlled contrast, regal negative space',
  'cinematic',
  'Consistent royal silhouette or emblem motif; faceless court figures in shadow',
  'Dynasty documentary tone. Regal, researched, vertical epic framing without fantasy excess.'
),
(
  'heritage-estates-luxury', 'Heritage Estates', 'Luxury',
  'Old-world luxury real estate and craft — marble, linen, and whispered opulence.',
  'luxury-estate',
  'Understated opulence, calm exclusivity',
  'Slow glide through interiors, detail macros on materials',
  'Warm ivory, champagne gold, deep walnut',
  'Editorial luxury — soft key light, shallow depth, negative space',
  'subtle',
  'Elegant hands or back-of-head only; no flashy flex poses',
  'Heritage luxury editorial. Tactile materials, never loud flex. Vertical 9:16.'
),
(
  'haute-craft-luxury', 'Haute Craft', 'Luxury',
  'Watchmaking, tailoring, and atelier craft — precision as the hero.',
  'luxury-craft',
  'Precision worship, quiet mastery',
  'Macro product hero, rack focus on mechanisms, controlled tabletop angles',
  'Steel silver, matte black, single warm accent',
  'High-end product documentary — crisp edges, studio polish',
  'subtle',
  'Artisan hands only; consistent glove or tool motif',
  'Haute craft luxury macro world. Precision, restraint, vertical product cinema.'
),
(
  'shadow-psychology-reels', 'Shadow Psychology', 'Psychology',
  'Attachment, avoidance, and pattern reveals — intimate, non-clinical reel psychology.',
  'psychology-shadow',
  'Intimate unease, reflective clarity',
  'Close-up emotional framing, mirror compositions, shallow depth',
  'Muted neutrals, soft skin tones, shadow pockets',
  'Intimate observational — window light, gentle falloff',
  'subtle',
  'Same faceless subject silhouette across scenes when character appears',
  'Psychology insight reel. Emotionally literate, never diagnostic. Vertical intimate framing.'
),
(
  'cognitive-bias-lab', 'Cognitive Bias Lab', 'Psychology',
  'Behavioral science explainers with clean visual metaphors and calm authority.',
  'psychology-bias',
  'Curious, analytical, approachable',
  'Clean medium shots, infographic-friendly negative space',
  'Cool slate, soft white, single accent blue',
  'Modern edu-creator — minimal sets, metaphor objects',
  'cinematic',
  'Consistent presenter-adjacent prop or desk setup; face optional but stable wardrobe',
  'Behavioral science explainer. Clear metaphors, adult tone, vertical edu-native.'
),
(
  'calm-wealth-principles', 'Calm Wealth Principles', 'Finance',
  'Timeless money lessons without hype — desk, city glass, and proof-of-work calm.',
  'finance-calm',
  'Adult clarity, trustworthy calm',
  'Symmetrical desk mediums, clean overhead on notes, city bokeh backgrounds',
  'Cool navy, slate grey, crisp white highlights',
  'Professional finance documentary — no lambos, no charts spam',
  'cinematic',
  'Faceless professional silhouette or consistent desk props',
  'Calm personal finance authority. No get-rich hype. Vertical credible framing.'
),
(
  'market-myths-finance', 'Market Myths Debunked', 'Finance',
  'Myth-busting market narratives with crisp contrast and evidence beats.',
  'finance-myths',
  'Skeptical clarity, sharp but fair',
  'Push-in on headlines, split-frame tension, controlled slide',
  'Charcoal, electric cyan accent, warning amber sparingly',
  'Investigative finance shorts — high contrast, readable composition',
  'dynamic',
  'Consistent news-desk or phone-screen motif; no recurring face required',
  'Finance myth-bust tone. Evidence-led, vertical investigative energy without panic.'
),
(
  'dawn-discipline-motivation', 'Dawn Discipline', 'Motivation',
  'Early-hour discipline arcs — grit, proof-of-work spaces, earned intensity.',
  'motivation-dawn',
  'Earned intensity, quiet resolve',
  'Low angle to eye-level progression, purposeful tracking in gyms and streets',
  'Dawn gold, deep shadow, sweat-toned skin',
  'Gritty motivation documentary — motivated rim light, real locations',
  'dynamic',
  'Same athlete silhouette or wardrobe color across workout beats',
  'Discipline motivation cinema. Earned, not hustle-bro. Vertical proof-of-work framing.'
),
(
  'comeback-proof-motivation', 'Comeback Proof', 'Motivation',
  'Comeback stories with before/after emotional pacing and mirror moments.',
  'motivation-comeback',
  'Vulnerable rise, cathartic landing',
  'Static hold then subtle push-in on emotional beats',
  'Desaturated cool opening, warm gold on turnaround',
  'Character-driven motivation — honest contrast, minimal gloss',
  'cinematic',
  'Same protagonist wardrobe and hair across timeline',
  'Comeback arc motivation. Human first, vertical emotional pacing.'
),
(
  'sacred-stillness-spiritual', 'Sacred Stillness', 'Spirituality',
  'Contemplative spiritual reels — nature, breath, and reverent negative space.',
  'spiritual-still',
  'Reverent calm, spacious presence',
  'Slow drift, horizon lines, meditative static holds',
  'Mist blue-grey, soft dawn pink, forest green',
  'Contemplative nature cinema — soft diffusion, minimal clutter',
  'subtle',
  'Silhouette in prayer or walking away; no face close-ups unless consistent',
  'Contemplative spiritual vertical. Reverent, non-preachy, breath-paced.'
),
(
  'mindful-path-spiritual', 'Mindful Path', 'Spirituality',
  'Mindfulness and inner journey — candles, journals, and gentle ritual objects.',
  'spiritual-mindful',
  'Gentle hope, inner warmth',
  'Intimate tabletop, overhead ritual layouts, soft window light',
  'Warm cream, honey amber, sage green',
  'Lifestyle mindfulness — soft key, tactile props',
  'subtle',
  'Consistent hands-on-journal motif; cozy wardrobe palette',
  'Mindful spiritual lifestyle. Warm, accessible, vertical ritual framing.'
),
(
  'verite-street-documentary', 'Vérité Street', 'Documentary',
  'Handheld street vérité — real locations, lived-in truth, witness framing.',
  'doc-verite',
  'Honest witness, unstyled truth',
  'Handheld medium, vérité follow, available light',
  'Naturalistic desaturated earth tones',
  'Street documentary — honest contrast, no performance',
  'documentary',
  'Real people varied; recurring location anchor when serialized',
  'Street vérité documentary. Witness over performance. Vertical 9:16 real world.'
),
(
  'investigative-mini-doc', 'Investigative Mini-Doc', 'Documentary',
  'Short investigative docs — evidence tables, location stakes, chapter rhythm.',
  'doc-investigate',
  'Urgent curiosity, factual tension',
  'Establishing wide, evidence close-up, walking interview energy',
  'Cool documentary blue, practical tungsten interiors',
  'Investigative broadcast documentary — readable, grounded',
  'documentary',
  'Reporter back or voice-only; consistent notebook prop',
  'Investigative mini-doc vertical. Fact-led, chapter beats, no sensational montage.'
),
(
  'faceless-facts-reels', 'Faceless Facts', 'Faceless Reels',
  'High-retention fact reels — bold text-safe negative space and b-roll rhythm.',
  'faceless-facts',
  'Punchy curiosity, scroll-stopping clarity',
  'Fast-cut friendly mediums, top-third negative space for captions',
  'High contrast black and gold, single accent pop',
  'Faceless edu-reel — clean b-roll, no host face',
  'dynamic',
  'Strictly faceless — hands, objects, or screen recordings only',
  'Faceless facts reel. Caption-safe composition, bold clarity, vertical retention pacing.'
),
(
  'pov-storytime-faceless', 'POV Storytime', 'Faceless Reels',
  'First-person storytime without showing face — POV hands, environments, props.',
  'faceless-pov',
  'Confessional intimacy, narrative pull',
  'POV handheld, over-shoulder objects, doorway framing',
  'Warm indoor practicals, phone-screen glow accents',
  'POV storytime — relatable domestic realism',
  'cinematic',
  'POV hands and sleeves consistent; never reveal face',
  'POV faceless storytime. Intimate narrator energy without on-camera face. Vertical 9:16.'
),
(
  'stoic-wisdom-shorts', 'Stoic Wisdom Shorts', 'History',
  'Philosophy and stoic principles with marble, rain, and timeless city textures.',
  'history-stoic',
  'Stoic resolve, timeless calm',
  'Slow push on statues and rain windows, symmetrical compositions',
  'Marble white, storm grey, muted bronze',
  'Classical philosophy aesthetic — statuesque, restrained',
  'cinematic',
  'Philosopher silhouette or statue motif; no modern influencer look',
  'Stoic philosophy vertical cinema. Timeless, restrained, wisdom-first.'
),
(
  'biohacker-clarity', 'Biohacker Clarity', 'Psychology',
  'Health optimization explainers — labs, sleep, and habit science without bro-science.',
  'psychology-bio',
  'Curious optimization, clean science',
  'Clean lab and bedroom b-roll, macro on devices and food',
  'Clinical white, soft teal, natural skin',
  'Science-forward wellness — crisp, credible, minimal hype',
  'cinematic',
  'Consistent wellness desk setup; face optional with stable look',
  'Biohacker clarity explainer. Science-credible, no miracle claims. Vertical edu framing.'
),
(
  'old-money-aesthetic', 'Old Money Aesthetic', 'Luxury',
  'Quiet wealth cues — yacht clubs, libraries, and generational taste without logos.',
  'luxury-old-money',
  'Inherited taste, quiet confidence',
  'Elegant wide to medium, never shaky, gliding exteriors',
  'Navy, cream, forest green, brass highlights',
  'Old money editorial — preppy restraint, no logo flex',
  'subtle',
  'Back-of-head or profile in shadow; consistent classic wardrobe',
  'Old money aesthetic luxury. Quiet wealth, vertical editorial restraint.'
),
(
  'crypto-clarity-calm', 'Crypto Clarity', 'Finance',
  'Crypto concepts explained calmly — screens, nodes, and risk-aware tone.',
  'finance-crypto',
  'Calm explainer, risk-aware',
  'Screen capture friendly angles, desk medium, network abstract b-roll',
  'Dark UI blues, matrix green accent sparingly',
  'Tech finance explainer — dark mode friendly, readable',
  'cinematic',
  'Faceless desk + consistent monitor glow setup',
  'Crypto clarity explainer. Risk-aware, no moon hype. Vertical readable tech framing.'
)
on conflict (id) do update set
  name = excluded.name,
  category = excluded.category,
  description = excluded.description,
  thumbnail = excluded.thumbnail,
  mood = excluded.mood,
  camera_language = excluded.camera_language,
  color_palette = excluded.color_palette,
  visual_style = excluded.visual_style,
  animation_style = excluded.animation_style,
  character_consistency = excluded.character_consistency,
  prompt_prefix = excluded.prompt_prefix;

-- ===== supabase/migrations/0050_sponsor_rewards_activate.sql =====
-- Activate sponsor rewards: atomic click recording + daily reward idempotency.
-- Safe to re-run (idempotent).

create table if not exists public.sponsor_clicks (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid references auth.users(id) on delete set null,
  sponsor       text not null,
  rewarded      boolean not null default false,
  credits_given integer not null default 0,
  created_at    timestamptz not null default now()
);

create index if not exists sponsor_clicks_user_day_idx
  on public.sponsor_clicks (user_id, sponsor, ((created_at at time zone 'utc')::date));

create index if not exists sponsor_clicks_sponsor_idx
  on public.sponsor_clicks (sponsor, created_at desc);

-- One rewarded claim per user + sponsor per UTC day (race-safe).
create unique index if not exists sponsor_clicks_rewarded_daily_uniq
  on public.sponsor_clicks (user_id, sponsor, ((created_at at time zone 'utc')::date))
  where rewarded = true;

alter table public.sponsor_clicks enable row level security;

drop policy if exists "sponsor_clicks self read" on public.sponsor_clicks;
create policy "sponsor_clicks self read"
  on public.sponsor_clicks for select
  using (auth.uid() = user_id);

drop policy if exists "sponsor_clicks self insert" on public.sponsor_clicks;
create policy "sponsor_clicks self insert"
  on public.sponsor_clicks for insert
  with check (auth.uid() = user_id);

-- Server-side atomic recorder (service role only — called from /api/sponsor).
create or replace function public.record_sponsor_click(
  p_user_id uuid,
  p_sponsor text,
  p_reward integer default 3
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_start timestamptz;
  v_end timestamptz;
  v_already boolean;
  v_rewarded boolean;
  v_credits integer;
begin
  if p_user_id is null or coalesce(trim(p_sponsor), '') = '' then
    return jsonb_build_object('ok', false, 'error', 'invalid_input');
  end if;

  v_start := date_trunc('day', now() at time zone 'utc') at time zone 'utc';
  v_end := v_start + interval '1 day';

  select exists(
    select 1
    from public.sponsor_clicks
    where user_id = p_user_id
      and sponsor = p_sponsor
      and rewarded = true
      and created_at >= v_start
      and created_at < v_end
  ) into v_already;

  v_rewarded := not v_already;
  v_credits := case when v_rewarded then greatest(0, coalesce(p_reward, 0)) else 0 end;

  begin
    insert into public.sponsor_clicks (user_id, sponsor, rewarded, credits_given)
    values (p_user_id, p_sponsor, v_rewarded, v_credits);
  exception
    when unique_violation then
      -- Concurrent rewarded insert — log analytics row without reward.
      v_rewarded := false;
      v_credits := 0;
      v_already := true;
      insert into public.sponsor_clicks (user_id, sponsor, rewarded, credits_given)
      values (p_user_id, p_sponsor, false, 0);
  end;

  return jsonb_build_object(
    'ok', true,
    'rewarded', v_rewarded,
    'credits_given', v_credits,
    'already_claimed_today', v_already and not v_rewarded
  );
end;
$$;

revoke all on function public.record_sponsor_click(uuid, text, integer) from public;
grant execute on function public.record_sponsor_click(uuid, text, integer) to service_role;

comment on function public.record_sponsor_click is
  'Insert sponsor click; grant credits on first rewarded claim per user+sponsor per UTC day.';

-- ===== supabase/migrations/0051_export_jobs.sql =====
-- Durable MP4 export job queue (replaces project-row + ephemeral job-store as source of truth).

create table if not exists public.export_jobs (
  id text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  project_id uuid references public.cinematic_projects (id) on delete set null,
  status text not null default 'queued'
    check (status in ('pending', 'queued', 'rendering', 'uploading', 'completed', 'failed', 'cancelled')),
  progress integer not null default 0 check (progress >= 0 and progress <= 100),
  render_url text,
  error text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists export_jobs_user_id_idx on public.export_jobs (user_id);
create index if not exists export_jobs_project_id_idx on public.export_jobs (project_id);
create index if not exists export_jobs_status_idx on public.export_jobs (status);
create index if not exists export_jobs_project_active_idx
  on public.export_jobs (project_id, updated_at desc)
  where status in ('pending', 'queued', 'rendering', 'uploading');

comment on table public.export_jobs is
  'Durable reel/MP4 export jobs. storage paths live in metadata; render_url is public URL at completion only.';

alter table public.export_jobs enable row level security;

drop policy if exists "export_jobs select own" on public.export_jobs;
create policy "export_jobs select own"
  on public.export_jobs for select
  using (auth.uid() = user_id);

drop policy if exists "export_jobs insert own" on public.export_jobs;
create policy "export_jobs insert own"
  on public.export_jobs for insert
  with check (auth.uid() = user_id);

drop policy if exists "export_jobs update own" on public.export_jobs;
create policy "export_jobs update own"
  on public.export_jobs for update
  using (auth.uid() = user_id);

-- ===== supabase/migrations/0052_agent_workflows.sql =====
-- MugteeOS Phase 2 — durable autonomous agent workflow state

create table if not exists public.agent_workflows (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  goal text not null,
  mode text not null default 'autonomous'
    check (mode in ('autonomous', 'manual')),
  status text not null default 'pending'
    check (status in ('pending', 'planning', 'executing', 'completed', 'failed', 'cancelled')),
  plan jsonb,
  task_graph jsonb not null default '[]'::jsonb,
  agent_messages jsonb not null default '[]'::jsonb,
  package jsonb,
  progress integer not null default 0 check (progress >= 0 and progress <= 100),
  error text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists agent_workflows_user_id_idx on public.agent_workflows (user_id);
create index if not exists agent_workflows_status_idx on public.agent_workflows (status);
create index if not exists agent_workflows_user_updated_idx
  on public.agent_workflows (user_id, updated_at desc);

comment on table public.agent_workflows is
  'MugteeOS autonomous agent executions: plan, DAG tasks, agent messages, assembled package.';

alter table public.agent_workflows enable row level security;

drop policy if exists "agent_workflows select own" on public.agent_workflows;
create policy "agent_workflows select own"
  on public.agent_workflows for select
  using (auth.uid() = user_id);

drop policy if exists "agent_workflows insert own" on public.agent_workflows;
create policy "agent_workflows insert own"
  on public.agent_workflows for insert
  with check (auth.uid() = user_id);

drop policy if exists "agent_workflows update own" on public.agent_workflows;
create policy "agent_workflows update own"
  on public.agent_workflows for update
  using (auth.uid() = user_id);

-- ===== supabase/migrations/0052_creator_twin_memory.sql =====
-- MugteeOS Phase 3: Creator Twin & persistent memory (extends 0042, no duplicate tables)

-- Multi-brand memory spaces (e.g. Table Tales)
create table if not exists public.brand_profiles (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users(id) on delete cascade,
  slug          text not null,
  display_name  text not null,
  dna           jsonb not null default '{}'::jsonb,
  preferences   jsonb not null default '{}'::jsonb,
  is_default    boolean not null default false,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  unique (user_id, slug)
);

create index if not exists brand_profiles_user_idx
  on public.brand_profiles (user_id);

alter table public.brand_profiles enable row level security;

drop policy if exists "brand_profiles self all" on public.brand_profiles;
create policy "brand_profiles self all"
  on public.brand_profiles for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

comment on table public.brand_profiles is
  'Per-brand creator memory (Table Tales, etc.) — isolated DNA and prefs';

-- Detected patterns (formats, campaigns, hooks)
create table if not exists public.creator_patterns (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users(id) on delete cascade,
  brand_id      uuid references public.brand_profiles(id) on delete set null,
  pattern_type  text not null,
  label         text not null,
  strength      real not null default 1,
  payload       jsonb not null default '{}'::jsonb,
  last_seen_at  timestamptz not null default now(),
  created_at    timestamptz not null default now(),
  unique (user_id, brand_id, pattern_type, label)
);

create index if not exists creator_patterns_user_type_idx
  on public.creator_patterns (user_id, pattern_type, strength desc);

alter table public.creator_patterns enable row level security;

drop policy if exists "creator_patterns self all" on public.creator_patterns;
create policy "creator_patterns self all"
  on public.creator_patterns for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Explicit feedback signals
create table if not exists public.creator_feedback (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users(id) on delete cascade,
  brand_id      uuid references public.brand_profiles(id) on delete set null,
  project_id    uuid references public.cinematic_projects(id) on delete set null,
  feedback_type text not null,
  aspect        text,
  rating        smallint check (rating is null or (rating >= -1 and rating <= 1)),
  payload       jsonb not null default '{}'::jsonb,
  created_at    timestamptz not null default now()
);

create index if not exists creator_feedback_user_created_idx
  on public.creator_feedback (user_id, created_at desc);

alter table public.creator_feedback enable row level security;

drop policy if exists "creator_feedback self all" on public.creator_feedback;
create policy "creator_feedback self all"
  on public.creator_feedback for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Agent-scoped durable memories (typed: identity, brand, workflow, preference, feedback)
create table if not exists public.agent_memories (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users(id) on delete cascade,
  brand_id      uuid references public.brand_profiles(id) on delete set null,
  memory_type   text not null
    check (memory_type in ('identity', 'brand', 'workflow', 'preference', 'feedback')),
  key           text not null,
  content       text not null,
  embedding     jsonb,
  metadata      jsonb not null default '{}'::jsonb,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  unique (user_id, brand_id, memory_type, key)
);

create index if not exists agent_memories_user_type_idx
  on public.agent_memories (user_id, memory_type);

alter table public.agent_memories enable row level security;

drop policy if exists "agent_memories self all" on public.agent_memories;
create policy "agent_memories self all"
  on public.agent_memories for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Content history linked to cinematic_projects
create table if not exists public.content_history (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users(id) on delete cascade,
  project_id    uuid references public.cinematic_projects(id) on delete set null,
  brand_id      uuid references public.brand_profiles(id) on delete set null,
  content_type  text not null,
  title         text,
  hook          text,
  theme         text,
  platform      text,
  format        text,
  payload       jsonb not null default '{}'::jsonb,
  created_at    timestamptz not null default now()
);

create index if not exists content_history_user_created_idx
  on public.content_history (user_id, created_at desc);
create index if not exists content_history_project_idx
  on public.content_history (project_id);

alter table public.content_history enable row level security;

drop policy if exists "content_history self all" on public.content_history;
create policy "content_history self all"
  on public.content_history for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Embeddings store (jsonb vector — semantic search in app via OpenAI)
create table if not exists public.memory_embeddings (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users(id) on delete cascade,
  brand_id      uuid references public.brand_profiles(id) on delete set null,
  source_type   text not null,
  source_id     text not null,
  text_preview  text not null,
  embedding     jsonb not null,
  metadata      jsonb not null default '{}'::jsonb,
  created_at    timestamptz not null default now(),
  unique (user_id, source_type, source_id)
);

create index if not exists memory_embeddings_user_idx
  on public.memory_embeddings (user_id, source_type);

alter table public.memory_embeddings enable row level security;

drop policy if exists "memory_embeddings self all" on public.memory_embeddings;
create policy "memory_embeddings self all"
  on public.memory_embeddings for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

comment on table public.agent_memories is 'Typed persistent memories for MugteeOS agent retrieval';
comment on table public.content_history is 'Project/campaign content lineage for creator twin';
comment on table public.memory_embeddings is 'OpenAI embedding vectors (jsonb) for semantic recall';

-- ===== supabase/migrations/0053_creative_assets.sql =====
-- MugteeOS Phase 4 — Creative Asset Operating System
-- Universal asset registry + relations + versions (extends project_assets, no duplicate blobs)

-- Extend project_assets for tagging and inline relation hints
alter table public.project_assets
  add column if not exists tags text[] not null default '{}',
  add column if not exists brand_id uuid references public.brand_profiles(id) on delete set null,
  add column if not exists relations jsonb not null default '{}'::jsonb,
  add column if not exists version_root_id uuid,
  add column if not exists updated_at timestamptz not null default now();

create index if not exists project_assets_brand_idx
  on public.project_assets (user_id, brand_id, created_at desc);

comment on column public.project_assets.tags is 'User/AI tags for asset OS search';
comment on column public.project_assets.relations is 'Inline relation hints { parentIds, childIds, relationType }';

-- Universal creative asset index (metadata only — blobs stay in project_assets / storage)
create table if not exists public.creative_assets (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references auth.users(id) on delete cascade,
  type            text not null check (type in (
    'script', 'voiceover', 'storyboard', 'image', 'video', 'campaign',
    'calendar', 'document', 'brand_asset', 'template', 'export'
  )),
  title           text not null default 'Untitled',
  description     text,
  tags            text[] not null default '{}',
  brand_id        uuid references public.brand_profiles(id) on delete set null,
  project_id      uuid references public.cinematic_projects(id) on delete set null,
  source_type     text not null,
  source_id       text not null,
  content_hash    text,
  metadata        jsonb not null default '{}'::jsonb,
  current_version_id uuid,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  unique (user_id, source_type, source_id)
);

create index if not exists creative_assets_user_type_idx
  on public.creative_assets (user_id, type, updated_at desc);
create index if not exists creative_assets_user_brand_idx
  on public.creative_assets (user_id, brand_id, updated_at desc);
create index if not exists creative_assets_project_idx
  on public.creative_assets (project_id, updated_at desc);
create index if not exists creative_assets_tags_gin
  on public.creative_assets using gin (tags);
create index if not exists creative_assets_hash_idx
  on public.creative_assets (user_id, content_hash);

alter table public.creative_assets enable row level security;

drop policy if exists "creative_assets self all" on public.creative_assets;
create policy "creative_assets self all"
  on public.creative_assets for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Campaign → Script → Storyboard → Voice → Thumbnail graph
create table if not exists public.asset_relations (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references auth.users(id) on delete cascade,
  parent_id       uuid not null references public.creative_assets(id) on delete cascade,
  child_id        uuid not null references public.creative_assets(id) on delete cascade,
  relation_type   text not null check (relation_type in (
    'campaign_contains', 'script_for', 'storyboard_from', 'voice_for',
    'thumbnail_for', 'export_of', 'derived_from', 'related'
  )),
  metadata        jsonb not null default '{}'::jsonb,
  created_at      timestamptz not null default now(),
  unique (user_id, parent_id, child_id, relation_type)
);

create index if not exists asset_relations_parent_idx
  on public.asset_relations (parent_id);
create index if not exists asset_relations_child_idx
  on public.asset_relations (child_id);

alter table public.asset_relations enable row level security;

drop policy if exists "asset_relations self all" on public.asset_relations;
create policy "asset_relations self all"
  on public.asset_relations for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Version chain: original → edited → regenerated → published
create table if not exists public.asset_versions (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references auth.users(id) on delete cascade,
  asset_id        uuid not null references public.creative_assets(id) on delete cascade,
  version_kind    text not null check (version_kind in (
    'original', 'edited', 'regenerated', 'published'
  )),
  label           text,
  snapshot        jsonb not null default '{}'::jsonb,
  created_at      timestamptz not null default now()
);

create index if not exists asset_versions_asset_idx
  on public.asset_versions (asset_id, created_at desc);

alter table public.asset_versions enable row level security;

drop policy if exists "asset_versions self all" on public.asset_versions;
create policy "asset_versions self all"
  on public.asset_versions for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

alter table public.creative_assets
  drop constraint if exists creative_assets_current_version_fk;
alter table public.creative_assets
  add constraint creative_assets_current_version_fk
  foreign key (current_version_id) references public.asset_versions(id) on delete set null;

comment on table public.creative_assets is 'MugteeOS universal asset index — search, relations, versions';
comment on table public.asset_relations is 'Creative asset dependency graph';
comment on table public.asset_versions is 'Asset version chain snapshots';

-- ===== supabase/migrations/0054_ecosystem_platform.sql =====
-- MugteeOS Phase 5 — Ecosystem platform (integrations, marketplace, workspaces, publish, automation)
-- Apply after 0053_creative_assets.sql (and any 0052_* migrations in your environment).

-- ============ TEAM WORKSPACES ============
create table if not exists public.ecosystem_workspaces (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  owner_id uuid not null references auth.users(id) on delete cascade,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.ecosystem_workspace_members (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.ecosystem_workspaces(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('owner', 'admin', 'editor', 'viewer')),
  created_at timestamptz not null default now(),
  unique (workspace_id, user_id)
);

create index if not exists ecosystem_workspace_members_user_idx
  on public.ecosystem_workspace_members (user_id);

-- ============ USER INTEGRATIONS ============
create table if not exists public.user_integrations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  workspace_id uuid references public.ecosystem_workspaces(id) on delete cascade,
  provider text not null,
  status text not null default 'disconnected' check (status in ('connected', 'disconnected', 'error', 'pending')),
  tokens_encrypted jsonb not null default '{}'::jsonb,
  metadata jsonb not null default '{}'::jsonb,
  last_health_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, provider)
);

create index if not exists user_integrations_user_provider_idx
  on public.user_integrations (user_id, provider);

-- ============ MARKETPLACE ============
create table if not exists public.marketplace_agents (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text,
  category text not null default 'general',
  pricing_model text not null default 'free' check (pricing_model in ('free', 'paid', 'subscription')),
  price_cents int not null default 0,
  revenue_share_percent numeric(5,2) not null default 0,
  manifest jsonb not null default '{}'::jsonb,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.agent_installs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  workspace_id uuid references public.ecosystem_workspaces(id) on delete set null,
  agent_slug text not null references public.marketplace_agents(slug) on delete cascade,
  status text not null default 'active' check (status in ('active', 'disabled', 'uninstalled')),
  installed_at timestamptz not null default now(),
  unique (user_id, agent_slug)
);

create table if not exists public.agent_permissions (
  id uuid primary key default gen_random_uuid(),
  install_id uuid not null references public.agent_installs(id) on delete cascade,
  permission text not null,
  granted boolean not null default false,
  unique (install_id, permission)
);

create table if not exists public.agent_ratings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  agent_slug text not null references public.marketplace_agents(slug) on delete cascade,
  rating int not null check (rating >= 1 and rating <= 5),
  review text,
  created_at timestamptz not null default now(),
  unique (user_id, agent_slug)
);

-- ============ PUBLISH SCHEDULES ============
create table if not exists public.publish_schedules (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  workspace_id uuid references public.ecosystem_workspaces(id) on delete set null,
  platform text not null,
  content_ref jsonb not null default '{}'::jsonb,
  caption text,
  scheduled_at timestamptz not null,
  status text not null default 'scheduled' check (status in ('scheduled', 'published', 'failed', 'cancelled')),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists publish_schedules_user_scheduled_idx
  on public.publish_schedules (user_id, scheduled_at);

-- ============ AUTOMATION ============
create table if not exists public.automation_rules (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  workspace_id uuid references public.ecosystem_workspaces(id) on delete cascade,
  name text not null,
  trigger_event text not null,
  condition jsonb not null default '{}'::jsonb,
  action jsonb not null default '{}'::jsonb,
  enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.webhook_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  url text not null,
  events text[] not null default '{}',
  secret text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- Seed marketplace agents
insert into public.marketplace_agents (slug, name, description, category, pricing_model, manifest)
values
  ('restaurant-agent', 'Restaurant Agent', 'Menus, promos, and local reel campaigns for restaurants.', 'hospitality', 'free', '{"tools":["generateScript","generateCaption"]}'::jsonb),
  ('brand-strategist', 'Brand Strategist', 'Campaign angles aligned with creator memory.', 'strategy', 'free', '{"tools":["searchMemory","generateCalendar"]}'::jsonb),
  ('publish-coordinator', 'Publish Coordinator', 'Schedule and caption across social platforms.', 'publishing', 'subscription', '{"tools":["schedulePublish","connectIntegration"]}'::jsonb)
on conflict (slug) do nothing;

-- ============ RLS ============
alter table public.ecosystem_workspaces enable row level security;
alter table public.ecosystem_workspace_members enable row level security;
alter table public.user_integrations enable row level security;
alter table public.marketplace_agents enable row level security;
alter table public.agent_installs enable row level security;
alter table public.agent_permissions enable row level security;
alter table public.agent_ratings enable row level security;
alter table public.publish_schedules enable row level security;
alter table public.automation_rules enable row level security;
alter table public.webhook_subscriptions enable row level security;

-- Workspaces: owner or member
do $$ begin
  begin create policy "ecosystem_ws_select" on public.ecosystem_workspaces for select to authenticated
    using (
      owner_id = auth.uid()
      or exists (
        select 1 from public.ecosystem_workspace_members m
        where m.workspace_id = id and m.user_id = auth.uid()
      )
    ); exception when duplicate_object then null; end;
  begin create policy "ecosystem_ws_insert" on public.ecosystem_workspaces for insert to authenticated
    with check (owner_id = auth.uid()); exception when duplicate_object then null; end;
  begin create policy "ecosystem_ws_update" on public.ecosystem_workspaces for update to authenticated
    using (owner_id = auth.uid()) with check (owner_id = auth.uid()); exception when duplicate_object then null; end;
end $$;

do $$ begin
  begin create policy "ecosystem_ws_members_select" on public.ecosystem_workspace_members for select to authenticated
    using (
      user_id = auth.uid()
      or exists (
        select 1 from public.ecosystem_workspaces w
        where w.id = workspace_id and w.owner_id = auth.uid()
      )
    ); exception when duplicate_object then null; end;
  begin create policy "ecosystem_ws_members_insert" on public.ecosystem_workspace_members for insert to authenticated
    with check (
      exists (
        select 1 from public.ecosystem_workspaces w
        where w.id = workspace_id and w.owner_id = auth.uid()
      )
    ); exception when duplicate_object then null; end;
end $$;

do $$ begin
  begin create policy "user_integrations_owner" on public.user_integrations for all to authenticated
    using (user_id = auth.uid()) with check (user_id = auth.uid()); exception when duplicate_object then null; end;
end $$;

do $$ begin
  begin create policy "marketplace_agents_read" on public.marketplace_agents for select to authenticated
    using (is_published = true); exception when duplicate_object then null; end;
end $$;

do $$ begin
  begin create policy "agent_installs_owner" on public.agent_installs for all to authenticated
    using (user_id = auth.uid()) with check (user_id = auth.uid()); exception when duplicate_object then null; end;
end $$;

do $$ begin
  begin create policy "agent_permissions_via_install" on public.agent_permissions for all to authenticated
    using (
      exists (
        select 1 from public.agent_installs i
        where i.id = install_id and i.user_id = auth.uid()
      )
    )
    with check (
      exists (
        select 1 from public.agent_installs i
        where i.id = install_id and i.user_id = auth.uid()
      )
    ); exception when duplicate_object then null; end;
end $$;

do $$ begin
  begin create policy "agent_ratings_owner" on public.agent_ratings for all to authenticated
    using (user_id = auth.uid()) with check (user_id = auth.uid()); exception when duplicate_object then null; end;
end $$;

do $$ begin
  begin create policy "publish_schedules_owner" on public.publish_schedules for all to authenticated
    using (user_id = auth.uid()) with check (user_id = auth.uid()); exception when duplicate_object then null; end;
end $$;

do $$ begin
  begin create policy "automation_rules_owner" on public.automation_rules for all to authenticated
    using (user_id = auth.uid()) with check (user_id = auth.uid()); exception when duplicate_object then null; end;
end $$;

do $$ begin
  begin create policy "webhook_subscriptions_owner" on public.webhook_subscriptions for all to authenticated
    using (user_id = auth.uid()) with check (user_id = auth.uid()); exception when duplicate_object then null; end;
end $$;

-- ===== supabase/migrations/0055_business_operating_system.sql =====
-- MugteeOS Phase 6 — Business Operating System (apply after 0054_ecosystem_platform.sql)

-- ============ BUSINESS TWIN ============
create table if not exists public.business_twins (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users(id) on delete cascade,
  brand_id      uuid references public.brand_profiles(id) on delete set null,
  workspace_id  uuid references public.ecosystem_workspaces(id) on delete set null,
  display_name  text not null default 'My Business',
  model         jsonb not null default '{}'::jsonb,
  metrics       jsonb not null default '{}'::jsonb,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  unique (user_id, brand_id)
);

create index if not exists business_twins_user_idx on public.business_twins (user_id);

alter table public.business_twins enable row level security;

drop policy if exists "business_twins self all" on public.business_twins;
create policy "business_twins self all"
  on public.business_twins for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ============ GOALS ============
create table if not exists public.business_goals (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references auth.users(id) on delete cascade,
  brand_id        uuid references public.brand_profiles(id) on delete set null,
  metric_type     text not null check (
    metric_type in ('followers', 'clients', 'revenue_inr', 'reservations')
  ),
  title           text not null,
  target_value    numeric not null default 0,
  current_value   numeric not null default 0,
  milestones      jsonb not null default '[]'::jsonb,
  status          text not null default 'active' check (status in ('active', 'paused', 'completed', 'archived')),
  deadline        date,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create index if not exists business_goals_user_status_idx
  on public.business_goals (user_id, status);

alter table public.business_goals enable row level security;

drop policy if exists "business_goals self all" on public.business_goals;
create policy "business_goals self all"
  on public.business_goals for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ============ AUDIENCE SEGMENTS ============
create table if not exists public.audience_segments (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references auth.users(id) on delete cascade,
  brand_id        uuid references public.brand_profiles(id) on delete set null,
  name            text not null,
  funnel_stage    text not null default 'awareness' check (
    funnel_stage in ('awareness', 'consideration', 'conversion', 'retention')
  ),
  size_estimate   int not null default 0,
  attributes      jsonb not null default '{}'::jsonb,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create index if not exists audience_segments_user_idx on public.audience_segments (user_id);

alter table public.audience_segments enable row level security;

drop policy if exists "audience_segments self all" on public.audience_segments;
create policy "audience_segments self all"
  on public.audience_segments for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ============ LEADS ============
create table if not exists public.business_leads (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null references auth.users(id) on delete cascade,
  brand_id          uuid references public.brand_profiles(id) on delete set null,
  source_content_id uuid references public.creative_assets(id) on delete set null,
  project_id        uuid references public.cinematic_projects(id) on delete set null,
  funnel_stage      text not null default 'awareness' check (
    funnel_stage in ('awareness', 'consideration', 'conversion', 'retention')
  ),
  score             int not null default 0 check (score >= 0 and score <= 100),
  status            text not null default 'new' check (
    status in ('new', 'nurturing', 'qualified', 'won', 'lost')
  ),
  contact           jsonb not null default '{}'::jsonb,
  metadata          jsonb not null default '{}'::jsonb,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create index if not exists business_leads_user_status_idx
  on public.business_leads (user_id, status, score desc);

alter table public.business_leads enable row level security;

drop policy if exists "business_leads self all" on public.business_leads;
create policy "business_leads self all"
  on public.business_leads for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ============ BUSINESS REVENUE (distinct from 0031 SaaS validation revenue_events) ============
create table if not exists public.business_revenue_events (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users(id) on delete cascade,
  brand_id      uuid references public.brand_profiles(id) on delete set null,
  lead_id       uuid references public.business_leads(id) on delete set null,
  amount_inr    numeric not null default 0,
  event_type    text not null check (
    event_type in ('sale', 'booking', 'subscription', 'tip', 'other')
  ),
  description   text,
  metadata      jsonb not null default '{}'::jsonb,
  occurred_at   timestamptz not null default now(),
  created_at    timestamptz not null default now()
);

create index if not exists business_revenue_events_user_occurred_idx
  on public.business_revenue_events (user_id, occurred_at desc);

alter table public.business_revenue_events enable row level security;

drop policy if exists "business_revenue_events self all" on public.business_revenue_events;
create policy "business_revenue_events self all"
  on public.business_revenue_events for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ============ GROWTH METRICS ============
create table if not exists public.growth_metrics (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users(id) on delete cascade,
  brand_id      uuid references public.brand_profiles(id) on delete set null,
  metric_key    text not null,
  value         numeric not null default 0,
  period_start  date not null,
  period_end    date not null,
  metadata      jsonb not null default '{}'::jsonb,
  created_at    timestamptz not null default now(),
  unique (user_id, brand_id, metric_key, period_start, period_end)
);

create index if not exists growth_metrics_user_key_idx
  on public.growth_metrics (user_id, metric_key, period_end desc);

alter table public.growth_metrics enable row level security;

drop policy if exists "growth_metrics self all" on public.growth_metrics;
create policy "growth_metrics self all"
  on public.growth_metrics for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ============ INSIGHTS ============
create table if not exists public.business_insights (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users(id) on delete cascade,
  brand_id      uuid references public.brand_profiles(id) on delete set null,
  insight_type  text not null check (
    insight_type in ('weekly_report', 'worked', 'failed', 'opportunity', 'decision')
  ),
  week_of       date,
  payload       jsonb not null default '{}'::jsonb,
  created_at    timestamptz not null default now()
);

create index if not exists business_insights_user_week_idx
  on public.business_insights (user_id, week_of desc nulls last);

alter table public.business_insights enable row level security;

drop policy if exists "business_insights self all" on public.business_insights;
create policy "business_insights self all"
  on public.business_insights for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ============ CONTENT OUTCOMES (content → engagement → lead → customer → revenue) ============
create table if not exists public.content_outcomes (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null references auth.users(id) on delete cascade,
  brand_id          uuid references public.brand_profiles(id) on delete set null,
  content_asset_id  uuid references public.creative_assets(id) on delete set null,
  project_id        uuid references public.cinematic_projects(id) on delete set null,
  funnel_stage      text not null default 'awareness' check (
    funnel_stage in ('awareness', 'consideration', 'conversion', 'retention')
  ),
  engagement_score  numeric not null default 0,
  lead_id           uuid references public.business_leads(id) on delete set null,
  revenue_event_id  uuid references public.business_revenue_events(id) on delete set null,
  metadata          jsonb not null default '{}'::jsonb,
  recorded_at       timestamptz not null default now(),
  created_at        timestamptz not null default now()
);

create index if not exists content_outcomes_user_recorded_idx
  on public.content_outcomes (user_id, recorded_at desc);

alter table public.content_outcomes enable row level security;

drop policy if exists "content_outcomes self all" on public.content_outcomes;
create policy "content_outcomes self all"
  on public.content_outcomes for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

comment on table public.business_twins is 'MugteeOS Phase 6 — per-user/brand business twin (offers, campaigns, clients snapshot)';
comment on table public.business_revenue_events is 'Creator business revenue in INR — not SaaS pricing validation (revenue_events)';

-- ===== supabase/migrations/0056_director_mode_studio.sql =====
-- Hollywood AI Studio — Director Mode multi-stage workspace (owner-only via cinematic_projects RLS join).

create table if not exists public.story_directions (
  id                    uuid primary key default gen_random_uuid(),
  project_id            uuid not null references public.cinematic_projects(id) on delete cascade,
  user_id               uuid not null references auth.users(id) on delete cascade,
  topic                 text not null default '',
  options               jsonb not null default '[]'::jsonb,
  selected_id           text,
  active_story_direction jsonb,
  updated_at            timestamptz not null default now(),
  created_at            timestamptz not null default now(),
  unique (project_id)
);

create table if not exists public.director_treatments (
  id          uuid primary key default gen_random_uuid(),
  project_id  uuid not null references public.cinematic_projects(id) on delete cascade,
  user_id     uuid not null references auth.users(id) on delete cascade,
  payload     jsonb not null default '{}'::jsonb,
  updated_at  timestamptz not null default now(),
  created_at  timestamptz not null default now(),
  unique (project_id)
);

create table if not exists public.character_bibles (
  id          uuid primary key default gen_random_uuid(),
  project_id  uuid not null references public.cinematic_projects(id) on delete cascade,
  user_id     uuid not null references auth.users(id) on delete cascade,
  payload     jsonb not null default '{}'::jsonb,
  updated_at  timestamptz not null default now(),
  created_at  timestamptz not null default now(),
  unique (project_id)
);

create table if not exists public.camera_profiles (
  id          uuid primary key default gen_random_uuid(),
  project_id  uuid not null references public.cinematic_projects(id) on delete cascade,
  user_id     uuid not null references auth.users(id) on delete cascade,
  camera_language jsonb not null default '{}'::jsonb,
  updated_at  timestamptz not null default now(),
  created_at  timestamptz not null default now(),
  unique (project_id)
);

create table if not exists public.voice_profiles (
  id          uuid primary key default gen_random_uuid(),
  project_id  uuid not null references public.cinematic_projects(id) on delete cascade,
  user_id     uuid not null references auth.users(id) on delete cascade,
  payload     jsonb not null default '{}'::jsonb,
  updated_at  timestamptz not null default now(),
  created_at  timestamptz not null default now(),
  unique (project_id)
);

create table if not exists public.music_profiles (
  id          uuid primary key default gen_random_uuid(),
  project_id  uuid not null references public.cinematic_projects(id) on delete cascade,
  user_id     uuid not null references auth.users(id) on delete cascade,
  payload     jsonb not null default '{}'::jsonb,
  updated_at  timestamptz not null default now(),
  created_at  timestamptz not null default now(),
  unique (project_id)
);

create table if not exists public.motion_plans (
  id          uuid primary key default gen_random_uuid(),
  project_id  uuid not null references public.cinematic_projects(id) on delete cascade,
  user_id     uuid not null references auth.users(id) on delete cascade,
  payload     jsonb not null default '{}'::jsonb,
  updated_at  timestamptz not null default now(),
  created_at  timestamptz not null default now(),
  unique (project_id)
);

create table if not exists public.director_project_state (
  id                uuid primary key default gen_random_uuid(),
  project_id        uuid not null references public.cinematic_projects(id) on delete cascade,
  user_id           uuid not null references auth.users(id) on delete cascade,
  director_approved boolean not null default false,
  stage_progress    jsonb not null default '{}'::jsonb,
  blueprint_locked  boolean not null default false,
  storyboard_plan   jsonb,
  blueprint         jsonb,
  updated_at        timestamptz not null default now(),
  created_at        timestamptz not null default now(),
  unique (project_id)
);

create index if not exists story_directions_user_idx on public.story_directions (user_id, updated_at desc);
create index if not exists director_project_state_user_idx on public.director_project_state (user_id, updated_at desc);

-- RLS: owner via cinematic_projects
alter table public.story_directions enable row level security;
alter table public.director_treatments enable row level security;
alter table public.character_bibles enable row level security;
alter table public.camera_profiles enable row level security;
alter table public.voice_profiles enable row level security;
alter table public.music_profiles enable row level security;
alter table public.motion_plans enable row level security;
alter table public.director_project_state enable row level security;

do $$
declare
  t text;
begin
  foreach t in array array[
    'story_directions',
    'director_treatments',
    'character_bibles',
    'camera_profiles',
    'voice_profiles',
    'music_profiles',
    'motion_plans',
    'director_project_state'
  ]
  loop
    execute format('drop policy if exists "%s owner read" on public.%I', t, t);
    execute format(
      'create policy "%s owner read" on public.%I for select using (
        exists (select 1 from public.cinematic_projects p where p.id = project_id and p.user_id = auth.uid())
      )', t, t
    );
    execute format('drop policy if exists "%s owner insert" on public.%I', t, t);
    execute format(
      'create policy "%s owner insert" on public.%I for insert with check (
        auth.uid() = user_id and exists (select 1 from public.cinematic_projects p where p.id = project_id and p.user_id = auth.uid())
      )', t, t
    );
    execute format('drop policy if exists "%s owner update" on public.%I', t, t);
    execute format(
      'create policy "%s owner update" on public.%I for update using (
        exists (select 1 from public.cinematic_projects p where p.id = project_id and p.user_id = auth.uid())
      ) with check (
        auth.uid() = user_id and exists (select 1 from public.cinematic_projects p where p.id = project_id and p.user_id = auth.uid())
      )', t, t
    );
    execute format('drop policy if exists "%s owner delete" on public.%I', t, t);
    execute format(
      'create policy "%s owner delete" on public.%I for delete using (
        exists (select 1 from public.cinematic_projects p where p.id = project_id and p.user_id = auth.uid())
      )', t, t
    );
  end loop;
end $$;

comment on table public.story_directions is 'Director Studio — 3 story angle options + active selection per project';
comment on table public.director_project_state is 'Director Studio — approval, stage progress, blueprint lock';

-- ===== supabase/migrations/0057_story_frameworks.sql =====
-- Director Mode V3 — Story Framework selection + virlo-ready score columns.

create table if not exists public.story_frameworks (
  id                  uuid primary key default gen_random_uuid(),
  project_id          uuid not null references public.cinematic_projects(id) on delete cascade,
  user_id             uuid not null references auth.users(id) on delete cascade,
  framework_name      text not null,
  core_emotion        text not null default '',
  audience_desire     text not null default '',
  narrative_tension   text not null default '',
  curiosity_gap       text not null default '',
  transformation      text not null default '',
  confidence_score    integer not null default 0,
  virality_score      integer,
  retention_score     integer,
  shareability_score  integer,
  saveability_score   integer,
  is_active           boolean not null default false,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

create index if not exists story_frameworks_project_idx on public.story_frameworks (project_id, updated_at desc);
create index if not exists story_frameworks_user_idx on public.story_frameworks (user_id, updated_at desc);

alter table public.director_project_state
  add column if not exists story_director_package jsonb,
  add column if not exists framework_recommendations jsonb not null default '[]'::jsonb,
  add column if not exists active_framework_id uuid references public.story_frameworks(id) on delete set null,
  add column if not exists framework_analysis jsonb;

alter table public.story_frameworks enable row level security;

do $$
begin
  execute 'drop policy if exists "story_frameworks owner read" on public.story_frameworks';
  execute 'create policy "story_frameworks owner read" on public.story_frameworks for select using (
    exists (select 1 from public.cinematic_projects p where p.id = project_id and p.user_id = auth.uid())
  )';
  execute 'drop policy if exists "story_frameworks owner insert" on public.story_frameworks';
  execute 'create policy "story_frameworks owner insert" on public.story_frameworks for insert with check (
    auth.uid() = user_id and exists (select 1 from public.cinematic_projects p where p.id = project_id and p.user_id = auth.uid())
  )';
  execute 'drop policy if exists "story_frameworks owner update" on public.story_frameworks';
  execute 'create policy "story_frameworks owner update" on public.story_frameworks for update using (
    exists (select 1 from public.cinematic_projects p where p.id = project_id and p.user_id = auth.uid())
  ) with check (
    auth.uid() = user_id and exists (select 1 from public.cinematic_projects p where p.id = project_id and p.user_id = auth.uid())
  )';
  execute 'drop policy if exists "story_frameworks owner delete" on public.story_frameworks';
  execute 'create policy "story_frameworks owner delete" on public.story_frameworks for delete using (
    exists (select 1 from public.cinematic_projects p where p.id = project_id and p.user_id = auth.uid())
  )';
end $$;

comment on table public.story_frameworks is 'Director Studio V3 — narrative framework recommendations and active selection per project';

-- ===== supabase/migrations/0058_scene_videos.sql =====
-- Director Mode — per-scene image-to-video jobs (owner-only via cinematic_projects RLS join).

create table if not exists public.scene_videos (
  id                uuid primary key default gen_random_uuid(),
  project_id        uuid not null references public.cinematic_projects(id) on delete cascade,
  scene_id          text not null,
  user_id           uuid not null references auth.users(id) on delete cascade,
  provider          text not null default 'replicate',
  status            text not null default 'queued'
    check (status in ('queued', 'generating', 'completed', 'failed')),
  video_url         text,
  error_message     text,
  motion_plan       jsonb,
  source_image_url  text,
  provider_job_id   text,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  unique (project_id, scene_id)
);

create index if not exists scene_videos_project_idx on public.scene_videos (project_id, updated_at desc);
create index if not exists scene_videos_user_idx on public.scene_videos (user_id, updated_at desc);

alter table public.scene_videos enable row level security;

drop policy if exists "scene_videos owner read" on public.scene_videos;
create policy "scene_videos owner read" on public.scene_videos for select using (
  exists (select 1 from public.cinematic_projects p where p.id = project_id and p.user_id = auth.uid())
);

drop policy if exists "scene_videos owner insert" on public.scene_videos;
create policy "scene_videos owner insert" on public.scene_videos for insert with check (
  auth.uid() = user_id
  and exists (select 1 from public.cinematic_projects p where p.id = project_id and p.user_id = auth.uid())
);

drop policy if exists "scene_videos owner update" on public.scene_videos;
create policy "scene_videos owner update" on public.scene_videos for update using (
  exists (select 1 from public.cinematic_projects p where p.id = project_id and p.user_id = auth.uid())
) with check (
  auth.uid() = user_id
  and exists (select 1 from public.cinematic_projects p where p.id = project_id and p.user_id = auth.uid())
);

drop policy if exists "scene_videos owner delete" on public.scene_videos;
create policy "scene_videos owner delete" on public.scene_videos for delete using (
  exists (select 1 from public.cinematic_projects p where p.id = project_id and p.user_id = auth.uid())
);

comment on table public.scene_videos is 'Director Mode — image-to-video scene clips per project scene';

-- ===== supabase/migrations/0059_creator_memories.sql =====
-- Director Memory Engine (Mugtee V4) — per-user director-specific creative aggregates

create table if not exists public.creator_memories (
  id                  uuid primary key default gen_random_uuid(),
  user_id             uuid not null unique references auth.users(id) on delete cascade,
  story_memory        jsonb not null default '{}'::jsonb,
  visual_memory       jsonb not null default '{}'::jsonb,
  voice_memory        jsonb not null default '{}'::jsonb,
  motion_memory       jsonb not null default '{}'::jsonb,
  creator_preferences jsonb not null default '{}'::jsonb,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

create index if not exists creator_memories_user_idx
  on public.creator_memories (user_id);

alter table public.creator_memories enable row level security;

drop policy if exists "creator_memories self all" on public.creator_memories;
create policy "creator_memories self all"
  on public.creator_memories for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

comment on table public.creator_memories is
  'Director Mode aggregate memory — story, visual, voice, motion, and creator preferences learned from completed projects';

-- ===== supabase/migrations/0060_producer_reports.sql =====
-- AI Producer System (Mugtee V5) — executive producer review before production

create table if not exists public.producer_reports (
  id                      uuid primary key default gen_random_uuid(),
  project_id              uuid not null references public.cinematic_projects(id) on delete cascade,
  user_id                 uuid not null references auth.users(id) on delete cascade,
  story_score             int not null default 0 check (story_score between 0 and 100),
  audience_score          int not null default 0 check (audience_score between 0 and 100),
  emotion_score           int not null default 0 check (emotion_score between 0 and 100),
  visual_score            int not null default 0 check (visual_score between 0 and 100),
  retention_score         int not null default 0 check (retention_score between 0 and 100),
  shareability_score      int not null default 0 check (shareability_score between 0 and 100),
  cinematic_score         int not null default 0 check (cinematic_score between 0 and 100),
  curiosity_score         int not null default 0 check (curiosity_score between 0 and 100),
  story_readiness_score   int not null default 0 check (story_readiness_score between 0 and 100),
  production_ready        boolean not null default false,
  recommendations         jsonb not null default '{}'::jsonb,
  producer_memory         jsonb not null default '{"acceptedSuggestionIds":[],"rejectedSuggestionIds":[]}'::jsonb,
  created_at              timestamptz not null default now(),
  updated_at              timestamptz not null default now(),
  unique (project_id)
);

create index if not exists producer_reports_project_idx
  on public.producer_reports (project_id);

create index if not exists producer_reports_user_idx
  on public.producer_reports (user_id);

alter table public.producer_reports enable row level security;

drop policy if exists "producer_reports self all" on public.producer_reports;
create policy "producer_reports self all"
  on public.producer_reports for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Track user approval of producer review in director project state
alter table public.director_project_state
  add column if not exists producer_approved boolean not null default false;

-- Aggregate producer feedback into creator memories
alter table public.creator_memories
  add column if not exists producer_memory jsonb not null default '{"acceptedSuggestionIds":[],"rejectedSuggestionIds":[]}'::jsonb;

comment on table public.producer_reports is
  'AI Producer executive review — strategic feedback on creative decisions before production (Director Mode V5)';

-- ===== supabase/migrations/0061_creator_intelligence_graph.sql =====
-- Creator Intelligence Graph (Mugtee V6) — unified director-mode creator intelligence layer

create table if not exists public.creator_intelligence_graph (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null unique references auth.users(id) on delete cascade,
  graph_data  jsonb not null default '{}'::jsonb,
  insights    jsonb not null default '[]'::jsonb,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists creator_intelligence_graph_user_idx
  on public.creator_intelligence_graph (user_id);

alter table public.creator_intelligence_graph enable row level security;

drop policy if exists "creator_intelligence_graph self all" on public.creator_intelligence_graph;
create policy "creator_intelligence_graph self all"
  on public.creator_intelligence_graph for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

comment on table public.creator_intelligence_graph is
  'Director Mode V6 — unified creator intelligence graph merging memory, producer reports, frameworks, and DNA';

-- ===== supabase/migrations/0062_viral_patterns.sql =====
-- Virlo Intelligence Layer (Mugtee V7) — external market intelligence for Director Mode

create table if not exists public.viral_patterns (
  id                    uuid primary key default gen_random_uuid(),
  platform              text not null,
  topic                 text not null,
  framework             text not null,
  hook_type             text,
  emotion               text,
  curiosity_trigger     text,
  retention_strategy    text,
  shareability_score    int not null default 0 check (shareability_score between 0 and 100),
  saveability_score     int not null default 0 check (saveability_score between 0 and 100),
  virality_score        int not null default 0 check (virality_score between 0 and 100),
  story_quality_score   int not null default 0 check (story_quality_score between 0 and 100),
  framework_confidence  int not null default 0 check (framework_confidence between 0 and 100),
  source_url            text,
  raw_analysis          jsonb not null default '{}'::jsonb,
  created_at            timestamptz not null default now()
);

create index if not exists viral_patterns_platform_idx on public.viral_patterns (platform);
create index if not exists viral_patterns_framework_idx on public.viral_patterns (framework);
create index if not exists viral_patterns_virality_idx on public.viral_patterns (virality_score desc);
create index if not exists viral_patterns_created_idx on public.viral_patterns (created_at desc);

alter table public.viral_patterns enable row level security;

drop policy if exists "viral_patterns read authenticated" on public.viral_patterns;
create policy "viral_patterns read authenticated"
  on public.viral_patterns for select
  to authenticated
  using (true);

comment on table public.viral_patterns is
  'Virlo V7 — seeded viral pattern intelligence readable by authenticated users; inserts via service role';

-- Optional aggregated market snapshot cache on creator intelligence graph
alter table public.creator_intelligence_graph
  add column if not exists virlo_market_snapshots jsonb not null default '{}'::jsonb;

comment on column public.creator_intelligence_graph.virlo_market_snapshots is
  'Cached Virlo market trend snapshots keyed by platform';

-- Dev seed data (migration runner bypasses RLS)
insert into public.viral_patterns (
  platform, topic, framework, hook_type, emotion, curiosity_trigger,
  retention_strategy, shareability_score, saveability_score, virality_score,
  story_quality_score, framework_confidence, source_url, raw_analysis
) values
  ('tiktok', 'morning routine productivity', 'routine-rewrite', 'contrarian', 'inspiration',
   'What if your morning routine is sabotaging your focus?', 'pattern interrupt at 0:08 + open loop payoff',
   82, 74, 88, 79, 91, null, '{"trend":"working_now","niche":"productivity"}'::jsonb),
  ('tiktok', 'psychology myths debunked', 'belief-shift', 'curiosity', 'surprise',
   'Everyone believes this — neuroscience says otherwise', 'stack 3 proofs then belief flip at 0:22',
   79, 68, 85, 81, 89, null, '{"trend":"working_now","niche":"psychology"}'::jsonb),
  ('instagram', 'fitness transformation', 'transformation-story', 'story', 'inspiration',
   'I was stuck for 2 years until I changed one habit', 'before/after contrast + mid-video struggle beat',
   76, 71, 83, 77, 86, null, '{"trend":"working_now","niche":"fitness"}'::jsonb),
  ('youtube-shorts', 'failed startup lessons', 'failure-to-wisdom', 'warning', 'empathy',
   'I lost $40k — here is the lesson nobody tells founders', 'confession hook + cost escalation + wisdom drop',
   81, 77, 84, 82, 88, null, '{"trend":"working_now","niche":"business"}'::jsonb),
  ('youtube-shorts', '30-day experiment results', 'experiment-story', 'number', 'curiosity',
   'I tried X for 30 days — the data surprised me', 'daily counter + results reveal at 0:35',
   78, 72, 86, 80, 87, null, '{"trend":"emerging","niche":"self-improvement"}'::jsonb),
  ('tiktok', 'unpopular finance opinion', 'contrarian-reveal', 'contrarian', 'surprise',
   'Stop doing what every finance guru recommends', 'norm setup → contrarian flip → proof',
   84, 69, 87, 78, 90, null, '{"trend":"working_now","niche":"finance"}'::jsonb),
  ('instagram', 'creator behind the scenes', 'creator-spotlight', 'story', 'curiosity',
   'How I actually made this viral video (full process)', 'process reveal + tool stack + outcome',
   73, 65, 79, 76, 84, null, '{"trend":"emerging","niche":"creator-economy"}'::jsonb),
  ('x', 'hot take thread hook', 'contrarian-reveal', 'contrarian', 'anger',
   'Unpopular opinion: the default advice is wrong', 'thread-style escalation with receipts',
   80, 58, 82, 74, 85, null, '{"trend":"working_now","niche":"thought-leadership"}'::jsonb),
  ('linkedin', 'career pivot story', 'transformation-story', 'story', 'inspiration',
   'I quit my VP role — here is what happened next', 'status drop + vulnerability + new identity',
   71, 76, 78, 80, 83, null, '{"trend":"emerging","niche":"career"}'::jsonb),
  ('tiktok', 'day in my life vlog', 'creator-spotlight', 'story', 'curiosity',
   'A realistic day building content full-time', 'routine montage + one unexpected conflict',
   62, 55, 68, 65, 72, null, '{"trend":"oversaturated","niche":"lifestyle"}'::jsonb),
  ('instagram', 'generic motivation quotes', 'belief-shift', 'question', 'inspiration',
   'Are you living your best life?', 'text-on-screen + stock b-roll',
   45, 38, 52, 48, 55, null, '{"trend":"fading","niche":"motivation"}'::jsonb),
  ('youtube-shorts', 'listicle top 10 tips', 'routine-rewrite', 'number', 'curiosity',
   '10 habits that changed my life', 'rapid list without narrative arc',
   58, 52, 61, 54, 60, null, '{"trend":"oversaturated","niche":"self-help"}'::jsonb),
  ('tiktok', 'AI tools roundup', 'experiment-story', 'number', 'surprise',
   'I tested 5 AI tools so you do not have to', 'comparison matrix + winner reveal',
   77, 70, 84, 75, 86, null, '{"trend":"working_now","niche":"tech"}'::jsonb),
  ('linkedin', 'leadership failure story', 'failure-to-wisdom', 'warning', 'empathy',
   'The worst decision I made as a manager', 'stakes + mistake + reframed leadership principle',
   74, 78, 76, 83, 87, null, '{"trend":"emerging","niche":"leadership"}'::jsonb),
  ('instagram', 'myth vs fact skincare', 'belief-shift', 'curiosity', 'surprise',
   'Dermatologists hate this myth — here is the truth', 'myth dramatization + expert framing',
   75, 73, 80, 78, 85, null, '{"trend":"working_now","niche":"beauty"}'::jsonb);

-- ===== supabase/migrations/0063_creative_team_reports.sql =====
-- AI Creative Team (Mugtee V8) — orchestrated specialist reports for Director Mode

create table if not exists public.creative_team_reports (
  id                    uuid primary key default gen_random_uuid(),
  project_id            uuid not null references public.cinematic_projects(id) on delete cascade,
  user_id               uuid not null references auth.users(id) on delete cascade,
  story_strategy        jsonb,
  producer_report       jsonb,
  screenwriter_report   jsonb,
  cinematography_report jsonb,
  voice_report          jsonb,
  music_report          jsonb,
  alignment_score       jsonb,
  agent_states          jsonb not null default '{}'::jsonb,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now(),
  unique (project_id)
);

create index if not exists creative_team_reports_project_idx
  on public.creative_team_reports (project_id);

create index if not exists creative_team_reports_user_idx
  on public.creative_team_reports (user_id);

alter table public.creative_team_reports enable row level security;

drop policy if exists "creative_team_reports self all" on public.creative_team_reports;
create policy "creative_team_reports self all"
  on public.creative_team_reports for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

comment on table public.creative_team_reports is
  'AI Creative Team orchestration — six specialist agent reports + alignment score (Director Mode V8)';

-- ===== supabase/migrations/0064_generation_jobs.sql =====
-- Durable Quick Cut generation jobs (cross-device resume, refresh-safe progress).

create table if not exists public.generation_jobs (
  id text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  project_id uuid references public.cinematic_projects (id) on delete set null,
  status text not null default 'queued'
    check (status in ('queued', 'running', 'paused', 'completed', 'failed', 'cancelled')),
  progress integer not null default 0 check (progress >= 0 and progress <= 100),
  current_step text,
  last_completed_step text,
  error text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists generation_jobs_user_id_idx on public.generation_jobs (user_id);
create index if not exists generation_jobs_project_id_idx on public.generation_jobs (project_id);
create index if not exists generation_jobs_status_idx on public.generation_jobs (status);
create index if not exists generation_jobs_project_active_idx
  on public.generation_jobs (project_id, updated_at desc)
  where status in ('queued', 'running', 'paused');

comment on table public.generation_jobs is
  'Durable Quick Cut generation jobs for cross-device resume and refresh-safe progress.';

alter table public.generation_jobs enable row level security;

drop policy if exists "generation_jobs select own" on public.generation_jobs;
create policy "generation_jobs select own"
  on public.generation_jobs for select
  using (auth.uid() = user_id);

drop policy if exists "generation_jobs insert own" on public.generation_jobs;
create policy "generation_jobs insert own"
  on public.generation_jobs for insert
  with check (auth.uid() = user_id);

drop policy if exists "generation_jobs update own" on public.generation_jobs;
create policy "generation_jobs update own"
  on public.generation_jobs for update
  using (auth.uid() = user_id);

-- ===== supabase/migrations/0065_generation_jobs_pipeline_columns.sql =====
-- Pipeline orchestrator columns (Phase 5 — single source of truth for export state).

alter table public.generation_jobs
  add column if not exists pipeline_status text,
  add column if not exists current_stage text,
  add column if not exists final_mp4_url text,
  add column if not exists failed_stage text,
  add column if not exists error_message text;

create index if not exists generation_jobs_pipeline_status_idx
  on public.generation_jobs (pipeline_status);

comment on column public.generation_jobs.pipeline_status is
  'Orchestrator status: script_generating … mp4_complete | failed';
comment on column public.generation_jobs.current_stage is
  'Active pipeline stage id: script | images | video | voice | captions | timeline | mp4';
comment on column public.generation_jobs.final_mp4_url is
  'Validated MP4 download URL — set only when pipeline_status = mp4_complete';
comment on column public.generation_jobs.failed_stage is
  'Stage label when pipeline_status = failed (script | images | video | voice | captions | timeline | export)';
comment on column public.generation_jobs.error_message is
  'User-facing failure detail when pipeline_status = failed';

-- ===== supabase/migrations/0066_sponsored_placements.sql =====
-- Freemium sponsored placements (admin-managed, analytics-tracked).

create table if not exists public.sponsored_placements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null default '',
  image_url text,
  destination_url text not null,
  cta text not null default 'Learn more',
  placement_type text not null,
  active boolean not null default true,
  sort_order integer not null default 0,
  impressions bigint not null default 0,
  clicks bigint not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint sponsored_placements_placement_type_check
    check (placement_type in ('dashboard', 'generation_result', 'empty_state', 'resources'))
);

create index if not exists sponsored_placements_active_type_idx
  on public.sponsored_placements (placement_type, active, sort_order);

create table if not exists public.sponsored_placement_events (
  id uuid primary key default gen_random_uuid(),
  placement_id uuid not null references public.sponsored_placements (id) on delete cascade,
  event_type text not null,
  user_id uuid references auth.users (id) on delete set null,
  session_id text,
  page_path text,
  created_at timestamptz not null default now(),
  constraint sponsored_placement_events_type_check
    check (event_type in ('impression', 'click'))
);

create index if not exists sponsored_placement_events_placement_idx
  on public.sponsored_placement_events (placement_id, event_type, created_at desc);

alter table public.sponsored_placements enable row level security;
alter table public.sponsored_placement_events enable row level security;

-- Public read of active placements (anon + auth)
drop policy if exists sponsored_placements_public_read on public.sponsored_placements;
create policy sponsored_placements_public_read on public.sponsored_placements
  for select using (active = true);

-- Events: authenticated users may insert their own analytics rows
drop policy if exists sponsored_placement_events_insert on public.sponsored_placement_events;
create policy sponsored_placement_events_insert on public.sponsored_placement_events
  for insert with check (auth.uid() = user_id or user_id is null);

comment on table public.sponsored_placements is
  'Admin-managed native sponsor cards shown to FREE plan users only';
comment on table public.sponsored_placement_events is
  'Impression and click events for sponsored placement analytics';

-- Seed default placements (inactive-safe examples; admin can activate/edit)
insert into public.sponsored_placements (
  title, description, image_url, destination_url, cta, placement_type, active, sort_order
) values
  (
    'Canva for Creators',
    'Create thumbnails and social graphics faster with pro templates.',
    null,
    'https://www.canva.com/',
    'Try Canva',
    'dashboard',
    true,
    10
  ),
  (
    'Need visuals for this script?',
    'Design scroll-stopping thumbnails and b-roll titles in minutes.',
    null,
    'https://www.canva.com/',
    'Try Canva',
    'generation_result',
    true,
    10
  ),
  (
    'Start with a proven creator stack',
    'Partner tools trusted by top faceless channels.',
    null,
    'https://www.capcut.com/',
    'Explore tools',
    'empty_state',
    true,
    10
  ),
  (
    'Creator Resource Library',
    'Free templates and design assets for your next reel.',
    null,
    'https://www.adobe.com/express/',
    'Browse resources',
    'resources',
    true,
    10
  );

-- ===== supabase/migrations/0067_billing_rls_hardening.sql =====
-- P0 — Prevent client-side tampering with billing plan, trial, usage counters, and subscriptions.

create or replace function public.is_service_role_request()
returns boolean
language sql
stable
as $$
  select coalesce(
    nullif(current_setting('request.jwt.claim.role', true), ''),
    nullif(auth.jwt() ->> 'role', '')
  ) = 'service_role';
$$;

-- profiles: revert protected columns unless service role
create or replace function public.protect_profiles_billing_columns()
returns trigger
language plpgsql
as $$
begin
  if public.is_service_role_request() then
    return new;
  end if;

  new.plan_type := old.plan_type;
  new.trial_started_at := old.trial_started_at;
  new.trial_ends_at := old.trial_ends_at;
  new.trial_claimed := old.trial_claimed;
  new.projects_count := old.projects_count;
  new.generations_count := old.generations_count;
  new.exports_count := old.exports_count;
  new.renders_count := old.renders_count;

  return new;
end;
$$;

drop trigger if exists protect_profiles_billing on public.profiles;
create trigger protect_profiles_billing
  before update on public.profiles
  for each row
  execute function public.protect_profiles_billing_columns();

-- subscriptions: users may read own row only; writes via service role (billing API)
drop policy if exists subscriptions_insert_self on public.subscriptions;
drop policy if exists subscriptions_update_self on public.subscriptions;

drop policy if exists subscriptions_select_self on public.subscriptions;
create policy subscriptions_select_self on public.subscriptions
  for select using (auth.uid() = user_id);

comment on function public.protect_profiles_billing_columns is
  'Blocks authenticated clients from mutating plan_type, trial fields, and usage counters.';

-- P0 index health RPC (used by GET /api/generation/jobs/health)
create or replace function public.mugtee_p0_index_health()
returns table(index_name text, ok boolean)
language sql
security definer
set search_path = public
as $$
  select idx, exists(
    select 1 from pg_indexes i where i.schemaname = 'public' and i.indexname = idx
  )
  from unnest(array[
    'generation_jobs_project_active_idx',
    'generation_jobs_pipeline_status_idx',
    'export_jobs_project_active_idx'
  ]) as idx;
$$;

revoke all on function public.mugtee_p0_index_health() from public;
grant execute on function public.mugtee_p0_index_health() to service_role;
grant execute on function public.mugtee_p0_index_health() to authenticated;

-- ===== supabase/migrations/0068_unit_economics.sql =====
-- Unit economics: research cache + export job cost tracking

create table if not exists public.project_research_cache (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  project_id uuid references public.cinematic_projects (id) on delete cascade,
  research_text text not null default '',
  topic_hash text not null,
  report_json jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists project_research_cache_user_topic_idx
  on public.project_research_cache (user_id, topic_hash);

comment on table public.project_research_cache is
  'Per-topic deep research cache — avoids repeat Perplexity spend on regen.';

alter table public.project_research_cache enable row level security;

drop policy if exists "project_research_cache select own" on public.project_research_cache;
create policy "project_research_cache select own"
  on public.project_research_cache for select
  using (auth.uid() = user_id);

drop policy if exists "project_research_cache insert own" on public.project_research_cache;
create policy "project_research_cache insert own"
  on public.project_research_cache for insert
  with check (auth.uid() = user_id);

drop policy if exists "project_research_cache update own" on public.project_research_cache;
create policy "project_research_cache update own"
  on public.project_research_cache for update
  using (auth.uid() = user_id);

-- Export job economics columns
alter table public.export_jobs
  add column if not exists retry_count integer not null default 0;

alter table public.export_jobs
  add column if not exists cost_estimate_usd numeric(10, 4);

alter table public.export_jobs
  add column if not exists render_seconds numeric(10, 2);

comment on column public.export_jobs.retry_count is 'Render retry attempts — capped at MAX_RENDER_RETRIES in app.';
comment on column public.export_jobs.cost_estimate_usd is 'Estimated Vercel Remotion compute cost (USD).';
comment on column public.export_jobs.render_seconds is 'Wall-clock render duration for cost tracking.';

-- ===== supabase/migrations/0069_project_assets_storage_management.sql =====
-- Storage asset management: dedup, soft-delete, verification, scene linkage
alter table public.project_assets
  add column if not exists scene_id text,
  add column if not exists bucket text not null default 'project-assets',
  add column if not exists sha256 text,
  add column if not exists file_size bigint,
  add column if not exists deleted_at timestamptz,
  add column if not exists last_verified_at timestamptz;

-- Backfill scene_id from metadata
update public.project_assets
set scene_id = metadata->>'scene_id'
where scene_id is null
  and metadata ? 'scene_id'
  and (metadata->>'scene_id') is not null
  and (metadata->>'scene_id') <> '';

-- Backfill bucket from storage_path when missing
update public.project_assets
set bucket = 'project-assets'
where bucket is null or bucket = '';

create index if not exists project_assets_scene_idx
  on public.project_assets (project_id, scene_id, kind)
  where deleted_at is null;

create index if not exists project_assets_sha256_idx
  on public.project_assets (project_id, scene_id, sha256)
  where deleted_at is null and sha256 is not null;

create index if not exists project_assets_deleted_idx
  on public.project_assets (deleted_at)
  where deleted_at is not null;

create index if not exists project_assets_storage_path_idx
  on public.project_assets (storage_path)
  where deleted_at is null and storage_path is not null;

-- Service role can hard-delete soft-deleted rows (cleanup jobs)
drop policy if exists "assets self update" on public.project_assets;
create policy "assets self update"
  on public.project_assets for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ===== supabase/migrations/0070_automation_engine.sql =====
-- Mugtee Automation Engine — workflow orchestration (n8n Pro backend, Mugtee-native UI)

-- Marketplace templates (system + community)
create table if not exists public.workflow_templates (
  id              uuid primary key default gen_random_uuid(),
  slug            text not null unique,
  category        text not null,
  title           text not null,
  description     text not null,
  icon            text not null default 'sparkles',
  estimated_runtime_sec integer not null default 120,
  inputs          jsonb not null default '[]'::jsonb,
  outputs         jsonb not null default '[]'::jsonb,
  stages          jsonb not null default '[]'::jsonb,
  agent_ids       text[] not null default '{}',
  is_default      boolean not null default true,
  is_public       boolean not null default true,
  sort_order      integer not null default 0,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create index if not exists workflow_templates_category_idx
  on public.workflow_templates (category, sort_order);

-- User-installed workflows (references template or custom)
create table if not exists public.automation_workflows (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references auth.users(id) on delete cascade,
  template_id     uuid references public.workflow_templates(id) on delete set null,
  project_id      uuid references public.cinematic_projects(id) on delete set null,
  title           text not null,
  slug            text not null,
  category        text not null,
  description     text,
  icon            text not null default 'sparkles',
  config          jsonb not null default '{}'::jsonb,
  orchestrator_ref text,
  enabled         boolean not null default true,
  installed_at    timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  unique (user_id, slug)
);

create index if not exists automation_workflows_user_idx
  on public.automation_workflows (user_id, updated_at desc);

-- Workflow execution runs
create table if not exists public.workflow_runs (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references auth.users(id) on delete cascade,
  workflow_id     uuid not null references public.automation_workflows(id) on delete cascade,
  project_id      uuid references public.cinematic_projects(id) on delete set null,
  status          text not null default 'queued'
    check (status in ('queued','running','waiting','needs_approval','completed','failed','cancelled')),
  progress        integer not null default 0 check (progress >= 0 and progress <= 100),
  current_stage   text,
  runtime_ms      integer,
  credits_used    numeric(12,4) not null default 0,
  models_used     jsonb not null default '[]'::jsonb,
  orchestrator_execution_id text,
  input           jsonb not null default '{}'::jsonb,
  output          jsonb not null default '{}'::jsonb,
  error           text,
  started_at      timestamptz,
  completed_at    timestamptz,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create index if not exists workflow_runs_user_created_idx
  on public.workflow_runs (user_id, created_at desc);
create index if not exists workflow_runs_workflow_idx
  on public.workflow_runs (workflow_id, created_at desc);
create index if not exists workflow_runs_status_idx
  on public.workflow_runs (status) where status in ('queued','running','waiting','needs_approval');

-- Structured execution logs
create table if not exists public.workflow_logs (
  id              uuid primary key default gen_random_uuid(),
  run_id          uuid not null references public.workflow_runs(id) on delete cascade,
  level           text not null default 'info' check (level in ('debug','info','warn','error')),
  stage           text,
  message         text not null,
  payload         jsonb not null default '{}'::jsonb,
  created_at      timestamptz not null default now()
);

create index if not exists workflow_logs_run_idx
  on public.workflow_logs (run_id, created_at asc);

-- Version history for workflow definitions
create table if not exists public.workflow_versions (
  id              uuid primary key default gen_random_uuid(),
  workflow_id     uuid not null references public.automation_workflows(id) on delete cascade,
  version         integer not null,
  definition      jsonb not null default '{}'::jsonb,
  created_by      uuid references auth.users(id) on delete set null,
  created_at      timestamptz not null default now(),
  unique (workflow_id, version)
);

-- Extended brand memory for automation context
create table if not exists public.brand_memory (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references auth.users(id) on delete cascade,
  brand_profile_id uuid references public.brand_profiles(id) on delete cascade,
  brand_name      text,
  mission         text,
  vision          text,
  logo_url        text,
  fonts           jsonb not null default '[]'::jsonb,
  colours         jsonb not null default '[]'::jsonb,
  audience        jsonb not null default '{}'::jsonb,
  products        jsonb not null default '[]'::jsonb,
  services        jsonb not null default '[]'::jsonb,
  competitors     jsonb not null default '[]'::jsonb,
  previous_campaigns jsonb not null default '[]'::jsonb,
  brand_tone      text,
  custom_prompts  jsonb not null default '[]'::jsonb,
  writing_style   text,
  is_default      boolean not null default false,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create index if not exists brand_memory_user_idx
  on public.brand_memory (user_id);

-- Per-agent memory slices
create table if not exists public.agent_memory (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references auth.users(id) on delete cascade,
  agent_id        text not null,
  context         jsonb not null default '{}'::jsonb,
  updated_at      timestamptz not null default now(),
  unique (user_id, agent_id)
);

-- Async execution queue
create table if not exists public.execution_queue (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references auth.users(id) on delete cascade,
  run_id          uuid not null references public.workflow_runs(id) on delete cascade,
  priority        integer not null default 0,
  scheduled_at    timestamptz not null default now(),
  status          text not null default 'pending'
    check (status in ('pending','processing','done','failed','cancelled')),
  attempts        integer not null default 0,
  max_attempts    integer not null default 3,
  last_error      text,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create index if not exists execution_queue_pending_idx
  on public.execution_queue (status, scheduled_at) where status = 'pending';

-- User automation preferences
create table if not exists public.automation_settings (
  user_id         uuid primary key references auth.users(id) on delete cascade,
  settings        jsonb not null default '{}'::jsonb,
  updated_at      timestamptz not null default now()
);

-- RLS
alter table public.workflow_templates enable row level security;
alter table public.automation_workflows enable row level security;
alter table public.workflow_runs enable row level security;
alter table public.workflow_logs enable row level security;
alter table public.workflow_versions enable row level security;
alter table public.brand_memory enable row level security;
alter table public.agent_memory enable row level security;
alter table public.execution_queue enable row level security;
alter table public.automation_settings enable row level security;

create policy "workflow_templates read public"
  on public.workflow_templates for select to authenticated
  using (is_public = true);

create policy "automation_workflows owner"
  on public.automation_workflows for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "workflow_runs owner"
  on public.workflow_runs for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "workflow_logs via run"
  on public.workflow_logs for all to authenticated
  using (exists (
    select 1 from public.workflow_runs r
    where r.id = run_id and r.user_id = auth.uid()
  ));

create policy "workflow_versions via workflow"
  on public.workflow_versions for all to authenticated
  using (exists (
    select 1 from public.automation_workflows w
    where w.id = workflow_id and w.user_id = auth.uid()
  ));

create policy "brand_memory owner"
  on public.brand_memory for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "agent_memory owner"
  on public.agent_memory for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "execution_queue owner"
  on public.execution_queue for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "automation_settings owner"
  on public.automation_settings for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ===== supabase/migrations/0071_mugtee_v3_production.sql =====
-- Mugtee V3 — greenfield production OS schema (Phase 1 foundation)
-- Separate from legacy cinematic_projects. Agent jobs communicate via JSON only.

create table if not exists public.v3_projects (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null references auth.users(id) on delete cascade,
  title            text not null default 'Untitled production',
  prompt           text not null,
  status           text not null default 'draft'
    check (status in ('draft', 'planning', 'producing', 'completed', 'failed')),
  production_plan  jsonb,
  current_stage    text,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create index if not exists v3_projects_user_updated_idx
  on public.v3_projects (user_id, updated_at desc);

create table if not exists public.v3_scenes (
  id           uuid primary key default gen_random_uuid(),
  project_id   uuid not null references public.v3_projects(id) on delete cascade,
  number       integer not null,
  script       jsonb not null default '{}'::jsonb,
  storyboard   jsonb not null default '{}'::jsonb,
  duration     numeric(8,2),
  created_at   timestamptz not null default now(),
  unique (project_id, number)
);

create index if not exists v3_scenes_project_idx on public.v3_scenes (project_id, number);

create table if not exists public.v3_characters (
  id                uuid primary key default gen_random_uuid(),
  project_id        uuid not null references public.v3_projects(id) on delete cascade,
  name              text not null,
  appearance_json   jsonb not null default '{}'::jsonb,
  seed              text,
  reference_image   text,
  created_at        timestamptz not null default now()
);

create index if not exists v3_characters_project_idx on public.v3_characters (project_id);

create table if not exists public.v3_assets (
  id            uuid primary key default gen_random_uuid(),
  scene_id      uuid references public.v3_scenes(id) on delete cascade,
  project_id    uuid not null references public.v3_projects(id) on delete cascade,
  image_url     text,
  video_url     text,
  voice_url     text,
  music_url     text,
  captions_url  text,
  metadata      jsonb not null default '{}'::jsonb,
  created_at    timestamptz not null default now()
);

create index if not exists v3_assets_project_idx on public.v3_assets (project_id);

create table if not exists public.v3_jobs (
  id            uuid primary key default gen_random_uuid(),
  project_id    uuid not null references public.v3_projects(id) on delete cascade,
  agent         text not null,
  status        text not null default 'queued'
    check (status in ('queued', 'running', 'completed', 'failed', 'cancelled')),
  input         jsonb,
  output        jsonb,
  error         text,
  started_at    timestamptz,
  completed_at  timestamptz,
  created_at    timestamptz not null default now(),
  unique (project_id, agent)
);

create index if not exists v3_jobs_project_agent_idx on public.v3_jobs (project_id, agent);

alter table public.v3_projects enable row level security;
alter table public.v3_scenes enable row level security;
alter table public.v3_characters enable row level security;
alter table public.v3_assets enable row level security;
alter table public.v3_jobs enable row level security;

-- Projects
create policy "v3_projects self read" on public.v3_projects for select using (auth.uid() = user_id);
create policy "v3_projects self insert" on public.v3_projects for insert with check (auth.uid() = user_id);
create policy "v3_projects self update" on public.v3_projects for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "v3_projects self delete" on public.v3_projects for delete using (auth.uid() = user_id);

-- Child tables via project ownership
create policy "v3_scenes via project" on public.v3_scenes for all using (
  exists (select 1 from public.v3_projects p where p.id = project_id and p.user_id = auth.uid())
) with check (
  exists (select 1 from public.v3_projects p where p.id = project_id and p.user_id = auth.uid())
);

create policy "v3_characters via project" on public.v3_characters for all using (
  exists (select 1 from public.v3_projects p where p.id = project_id and p.user_id = auth.uid())
) with check (
  exists (select 1 from public.v3_projects p where p.id = project_id and p.user_id = auth.uid())
);

create policy "v3_assets via project" on public.v3_assets for all using (
  exists (select 1 from public.v3_projects p where p.id = project_id and p.user_id = auth.uid())
) with check (
  exists (select 1 from public.v3_projects p where p.id = project_id and p.user_id = auth.uid())
);

create policy "v3_jobs via project" on public.v3_jobs for all using (
  exists (select 1 from public.v3_projects p where p.id = project_id and p.user_id = auth.uid())
) with check (
  exists (select 1 from public.v3_projects p where p.id = project_id and p.user_id = auth.uid())
);

-- ===== supabase/migrations/0072_mugtee_v3_locations_style.sql =====
-- Mugtee V3 Phase 6–8: locations, cinematic style, scene references

alter table public.v3_projects
  add column if not exists cinematic_style jsonb;

create table if not exists public.v3_locations (
  id              uuid primary key default gen_random_uuid(),
  project_id      uuid not null references public.v3_projects(id) on delete cascade,
  location_key    text not null,
  name            text not null,
  profile         jsonb not null default '{}'::jsonb,
  created_at      timestamptz not null default now(),
  unique (project_id, location_key)
);

create index if not exists v3_locations_project_idx on public.v3_locations (project_id);

alter table public.v3_scenes
  add column if not exists location_id uuid references public.v3_locations(id) on delete set null;

alter table public.v3_scenes
  add column if not exists character_ids jsonb not null default '[]'::jsonb;

alter table public.v3_locations enable row level security;

create policy "v3_locations via project" on public.v3_locations for all using (
  exists (select 1 from public.v3_projects p where p.id = project_id and p.user_id = auth.uid())
) with check (
  exists (select 1 from public.v3_projects p where p.id = project_id and p.user_id = auth.uid())
);

-- ===== supabase/migrations/0073_mugtee_v3_prompt_engine.sql =====
-- Mugtee V3 Phase 9 — Prompt Engineering Engine

create table if not exists public.v3_scene_prompts (
  id              uuid primary key default gen_random_uuid(),
  project_id      uuid not null references public.v3_projects(id) on delete cascade,
  scene_id        uuid not null references public.v3_scenes(id) on delete cascade,
  image_prompt    text not null,
  video_prompt    text not null,
  negative_prompt text not null,
  prompt_version  integer not null default 1,
  metadata        jsonb not null default '{}'::jsonb,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  unique (scene_id, prompt_version)
);

create index if not exists v3_scene_prompts_project_idx
  on public.v3_scene_prompts (project_id);

create index if not exists v3_scene_prompts_scene_idx
  on public.v3_scene_prompts (scene_id);

alter table public.v3_scene_prompts enable row level security;

create policy "v3_scene_prompts via project" on public.v3_scene_prompts for all using (
  exists (select 1 from public.v3_projects p where p.id = project_id and p.user_id = auth.uid())
) with check (
  exists (select 1 from public.v3_projects p where p.id = project_id and p.user_id = auth.uid())
);

-- ===== supabase/migrations/0074_mugtee_v3_image_generation.sql =====
-- Mugtee V3 Phase 10 — Image Generation Engine

create table if not exists public.v3_scene_images (
  id                  uuid primary key default gen_random_uuid(),
  project_id          uuid not null references public.v3_projects(id) on delete cascade,
  scene_id            uuid not null references public.v3_scenes(id) on delete cascade,
  prompt_id           uuid references public.v3_scene_prompts(id) on delete set null,
  provider            text not null,
  provider_job_id     text,
  image_url           text,
  thumbnail_url       text,
  seed                integer,
  width               integer,
  height              integer,
  generation_time_ms  integer,
  status              text not null default 'pending'
    check (status in ('pending', 'queued', 'generating', 'completed', 'failed', 'cancelled')),
  metadata            jsonb not null default '{}'::jsonb,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

create index if not exists v3_scene_images_project_idx
  on public.v3_scene_images (project_id);

create index if not exists v3_scene_images_scene_idx
  on public.v3_scene_images (scene_id);

create index if not exists v3_scene_images_status_idx
  on public.v3_scene_images (status);

create index if not exists v3_scene_images_scene_created_idx
  on public.v3_scene_images (scene_id, created_at desc);

alter table public.v3_scene_images enable row level security;

create policy "v3_scene_images via project" on public.v3_scene_images for all using (
  exists (select 1 from public.v3_projects p where p.id = project_id and p.user_id = auth.uid())
) with check (
  exists (select 1 from public.v3_projects p where p.id = project_id and p.user_id = auth.uid())
);

-- ===== supabase/migrations/0075_mugtee_v3_video_generation.sql =====
-- Mugtee V3 Phase 11 — Video Generation Engine



create table if not exists public.v3_scene_videos (

  id                  uuid primary key default gen_random_uuid(),

  project_id          uuid not null references public.v3_projects(id) on delete cascade,

  scene_id            uuid not null references public.v3_scenes(id) on delete cascade,

  image_id            uuid references public.v3_scene_images(id) on delete cascade,

  provider            text not null,

  provider_job_id     text,

  video_url           text,

  thumbnail_url       text,

  duration_seconds    numeric,

  fps                 integer,

  resolution          text,

  generation_time_ms  integer,

  status              text not null default 'pending'

    check (status in ('pending', 'queued', 'generating', 'completed', 'failed', 'cancelled')),

  retry_count         integer not null default 0,

  metadata            jsonb not null default '{}'::jsonb,

  created_at          timestamptz not null default now(),

  updated_at          timestamptz not null default now()

);



create index if not exists v3_scene_videos_project_idx

  on public.v3_scene_videos (project_id);



create index if not exists v3_scene_videos_scene_idx

  on public.v3_scene_videos (scene_id);



create index if not exists v3_scene_videos_status_idx

  on public.v3_scene_videos (status);



create index if not exists v3_scene_videos_scene_created_idx

  on public.v3_scene_videos (scene_id, created_at desc);



alter table public.v3_scene_videos enable row level security;



create policy "v3_scene_videos via project" on public.v3_scene_videos for all using (

  exists (select 1 from public.v3_projects p where p.id = project_id and p.user_id = auth.uid())

) with check (

  exists (select 1 from public.v3_projects p where p.id = project_id and p.user_id = auth.uid())

);



-- ===== supabase/migrations/0076_mugtee_v3_mvp_export.sql =====
-- Mugtee V3 MVP — export deliverables on projects

alter table public.v3_projects
  add column if not exists voice_url text,
  add column if not exists music_url text,
  add column if not exists captions_json jsonb not null default '[]'::jsonb,
  add column if not exists timeline_json jsonb,
  add column if not exists reel_url text,
  add column if not exists export_status text not null default 'pending'
    check (export_status in ('pending', 'queued', 'rendering', 'completed', 'failed'));

create index if not exists v3_projects_export_status_idx
  on public.v3_projects (export_status);

-- ===== supabase/migrations/0077_mugtee_launch_billing.sql =====
-- Mugtee Launch — billing schema, plan types, monthly usage reset

-- Subscriptions (Razorpay) — idempotent if already applied from migrations/0001_billing.sql
create table if not exists public.subscriptions (
  user_id uuid primary key references auth.users(id) on delete cascade,
  plan text not null check (plan in ('free','creator','agency','pro')) default 'free',
  status text not null check (status in ('none','pending','active','cancelled','expired','past_due','halted')) default 'none',
  razorpay_subscription_id text,
  razorpay_customer_id text,
  razorpay_plan_id text,
  stripe_customer_id text,
  stripe_subscription_id text,
  amount integer,
  currency text default 'INR',
  current_period_start timestamptz,
  current_period_end timestamptz,
  ends_at timestamptz,
  raw jsonb,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create index if not exists idx_subscriptions_rzp_sub on public.subscriptions(razorpay_subscription_id);
create index if not exists idx_subscriptions_status on public.subscriptions(status);

alter table public.subscriptions enable row level security;

drop policy if exists subscriptions_select_self on public.subscriptions;
create policy subscriptions_select_self on public.subscriptions
  for select using (auth.uid() = user_id);

drop policy if exists subscriptions_insert_self on public.subscriptions;
create policy subscriptions_insert_self on public.subscriptions
  for insert with check (auth.uid() = user_id);

drop policy if exists subscriptions_update_self on public.subscriptions;
create policy subscriptions_update_self on public.subscriptions
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Expand plan_type constraint for paid tiers
alter table public.profiles drop constraint if exists profiles_plan_type_check;
alter table public.profiles add constraint profiles_plan_type_check
  check (plan_type in ('FREE', 'PRO_TRIAL', 'PRO', 'CREATOR', 'STUDIO', 'AGENCY'));

-- Monthly usage reset anchor (UTC month boundary)
alter table public.profiles
  add column if not exists usage_period_start timestamptz default date_trunc('month', now());

create index if not exists profiles_usage_period_idx on public.profiles (usage_period_start);

-- Billing history audit log
create table if not exists public.billing_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  provider text not null check (provider in ('razorpay', 'stripe')),
  event_type text not null,
  plan text,
  amount integer,
  currency text default 'INR',
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists billing_events_user_created_idx
  on public.billing_events (user_id, created_at desc);

alter table public.billing_events enable row level security;

create policy "billing_events self read" on public.billing_events
  for select using (auth.uid() = user_id);

-- ===== supabase/migrations/0078_mugtee_v7_production.sql =====
-- Mugtee V7 — clean production OS schema (replaces legacy workflows)

create table if not exists public.v7_productions (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null references auth.users(id) on delete cascade,
  title            text not null default 'Untitled production',
  prompt           text not null,
  status           text not null default 'draft'
    check (status in ('draft', 'planning', 'producing', 'completed', 'failed')),
  creative_brief   jsonb,
  current_stage    text,
  reel_url         text,
  mov_url          text,
  thumbnail_url    text,
  creator_pack_url text,
  export_status    text not null default 'pending'
    check (export_status in ('pending', 'queued', 'rendering', 'completed', 'failed')),
  timeline_json    jsonb,
  voice_url        text,
  music_url        text,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create index if not exists v7_productions_user_updated_idx
  on public.v7_productions (user_id, updated_at desc);

create table if not exists public.v7_scenes (
  id             uuid primary key default gen_random_uuid(),
  production_id  uuid not null references public.v7_productions(id) on delete cascade,
  number         integer not null,
  script         jsonb not null default '{}'::jsonb,
  storyboard     jsonb not null default '{}'::jsonb,
  duration       numeric(8,2),
  created_at     timestamptz not null default now(),
  unique (production_id, number)
);

create index if not exists v7_scenes_production_idx on public.v7_scenes (production_id, number);

create table if not exists public.v7_stages (
  id             uuid primary key default gen_random_uuid(),
  production_id  uuid not null references public.v7_productions(id) on delete cascade,
  stage          text not null,
  status         text not null default 'queued'
    check (status in ('queued', 'running', 'completed', 'failed', 'cancelled')),
  input          jsonb,
  output         jsonb,
  error          text,
  started_at     timestamptz,
  completed_at   timestamptz,
  created_at     timestamptz not null default now(),
  unique (production_id, stage)
);

create index if not exists v7_stages_production_stage_idx
  on public.v7_stages (production_id, stage);

alter table public.v7_productions enable row level security;
alter table public.v7_scenes enable row level security;
alter table public.v7_stages enable row level security;

create policy "v7_productions self read" on public.v7_productions
  for select using (auth.uid() = user_id);
create policy "v7_productions self insert" on public.v7_productions
  for insert with check (auth.uid() = user_id);
create policy "v7_productions self update" on public.v7_productions
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "v7_productions self delete" on public.v7_productions
  for delete using (auth.uid() = user_id);

create policy "v7_scenes via production" on public.v7_scenes for all using (
  exists (select 1 from public.v7_productions p where p.id = production_id and p.user_id = auth.uid())
) with check (
  exists (select 1 from public.v7_productions p where p.id = production_id and p.user_id = auth.uid())
);

create policy "v7_stages via production" on public.v7_stages for all using (
  exists (select 1 from public.v7_productions p where p.id = production_id and p.user_id = auth.uid())
) with check (
  exists (select 1 from public.v7_productions p where p.id = production_id and p.user_id = auth.uid())
);

-- ===== supabase/migrations/0079_v7_productions_user_created_idx.sql =====
-- Recent Projects (newest sort) — user-scoped created_at ordering
create index if not exists v7_productions_user_created_idx
  on public.v7_productions (user_id, created_at desc);
