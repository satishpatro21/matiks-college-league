-- 0013: messages, templates, settings.
insert into public.outreach_messages (id, contact_id, channel, subject, body)
  values ('33000000-0000-0000-0000-000000000001', '32000000-0000-0000-0000-000000000001', 'email', 'Hi', 'Hello Math Club, a draft body.');
insert into public.outreach_contacts (id, institution_id, org_name, contact_type, contact_value, source_url, status) values
  ('32000000-0000-0000-0000-000000000003', '31000000-0000-0000-0000-000000000001', 'Quiz', 'email', 'quiz@seed.edu', 'https://seed.edu/quiz', 'new');

select t.run('messages', 'postgres', 'drafting moves the contact to Drafted',
  $q$ select status::text from public.outreach_contacts where id = '32000000-0000-0000-0000-000000000001' $q$, 'drafted');
select t.run('messages', 'postgres', '12 templates are seeded',
  $q$ select count(*)::text from public.outreach_templates $q$, '12');
select t.run('messages', 'admin', 'admin approves a draft: contact Approved, approved_at set',
  $q$ with x as (update public.outreach_messages set status = 'approved' where id = '33000000-0000-0000-0000-000000000001' returning approved_at is not null) select * from x $q$,
  'true / approved', $c$ select status::text from public.outreach_contacts where id = '32000000-0000-0000-0000-000000000001' $c$);
select t.run('messages', 'admin', 'sending sets the follow-up dates (+3 / +7 days)',
  $q$ with x as (update public.outreach_messages set status = 'sent', sent_at = '2027-01-10 15:00:00+00' where id = '33000000-0000-0000-0000-000000000001'
      returning follow_up_1_due::text || '|' || follow_up_2_due::text) select * from x $q$, '2027-01-13|2027-01-17');
select t.run('messages', 'admin', 'a reply marks the contact Replied',
  $q$ with x as (update public.outreach_messages set replied_at = now() where id = '33000000-0000-0000-0000-000000000001' returning 1) select count(*)::text from x $q$,
  '1 / replied', $c$ select status::text from public.outreach_contacts where id = '32000000-0000-0000-0000-000000000001' $c$);
select t.run('messages', 'admin', 'one message per contact per step',
  $q$ insert into public.outreach_messages (contact_id, channel, body) values ('32000000-0000-0000-0000-000000000001', 'email', 'Another first message') $q$, 'ERROR 23505');
select t.run('messages', 'admin', 'no drafts for contacts still waiting for review',
  $q$ insert into public.outreach_messages (contact_id, channel, body) values ('32000000-0000-0000-0000-000000000002', 'instagram', 'Hey chess club!') $q$, 'ERROR 23514');
select t.run('messages', 'admin', 'suppressing a contact blocks drafting',
  $q$ with s as (insert into public.suppression_list (value) values ('quiz@seed.edu') returning 1)
      select count(*)::text from s $q$, '1 / do_not_contact',
  $c$ select status::text from public.outreach_contacts where id = '32000000-0000-0000-0000-000000000003' $c$);
select t.run('messages', 'admin', 'admin updates settings',
  $q$ with x as (update public.outreach_settings set postal_address = '123 Example Street, Bengaluru 560001, India' returning daily_cap::text) select * from x $q$, '30');
select t.run('messages', 'admin', 'admin edits a template',
  $q$ with x as (update public.outreach_templates set body = 'New wording for the DM {{institution}}' where kind = 'initial' and channel = 'dm' and audience = 'student' returning 1) select count(*)::text from x $q$, '1');
select t.run('messages', 'viewer', 'viewer reads messages',
  $q$ select count(*)::text from public.outreach_messages $q$, '1');
select t.run('messages', 'viewer', 'viewer cannot approve',
  $q$ with x as (update public.outreach_messages set status = 'approved' returning 1) select count(*)::text from x $q$, '0');
select t.run('messages', 'viewer', 'viewer cannot edit settings',
  $q$ with x as (update public.outreach_settings set daily_cap = 5 returning 1) select count(*)::text from x $q$, '0');
select t.run('messages', 'poc', 'POC sees no messages, templates or settings',
  $q$ select (select count(*) from public.outreach_messages) || '|' || (select count(*) from public.outreach_templates) || '|' || (select count(*) from public.outreach_settings) $q$, '0|0|0');
select t.run('messages', 'anon', 'anon cannot read settings',
  $q$ select count(*)::text from public.outreach_settings $q$, 'ERROR 42501');
select t.run('messages', 'admin', 'deleting a contact deletes its messages',
  $q$ with d as (delete from public.outreach_contacts where id = '32000000-0000-0000-0000-000000000001' returning 1) select count(*)::text from d $q$, '1 / 0',
  $c$ select count(*)::text from public.outreach_messages $c$);
