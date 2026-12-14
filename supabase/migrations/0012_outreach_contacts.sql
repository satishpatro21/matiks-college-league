-- =============================================================
-- 0012 — Outreach, phase 2 (manual research): contacts and the suppression list.
-- Contacts arrive as 'pending_review' (CSV import or added by hand) and only count once an admin approves them.
-- Rules enforced here, not just in the UI:
--   * every contact has a source URL;
--   * at most 20 contacts per institution;
--   * schools (K-12): staff and faculty only, never students;
--   * nothing on the suppression list can be added (or re-added) as a contact.
-- Admin-only: admins (and viewers) read, role 'admin' writes. Nothing for anon.
-- =============================================================

create type public.outreach_contact_type as enum ('email', 'instagram', 'linkedin', 'discord', 'contact_form', 'office_phone');
create type public.outreach_confidence as enum ('high', 'medium', 'low');
create type public.outreach_audience as enum ('student_org', 'faculty', 'staff', 'organization');
create type public.outreach_contact_status as enum (
  'pending_review', 'new', 'drafted', 'approved', 'sent', 'replied', 'captain', 'closed', 'do_not_contact'
);

-- Emails and handles compared case-insensitively, without a leading @ or trailing slash.
create or replace function public.outreach_normalize_value(p_value text)
returns text
language sql
immutable
set search_path = ''
as $$
  select regexp_replace(regexp_replace(lower(btrim(p_value)), '^@', ''), '/+$', '');
$$;

create table public.suppression_list (
  id          uuid primary key default gen_random_uuid(),
  value       text not null check (length(btrim(value)) between 3 and 500),
  normalized  text generated always as (public.outreach_normalize_value(value)) stored,
  reason      text not null default 'opted_out' check (reason in ('opted_out', 'removal_request', 'bounced', 'other')),
  note        text check (note is null or length(note) <= 500),
  created_by  uuid references auth.users(id) on delete set null default auth.uid(),
  created_at  timestamptz not null default now(),
  constraint suppression_list_normalized_key unique (normalized)
);

create table public.outreach_contacts (
  id              uuid primary key default gen_random_uuid(),
  institution_id  uuid not null references public.outreach_institutions(id) on delete cascade,
  full_name       text check (full_name is null or length(btrim(full_name)) between 1 and 160),
  role_title      text check (role_title is null or length(role_title) <= 200),
  org_name        text check (org_name is null or length(org_name) <= 200),    -- club or department
  contact_type    public.outreach_contact_type not null,
  contact_value   text not null check (length(btrim(contact_value)) between 3 and 500),
  normalized      text generated always as (public.outreach_normalize_value(contact_value)) stored,
  source_url      text not null check (source_url ~* '^https?://' and length(source_url) <= 2000),
  detail          text check (detail is null or length(detail) <= 600),       -- one real fact from the source page, for drafts
  found_on        date not null default current_date,
  confidence      public.outreach_confidence not null default 'medium',
  audience        public.outreach_audience not null default 'student_org',
  status          public.outreach_contact_status not null default 'pending_review',
  mx_ok           boolean,                                                    -- email domain has a mail server (null = not checked)
  notes           text check (notes is null or length(notes) <= 2000),
  created_by      uuid references auth.users(id) on delete set null default auth.uid(),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  constraint outreach_contacts_email_check
    check (contact_type <> 'email' or contact_value ~* '^[^@\s]+@[^@\s]+\.[a-z]{2,}$'),
  constraint outreach_contacts_unique_value unique (institution_id, contact_type, normalized)
);

create index outreach_contacts_institution_idx on public.outreach_contacts (institution_id, status);
create index outreach_contacts_status_idx on public.outreach_contacts (status);
create index outreach_contacts_normalized_idx on public.outreach_contacts (normalized);

create trigger outreach_contacts_updated_at
  before update on public.outreach_contacts
  for each row execute function public.set_updated_at();

-- The rules above, checked on every insert and on updates that move a contact or change its value / audience.
create or replace function public.outreach_contacts_guard()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_type public.outreach_institution_type;
  -- Generated columns aren't computed yet in a BEFORE trigger, so normalize here.
  v_value text := public.outreach_normalize_value(new.contact_value);
begin
  new.contact_value := btrim(new.contact_value);
  if tg_op = 'UPDATE'
     and new.institution_id = old.institution_id
     and v_value = old.normalized
     and new.audience = old.audience then
    return new;
  end if;

  if exists (select 1 from public.suppression_list s where s.normalized = v_value) then
    raise exception 'This contact is on the do-not-contact list' using errcode = 'check_violation';
  end if;

  select type into v_type from public.outreach_institutions where id = new.institution_id for update;
  if v_type = 'school' and new.audience not in ('faculty', 'staff') then
    raise exception 'Schools: staff and faculty contacts only, never students' using errcode = 'check_violation';
  end if;

  if (select count(*) from public.outreach_contacts c
      where c.institution_id = new.institution_id and c.id <> new.id) >= 20 then
    raise exception 'An institution can have at most 20 contacts' using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

create trigger outreach_contacts_guard
  before insert or update on public.outreach_contacts
  for each row execute function public.outreach_contacts_guard();

-- Adding someone to the suppression list marks their existing contacts "do not contact" at once.
create or replace function public.suppression_list_after_insert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.outreach_contacts set status = 'do_not_contact' where normalized = new.normalized;
  return new;
end;
$$;

create trigger suppression_list_after_insert
  after insert on public.suppression_list
  for each row execute function public.suppression_list_after_insert();

-- ---------- RLS: admins read, admin writers write ----------
alter table public.outreach_contacts enable row level security;
alter table public.suppression_list  enable row level security;

create policy "outreach_contacts admin read"  on public.outreach_contacts for select to authenticated using (public.is_admin());
create policy "outreach_contacts admin write" on public.outreach_contacts for all    to authenticated
  using (public.is_admin_writer()) with check (public.is_admin_writer());
create policy "suppression_list admin read"  on public.suppression_list for select to authenticated using (public.is_admin());
create policy "suppression_list admin write" on public.suppression_list for all    to authenticated
  using (public.is_admin_writer()) with check (public.is_admin_writer());

revoke all on public.outreach_contacts, public.suppression_list from anon, authenticated;
grant select, insert, update, delete on public.outreach_contacts, public.suppression_list to authenticated;
grant all on public.outreach_contacts, public.suppression_list to service_role;

revoke all on function public.outreach_contacts_guard() from public, anon, authenticated;
revoke all on function public.suppression_list_after_insert() from public, anon, authenticated;
