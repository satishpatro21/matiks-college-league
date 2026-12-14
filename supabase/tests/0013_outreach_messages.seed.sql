-- Users + admin profiles loaded before 0011 (personas for the RLS tests).
insert into auth.users (id, email, raw_user_meta_data, raw_app_meta_data, email_confirmed_at, confirmation_sent_at, invited_at) values
  ('00000000-0000-0000-0000-0000000000a1', 'admin@matiks.test', '{}', '{}', now(), now(), null),                         -- confirmed by link (old setup)
  ('00000000-0000-0000-0000-0000000000a2', 'viewer@matiks.test', '{}', '{"providers": ["google"]}', now(), null, null),   -- Google
  ('00000000-0000-0000-0000-0000000000a3', 'POC@iitb.test', '{"name": "Asha Kulkarni"}', '{}', now(), null, null),        -- auto-confirmed: unverified
  ('00000000-0000-0000-0000-0000000000a4', 'invited@iitb.test', '{}', '{}', now(), null, now()),                         -- accepted an invite
  ('00000000-0000-0000-0000-0000000000a5', 'poc@nitt.test', '{}', '{}', null, null, null),
  ('00000000-0000-0000-0000-0000000000a6', 'stranger@gmail.test', '{}', '{}', now(), null, null);

insert into public.admin_profiles (user_id, name, email, role) values
  ('00000000-0000-0000-0000-0000000000a1', 'Ananya Admin', 'admin@matiks.test', 'admin'),
  ('00000000-0000-0000-0000-0000000000a2', 'Vik Viewer',   'viewer@matiks.test', 'viewer');


insert into public.outreach_institutions (id, name, type, state) values ('31000000-0000-0000-0000-000000000001', 'Seed University', 'university', 'CA');
insert into public.outreach_contacts (id, institution_id, org_name, contact_type, contact_value, source_url, status) values
  ('32000000-0000-0000-0000-000000000001', '31000000-0000-0000-0000-000000000001', 'Math Club', 'email', 'math@seed.edu', 'https://seed.edu/math', 'new'),
  ('32000000-0000-0000-0000-000000000002', '31000000-0000-0000-0000-000000000001', 'Chess Club', 'instagram', '@seedchess', 'https://seed.edu/chess', 'pending_review');
