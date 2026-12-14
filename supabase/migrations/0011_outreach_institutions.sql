-- =============================================================
-- 0011 — Outreach, phase 1: institutions to reach out to, and their sources.
-- Separate from public.colleges on purpose: colleges feeds the public pages, sitemap and the registration
-- college search, so thousands of prospects must not land there. An institution links to its colleges row
-- (college_id) once that college registers.
-- Admin-only: admins (and viewers) read, role 'admin' writes. Nothing for anon.
-- =============================================================

create type public.outreach_institution_type as enum ('university', 'college', 'school', 'organization');
create type public.outreach_institution_status as enum ('not_started', 'researching', 'contacting', 'captain_signed', 'closed');
create type public.outreach_control as enum ('public', 'private_nonprofit', 'for_profit');
create type public.outreach_source_type as enum (
  'official_site', 'student_org_directory', 'club_page', 'department_page', 'faculty_page',
  'club_instagram', 'discord_invite', 'campus_newspaper', 'esports_page', 'other'
);

create table public.outreach_institutions (
  id                 uuid primary key default gen_random_uuid(),
  name               text not null check (length(btrim(name)) between 2 and 200),
  normalized_name    text generated always as (lower(regexp_replace(name, '[^a-zA-Z0-9]', '', 'g'))) stored,
  type               public.outreach_institution_type not null default 'university',
  country            text not null default 'US' check (country ~ '^[A-Z]{2}$'),  -- ISO 3166-1 alpha-2
  state              text check (state is null or length(btrim(state)) between 1 and 80),
  city               text check (city is null or length(btrim(city)) between 1 and 120),
  website            text check (website is null or website ~* '^https?://'),
  student_org_url    text check (student_org_url is null or student_org_url ~* '^https?://'),
  calendar_url       text check (calendar_url is null or calendar_url ~* '^https?://'),
  spring_term_start  date,
  priority           smallint not null default 2 check (priority between 1 and 3),  -- 1 = highest
  status             public.outreach_institution_status not null default 'not_started',
  notes              text check (notes is null or length(notes) <= 2000),
  -- From the US College Scorecard (unitid); null for CSV / manual rows.
  scorecard_id       int unique,
  undergrad_size     int check (undergrad_size is null or undergrad_size >= 0),
  control            public.outreach_control,
  college_id         uuid references public.colleges(id) on delete set null,
  created_by         uuid references auth.users(id) on delete set null default auth.uid(),
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);

create index outreach_institutions_filter_idx on public.outreach_institutions (country, state, status, priority);
create index outreach_institutions_name_idx on public.outreach_institutions (normalized_name);

create trigger outreach_institutions_updated_at
  before update on public.outreach_institutions
  for each row execute function public.set_updated_at();

create table public.outreach_sources (
  id               uuid primary key default gen_random_uuid(),
  institution_id   uuid not null references public.outreach_institutions(id) on delete cascade,
  url              text not null check (url ~* '^https?://' and length(url) <= 2000),
  source_type      public.outreach_source_type not null default 'other',
  title            text check (title is null or length(title) <= 300),
  last_checked_at  timestamptz,
  created_at       timestamptz not null default now(),
  constraint outreach_sources_unique_url unique (institution_id, url)
);

-- ---------- RLS: admins read, admin writers write ----------
alter table public.outreach_institutions enable row level security;
alter table public.outreach_sources      enable row level security;

create policy "outreach_institutions admin read"  on public.outreach_institutions for select to authenticated using (public.is_admin());
create policy "outreach_institutions admin write" on public.outreach_institutions for all    to authenticated
  using (public.is_admin_writer()) with check (public.is_admin_writer());
create policy "outreach_sources admin read"  on public.outreach_sources for select to authenticated using (public.is_admin());
create policy "outreach_sources admin write" on public.outreach_sources for all    to authenticated
  using (public.is_admin_writer()) with check (public.is_admin_writer());

revoke all on public.outreach_institutions, public.outreach_sources from anon, authenticated;
grant select, insert, update, delete on public.outreach_institutions, public.outreach_sources to authenticated;
grant all on public.outreach_institutions, public.outreach_sources to service_role;
