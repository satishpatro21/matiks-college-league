-- =============================================================
-- 0013 — Outreach, phase 3: message drafts, editable templates and outreach settings.
--   outreach_settings  — one row: who signs, contact email, postal address (required in every email), daily cap,
--                        league date and the captain offer used in templates.
--   outreach_templates — the wording for every channel / audience / step, editable on the Settings screen.
--   outreach_messages  — one message per contact per step (first message, follow-up 1, follow-up 2).
-- Rules enforced here:
--   * nothing can be drafted for, approved for or sent to a contact marked "do not contact";
--   * a message's contact moves forward automatically (New → Drafted → Approved → Sent), never backward;
--   * sending sets the follow-up dates (sent + 3 days, sent + 7 days).
-- Admin-only like the rest of outreach. Deleting a contact deletes its messages.
-- =============================================================

create type public.outreach_channel as enum ('email', 'instagram', 'linkedin', 'discord', 'contact_form');
create type public.outreach_message_kind as enum ('initial', 'follow_up_1', 'follow_up_2');
create type public.outreach_message_status as enum ('draft', 'approved', 'sent');

-- ---------- Settings (single row) ----------
create table public.outreach_settings (
  id              boolean primary key default true check (id),
  sender_name     text not null default 'Prachi' check (length(btrim(sender_name)) between 1 and 80),
  company_name    text not null default 'Matiks' check (length(btrim(company_name)) between 1 and 80),
  contact_email   text not null default 'satish@matiks.com' check (contact_email ~* '^[^@\s]+@[^@\s]+\.[a-z]{2,}$'),
  postal_address  text check (postal_address is null or length(btrim(postal_address)) between 10 and 300),
  daily_cap       int not null default 30 check (daily_cap between 1 and 200),
  league_name     text not null default 'League 1' check (length(btrim(league_name)) between 1 and 80),
  league_start    date not null default '2027-02-01',
  updated_at      timestamptz not null default now()
);
insert into public.outreach_settings default values;

create trigger outreach_settings_updated_at
  before update on public.outreach_settings
  for each row execute function public.set_updated_at();

-- ---------- Templates ----------
create table public.outreach_templates (
  id          uuid primary key default gen_random_uuid(),
  kind        public.outreach_message_kind not null,
  channel     text not null check (channel in ('email', 'dm', 'linkedin')),          -- dm = Instagram / Discord
  audience    text not null check (audience in ('student', 'formal', 'any')),       -- formal = faculty, staff, organizations
  subject     text check (subject is null or length(subject) <= 200),
  body        text not null check (length(btrim(body)) between 10 and 3000),
  updated_at  timestamptz not null default now(),
  constraint outreach_templates_unique unique (kind, channel, audience)
);

create trigger outreach_templates_updated_at
  before update on public.outreach_templates
  for each row execute function public.set_updated_at();

insert into public.outreach_templates (kind, channel, audience, subject, body) values
('initial', 'email', 'student',
 'Founding Captain for {{institution}}? (Matiks College League)',
 E'{{greeting}},\n\nI came across {{org_at_institution}}{{detail_clause}}\n\nI''m {{sender}} from {{company}}, a competitive brain game app with real-time 1v1 math duels. On {{league_start}} we''re running {{league_name}}: a 7-day online league, campus vs campus, where the top 3 players win prizes.\n\nWe''re looking for one Founding Captain at {{institution}}. Captains earn $2 for every verified player who plays 3+ days (up to $50), get a LinkedIn recommendation, and first pick for paid campus roles in fall 2027.\n\nWould you, or someone in your club, be up for repping {{institution}}? A quick yes works, or we can hop on a 15-minute call.\n\n{{sender}}, {{company}}'),
('initial', 'email', 'formal',
 'A free inter-college math league for {{institution}} students',
 E'{{greeting}},\n\nI''m {{sender}} from {{company}}, a competitive brain game app with real-time 1v1 math duels. I found {{org_at_institution}}{{detail_clause}}\n\nOn {{league_start}} we''re hosting {{league_name}} of the Matiks College League, a free 7-day online competition where campuses compete and the top 3 players win prizes. We''re inviting one student at {{institution}} to be our Founding Captain, with a small stipend and a LinkedIn recommendation.\n\nWould you be willing to share this with your students or club members? I''d also be glad to explain the details on a 15-minute call.\n\nThank you,\n{{sender}}, {{company}}'),
('initial', 'dm', 'student', null,
 E'Hey {{org_short}}! I''m {{sender}} from {{company}} (real-time 1v1 math duels). On {{league_start}} we''re running a 7-day campus-vs-campus league, top 3 win prizes. We''re looking for a Founding Captain at {{institution}}: $2 per verified player (up to $50), a LinkedIn rec and first pick for paid campus roles. Would someone from your club be up for it? Happy to do a quick 15-min call too.'),
('initial', 'dm', 'formal', null,
 E'Hi! I''m {{sender}} from {{company}}, a competitive math duel app. On {{league_start}} we''re hosting a free 7-day college league where campuses compete for prizes. Could you share it with {{institution}} students, or point us to someone who''d like to be our Founding Captain? Happy to explain on a 15-min call.'),
('initial', 'linkedin', 'student', null,
 E'Hi {{first_name}}, I''m {{sender}} from {{company}}. We''re picking a Founding Captain at {{institution}} for our {{league_month}} campus math league. Open to a quick 15-min chat?'),
('initial', 'linkedin', 'formal', null,
 E'Hi {{first_name}}, I''m {{sender}} from {{company}}. We run a free college math league ({{league_month}}) and would love to share it with {{institution}} students. Open to a short chat?'),
('follow_up_1', 'email', 'any', 'Re: {{original_subject}}',
 E'{{greeting}},\n\nJust bumping this in case it got buried. We''re choosing Founding Captains this month and {{institution}} doesn''t have one yet. Would you be up for it, or know someone who would?\n\n{{sender}}, {{company}}'),
('follow_up_1', 'dm', 'any', null,
 E'Hi again! Just bumping this. We''re choosing Founding Captains this month and {{institution}} doesn''t have one yet. Would anyone in {{org_short}} be up for it?'),
('follow_up_1', 'linkedin', 'any', null,
 E'Hi {{first_name}}, just following up on the Founding Captain spot at {{institution}}. Still open if you''re interested!'),
('follow_up_2', 'email', 'any', 'Re: {{original_subject}}',
 E'{{greeting}},\n\nLast note from me. If repping {{institution}} isn''t a fit, no worries at all. If someone in {{org}} might enjoy it, feel free to forward this along.\n\nThanks,\n{{sender}}, {{company}}'),
('follow_up_2', 'dm', 'any', null,
 E'Last note from me! If the Founding Captain spot isn''t a fit, no worries. If a friend at {{institution}} might like it, feel free to share. Thanks!'),
('follow_up_2', 'linkedin', 'any', null,
 E'Last note, {{first_name}}: if someone at {{institution}} might like the Founding Captain role, feel free to pass it on. Thanks!');

-- ---------- Messages ----------
create table public.outreach_messages (
  id                uuid primary key default gen_random_uuid(),
  contact_id        uuid not null references public.outreach_contacts(id) on delete cascade,
  kind              public.outreach_message_kind not null default 'initial',
  channel           public.outreach_channel not null,
  subject           text check (subject is null or length(subject) <= 200),
  body              text not null check (length(btrim(body)) between 10 and 5000),
  personalization   jsonb not null default '{}'::jsonb,   -- which facts were used (org, role, detail, institution)
  status            public.outreach_message_status not null default 'draft',
  approved_at       timestamptz,
  sent_at           timestamptz,
  follow_up_1_due   date,                                 -- sent + 3 days (automatic)
  follow_up_2_due   date,                                 -- sent + 7 days (automatic)
  replied_at        timestamptz,
  reply_notes       text check (reply_notes is null or length(reply_notes) <= 2000),
  created_by        uuid references auth.users(id) on delete set null default auth.uid(),
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  constraint outreach_messages_one_per_step unique (contact_id, kind)
);

create index outreach_messages_status_idx on public.outreach_messages (status, kind);
create index outreach_messages_due_idx on public.outreach_messages (follow_up_1_due, follow_up_2_due) where status = 'sent';

create trigger outreach_messages_updated_at
  before update on public.outreach_messages
  for each row execute function public.set_updated_at();

-- Guard + automatic dates: no messages for "do not contact"; approved_at / sent_at / follow-up dates are set here.
create or replace function public.outreach_messages_before_write()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_contact_status public.outreach_contact_status;
begin
  select status into v_contact_status from public.outreach_contacts where id = new.contact_id;
  if v_contact_status = 'do_not_contact' then
    raise exception 'This contact is on the do-not-contact list' using errcode = 'check_violation';
  end if;
  if v_contact_status = 'pending_review' then
    raise exception 'Approve the contact before drafting messages' using errcode = 'check_violation';
  end if;

  if new.status = 'draft' then
    new.approved_at := null;
    new.sent_at := null;
  elsif new.status = 'approved' then
    new.approved_at := coalesce(new.approved_at, now());
    new.sent_at := null;
  elsif new.status = 'sent' then
    new.approved_at := coalesce(new.approved_at, now());
    new.sent_at := coalesce(new.sent_at, now());
  end if;

  if new.sent_at is null then
    new.follow_up_1_due := null;
    new.follow_up_2_due := null;
  elsif new.kind = 'initial' then
    new.follow_up_1_due := (new.sent_at at time zone 'America/New_York')::date + 3;
    new.follow_up_2_due := (new.sent_at at time zone 'America/New_York')::date + 7;
  end if;
  return new;
end;
$$;

create trigger outreach_messages_before_write
  before insert or update on public.outreach_messages
  for each row execute function public.outreach_messages_before_write();

-- The contact moves forward with its messages (never backward, never out of replied / captain / closed / do not contact).
create or replace function public.outreach_messages_after_write()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_target public.outreach_contact_status :=
    case new.status when 'draft' then 'drafted' when 'approved' then 'approved' else 'sent' end;
  v_rank constant text[] := array['new', 'drafted', 'approved', 'sent'];
begin
  if new.replied_at is not null then
    update public.outreach_contacts set status = 'replied'
    where id = new.contact_id and status in ('new', 'drafted', 'approved', 'sent');
    return new;
  end if;
  update public.outreach_contacts c set status = v_target
  where c.id = new.contact_id
    and c.status::text = any (v_rank)
    and array_position(v_rank, c.status::text) < array_position(v_rank, v_target::text);
  return new;
end;
$$;

create trigger outreach_messages_after_write
  after insert or update on public.outreach_messages
  for each row execute function public.outreach_messages_after_write();

-- ---------- RLS: admins read, admin writers write ----------
alter table public.outreach_settings  enable row level security;
alter table public.outreach_templates enable row level security;
alter table public.outreach_messages  enable row level security;

create policy "outreach_settings admin read"   on public.outreach_settings  for select to authenticated using (public.is_admin());
create policy "outreach_settings admin update" on public.outreach_settings  for update to authenticated
  using (public.is_admin_writer()) with check (public.is_admin_writer());
create policy "outreach_templates admin read"  on public.outreach_templates for select to authenticated using (public.is_admin());
create policy "outreach_templates admin update" on public.outreach_templates for update to authenticated
  using (public.is_admin_writer()) with check (public.is_admin_writer());
create policy "outreach_messages admin read"   on public.outreach_messages  for select to authenticated using (public.is_admin());
create policy "outreach_messages admin write"  on public.outreach_messages  for all    to authenticated
  using (public.is_admin_writer()) with check (public.is_admin_writer());

revoke all on public.outreach_settings, public.outreach_templates, public.outreach_messages from anon, authenticated;
grant select, update on public.outreach_settings, public.outreach_templates to authenticated;
grant select, insert, update, delete on public.outreach_messages to authenticated;
grant all on public.outreach_settings, public.outreach_templates, public.outreach_messages to service_role;

revoke all on function public.outreach_messages_before_write() from public, anon, authenticated;
revoke all on function public.outreach_messages_after_write() from public, anon, authenticated;
