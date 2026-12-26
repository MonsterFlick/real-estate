-- Kanso Production Real Estate Schema & Storage Setup
-- Run this in your Supabase SQL Editor (idempotent, safe to re-run)

create extension if not exists "pgcrypto";

-- 1. PROPERTIES
create table if not exists public.properties (
  id text primary key,
  title text not null,
  location text not null,
  price text not null,
  price_value bigint not null default 0,
  category text not null default 'Buy',
  type text not null default 'Villa',
  configuration text not null,
  beds integer not null default 3,
  baths numeric not null default 3,
  sqft integer not null default 2000,
  image text not null,
  gallery jsonb not null default '[]'::jsonb,
  floor_plan_specs jsonb not null default '[]'::jsonb,
  floor_plan_urls jsonb not null default '[]'::jsonb,
  brochure_url text,
  rera_id text,
  possession_status text not null default 'Ready to Move',
  listing_status text not null default 'available',
  is_featured boolean not null default false,
  tag text not null default 'Featured',
  description text not null default '',
  architect text not null default 'Kanso Studio',
  year_built integer not null default 2025,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

alter table public.properties add column if not exists floor_plan_urls jsonb not null default '[]'::jsonb;
alter table public.properties add column if not exists brochure_url text;
alter table public.properties add column if not exists rera_id text;
alter table public.properties add column if not exists possession_status text not null default 'Ready to Move';
alter table public.properties add column if not exists listing_status text not null default 'available';
alter table public.properties add column if not exists is_featured boolean not null default false;

-- 2. AGENTS / ADVISORS
create table if not exists public.agents (
  id text primary key,
  name text not null,
  role text not null,
  region text not null,
  volume text not null default '₹0 Cr+',
  deals integer not null default 0,
  phone text not null,
  image text not null,
  bio text not null default '',
  created_at timestamptz not null default now()
);

-- 3. LEADS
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

alter table public.leads add column if not exists email text;
alter table public.leads add column if not exists status text not null default 'new';
alter table public.leads add column if not exists source text not null default 'share';
alter table public.leads add column if not exists notes text;

-- 4. PROPERTY SHARES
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

-- 5. VISITOR SESSIONS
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

-- 6. TRACKING EVENTS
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

alter table public.tracking_events alter column share_id drop not null;
create index if not exists idx_tracking_events_lead_id on public.tracking_events(lead_id, created_at desc);
create index if not exists idx_tracking_events_share_id on public.tracking_events(share_id, created_at desc);

-- 7. SUPABASE STORAGE BUCKET (Public read for website & WhatsApp OG previews)
insert into storage.buckets (id, name, public)
values ('property-media', 'property-media', true)
on conflict (id) do update set public = true;

-- 8. SEED AGENTS (Idempotent)
insert into public.agents (id, name, role, region, volume, deals, phone, image, bio) values
(
  'elena-vance',
  'Aarav Deshmukh',
  'Managing Partner · Coastal',
  'Mumbai & Alibaug',
  '₹3,400 Cr+',
  148,
  '+919820100148',
  'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&crop=faces,top&w=800&h=680&q=85',
  'Specializing in cantilevered coastal estates and off-market oceanfront compounds across Alibaug and South Mumbai for over 16 years.'
),
(
  'marcus-chen',
  'Meera Nair',
  'Principal Architectural Advisor',
  'Hyderabad & Bengaluru',
  '₹2,900 Cr+',
  112,
  '+919820100112',
  'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&crop=faces,top&w=800&h=680&q=85',
  'Advising collectors and founders on modernist architectural pedigrees, hillside engineering, and private compound acquisitions in Hyderabad and Bengaluru.'
),
(
  'julian-brooks',
  'Kabir Malhotra',
  'Director of Private Listings',
  'Goa & Chennai',
  '₹2,150 Cr+',
  94,
  '+919820100194',
  'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&crop=faces,top&w=800&h=680&q=85',
  'Curating tropical courtyard sanctuaries and waterfront residences with discreet cross-market representation between Goa and Chennai.'
)
on conflict (id) do nothing;

-- 9. SEED PROPERTIES (Idempotent)
insert into public.properties (
  id, title, location, price, price_value, category, type, configuration,
  beds, baths, sqft, image, gallery, floor_plan_specs, tag, description,
  architect, year_built, is_featured, listing_status, possession_status
) values
(
  'pacific-cliff-pavilion',
  'Alibaug Cliff Pavilion',
  'Alibaug, Maharashtra',
  '₹14.5 Cr',
  145000000,
  'Buy',
  'Villa',
  '5 BHK Coastal Villa',
  5, 6, 5400,
  '/images/hero-villa.jpg',
  '["/images/hero-villa.jpg","https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1200&q=85","https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=85"]'::jsonb,
  '[{"level":"Main Pavilion Level","dimensions":"3,400 sq. ft.","highlights":"Arabian Sea great room, chef gallery kitchen, cantilevered teak deck & infinity pool"},{"level":"Upper Primary Wing","dimensions":"2,000 sq. ft.","highlights":"Primary suite with private horizon terrace, dual dressing rooms & 3 guest suites"}]'::jsonb,
  'Oceanfront',
  'Cantilevered board-formed concrete and floor-to-ceiling low-iron glass perched above the Konkan coast, featuring warm Burma teak soffits and a zero-edge horizon pool.',
  'Studio Kengo & Partners',
  2025,
  true,
  'available',
  'Ready to Move'
),
(
  'evergreen-ridge-house',
  'Sahyadri Ridge House',
  'Lonavala, Maharashtra',
  '₹8.2 Cr',
  82000000,
  'Buy',
  'Modern House',
  '4 BHK Hillside Residence',
  4, 4.5, 4180,
  '/images/bento-house.jpg',
  '["/images/bento-house.jpg","https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=85","/images/hero-villa.jpg"]'::jsonb,
  '[{"level":"Garden & Courtyard Level","dimensions":"2,380 sq. ft.","highlights":"Double-height living hall, Kota stone dining terrace, glass library & rain courtyard"},{"level":"Ridge Bedroom Level","dimensions":"1,800 sq. ft.","highlights":"Corner primary suite, 3 en-suite bedrooms & private mist-view sky lounge"}]'::jsonb,
  'Architectural',
  'Tucked into the Sahyadri greens, this minimalist hillside residence pairs dramatic floating rooflines with honed limestone floors and seamless monsoon-ready verandahs.',
  'Olson & Vance',
  2024,
  false,
  'available',
  'Ready to Move'
),
(
  'solstice-glass-estate',
  'Jubilee Glass Estate',
  'Jubilee Hills, Hyderabad',
  '₹19.8 Cr',
  198000000,
  'Buy',
  'Villa',
  '6 BHK Modernist Compound',
  6, 7, 6900,
  'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1200&q=85',
  '["https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1200&q=85","https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=1200&q=85","/images/hero-villa.jpg"]'::jsonb,
  '[{"level":"Pool & Entertainment Level","dimensions":"3,800 sq. ft.","highlights":"Motorized glass walls, 75-ft lap pool, private lounge & wellness spa suite"},{"level":"Upper Private Quarters","dimensions":"3,100 sq. ft.","highlights":"Dual primary suites, private study & wrap-around travertine balcony"}]'::jsonb,
  'Private Pool',
  'Expansive modernist compound centered around a tranquil lap pool, complete with a subterranean wellness suite, art gallery, and motorized glass walls.',
  'Marmol Collective',
  2025,
  false,
  'available',
  'Ready to Move'
),
(
  'nordic-courtyard-residence',
  'Assagao Courtyard Villa',
  'Assagao, Goa',
  '₹3.2 Lakhs / mo',
  320000,
  'Rent',
  'Modern House',
  '4 BHK Courtyard Sanctuary',
  4, 4, 3850,
  'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=85',
  '["https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=85","/images/bento-house.jpg","https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=85"]'::jsonb,
  '[{"level":"Laterite Courtyard Level","dimensions":"2,250 sq. ft.","highlights":"White-oak hearth room, shaded pool verandah & enclosed tropical courtyard"},{"level":"Upper Suite Level","dimensions":"1,600 sq. ft.","highlights":"Canopy-view primary suite & 3 en-suite guest rooms"}]'::jsonb,
  'Furnished Lease',
  'Warm white oak, architectural concrete, and an enclosed frangipani courtyard create a calm Goan sanctuary minutes from Vagator.',
  'Nordic Form Studio',
  2024,
  false,
  'available',
  'Ready to Move'
),
(
  'bayshore-horizon-loft',
  'Worli Seaface Penthouse',
  'Worli, Mumbai',
  '₹5.5 Lakhs / mo',
  550000,
  'Rent',
  'Penthouse',
  '3 BHK Sky Penthouse',
  3, 3.5, 3400,
  'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=85',
  '["https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=85","https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1200&q=85","https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=1200&q=85"]'::jsonb,
  '[{"level":"Full-Floor Sky Residence","dimensions":"3,400 sq. ft.","highlights":"Private lift lobby, 270° Sea Link travertine terrace & show kitchen"}]'::jsonb,
  'Sky Terrace',
  'Full-floor waterfront penthouse with wrap-around travertine terrace, private elevator foyer, and panoramic Bandra-Worli Sea Link views.',
  'Lissoni Atelier',
  2025,
  false,
  'available',
  'Ready to Move'
),
(
  'laguna-waterfront-atelier',
  'ECR Waterfront Atelier',
  'ECR, Chennai',
  '₹6.8 Cr',
  68000000,
  'Sell',
  'Waterfront',
  '4 BHK Waterfront Atelier',
  4, 4, 3620,
  'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=1200&q=85',
  '["https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=1200&q=85","/images/hero-villa.jpg","/images/bento-house.jpg"]'::jsonb,
  '[{"level":"Coastal Gallery Level","dimensions":"2,120 sq. ft.","highlights":"Bay-facing studio living area, architectural concrete stair & reflection deck"},{"level":"Upper Cove Level","dimensions":"1,500 sq. ft.","highlights":"3 sea-breeze suites & private sunrise roof deck"}]'::jsonb,
  'Recent Valuation',
  'Represented with transparent market analytics and private twilight showings—achieving 104% of asking price within 11 days.',
  'West Coast Modern',
  2023,
  false,
  'available',
  'Ready to Move'
)
on conflict (id) do nothing;

-- 10. ENABLE SUPABASE REALTIME FOR CRM LIVE UPDATES (Idempotent)
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'leads'
  ) then
    alter publication supabase_realtime add table public.leads;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'property_shares'
  ) then
    alter publication supabase_realtime add table public.property_shares;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'tracking_events'
  ) then
    alter publication supabase_realtime add table public.tracking_events;
  end if;
end $$;

-- 11. MAPS, LOCATION PIN & NEARBY LANDMARKS (Idempotent)
alter table public.properties add column if not exists latitude double precision;
alter table public.properties add column if not exists longitude double precision;
alter table public.properties add column if not exists google_maps_url text;
alter table public.properties add column if not exists nearby_landmarks jsonb default '[]'::jsonb;

update public.properties
set
  latitude = 18.6414,
  longitude = 72.8722,
  google_maps_url = 'https://www.google.com/maps/search/?api=1&query=18.6414,72.8722',
  nearby_landmarks = '[
    {"id":"al-1","category":"market","name":"Alibaug Main Market","distance":"1.4 km","travelTime":"5 min drive","latitude":18.6462,"longitude":72.8768},
    {"id":"al-2","category":"bus","name":"Alibaug ST Bus Stand","distance":"1.9 km","travelTime":"7 min drive","latitude":18.6518,"longitude":72.8794},
    {"id":"al-3","category":"park","name":"Varsoli Beach","distance":"2.1 km","travelTime":"8 min drive","latitude":18.6579,"longitude":72.8634},
    {"id":"al-4","category":"hospital","name":"Civil Hospital Alibaug","distance":"2.4 km","travelTime":"9 min drive","latitude":18.6441,"longitude":72.8851},
    {"id":"al-5","category":"railway","name":"Pen Railway Station","distance":"28.5 km","travelTime":"45 min drive","latitude":18.7381,"longitude":73.0912}
  ]'::jsonb
where id = 'pacific-cliff-pavilion' and latitude is null;
