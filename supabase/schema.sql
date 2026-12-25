-- Kanso Real Estate Property Sharing & Lead Tracking Schema
-- Run this in your Supabase SQL Editor (safe to re-run)

create extension if not exists "pgcrypto";

create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  phone text not null unique,
  name text,
  email text,
  status text not null default 'new',
  source text not null default 'share',
  notes text,
  interest_score integer not null default 0,
  last_active_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

-- Safe migrations for existing databases
alter table public.leads add column if not exists email text;
alter table public.leads add column if not exists status text not null default 'new';
alter table public.leads add column if not exists source text not null default 'share';
alter table public.leads add column if not exists notes text;

create table if not exists public.property_shares (
  id uuid primary key default gen_random_uuid(),
  token text not null unique,
  lead_id uuid not null references public.leads(id) on delete cascade,
  property_id text not null,
  agent_id text not null,
  expires_at timestamptz not null,
  revoked_at timestamptz,
  open_count integer not null default 0,
  first_opened_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_property_shares_token on public.property_shares(token);
create index if not exists idx_property_shares_lead_id on public.property_shares(lead_id);

create table if not exists public.visitor_sessions (
  id uuid primary key default gen_random_uuid(),
  share_id uuid not null references public.property_shares(id) on delete cascade,
  lead_id uuid not null references public.leads(id) on delete cascade,
  fingerprint_id text,
  user_agent text,
  is_returning boolean not null default false,
  started_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now()
);

create index if not exists idx_visitor_sessions_lead_id on public.visitor_sessions(lead_id);
create index if not exists idx_visitor_sessions_fingerprint on public.visitor_sessions(fingerprint_id);

create table if not exists public.tracking_events (
  id uuid primary key default gen_random_uuid(),
  session_id uuid references public.visitor_sessions(id) on delete set null,
  share_id uuid references public.property_shares(id) on delete cascade,
  lead_id uuid not null references public.leads(id) on delete cascade,
  property_id text not null,
  event_type text not null,
  metadata jsonb not null default '{}'::jsonb,
  score_delta integer not null default 0,
  created_at timestamptz not null default now()
);

-- Allow direct website inquiries / site visits without a share_id
alter table public.tracking_events alter column share_id drop not null;

create index if not exists idx_tracking_events_lead_id on public.tracking_events(lead_id, created_at desc);
create index if not exists idx_tracking_events_share_id on public.tracking_events(share_id, created_at desc);

-- Enable Supabase Realtime (Postgres Changes) safely
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and tablename = 'leads'
  ) then
    alter publication supabase_realtime add table public.leads;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and tablename = 'property_shares'
  ) then
    alter publication supabase_realtime add table public.property_shares;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and tablename = 'visitor_sessions'
  ) then
    alter publication supabase_realtime add table public.visitor_sessions;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and tablename = 'tracking_events'
  ) then
    alter publication supabase_realtime add table public.tracking_events;
  end if;
end $$;
