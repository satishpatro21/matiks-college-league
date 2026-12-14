-- 0012: contacts + suppression list.
insert into public.outreach_contacts (id, institution_id, full_name, contact_type, contact_value, source_url)
  values ('32000000-0000-0000-0000-000000000001', '31000000-0000-0000-0000-000000000001', 'Math Club', 'email', 'mathclub@seed.edu', 'https://seed.edu/clubs/math');
insert into public.suppression_list (value, reason) values ('optedout@seed.edu', 'opted_out');
insert into public.outreach_contacts (id, institution_id, contact_type, contact_value, source_url, audience)
  values ('32000000-0000-0000-0000-000000000002', '31000000-0000-0000-0000-000000000002', 'email', 'principal@seedhs.org', 'https://seedhs.org/staff', 'staff');

select t.run('contacts', 'admin', 'admin adds a contact (pending review)',
  $q$ insert into public.outreach_contacts (institution_id, contact_type, contact_value, source_url)
      values ('31000000-0000-0000-0000-000000000001', 'instagram', '@SeedChess', 'https://seed.edu/chess') returning status::text $q$, 'pending_review');
select t.run('contacts', 'admin', 'source URL is required',
  $q$ insert into public.outreach_contacts (institution_id, contact_type, contact_value, source_url)
      values ('31000000-0000-0000-0000-000000000001', 'email', 'a@seed.edu', null) $q$, 'ERROR 23502');
select t.run('contacts', 'admin', 'email must look like an email',
  $q$ insert into public.outreach_contacts (institution_id, contact_type, contact_value, source_url)
      values ('31000000-0000-0000-0000-000000000001', 'email', 'not-an-email', 'https://seed.edu') $q$, 'ERROR 23514');
select t.run('contacts', 'admin', 'same value twice (case-insensitive) is rejected',
  $q$ insert into public.outreach_contacts (institution_id, contact_type, contact_value, source_url)
      values ('31000000-0000-0000-0000-000000000001', 'email', ' MathClub@Seed.edu', 'https://seed.edu') $q$, 'ERROR 23505');
select t.run('contacts', 'admin', 'suppressed value cannot be added',
  $q$ insert into public.outreach_contacts (institution_id, contact_type, contact_value, source_url)
      values ('31000000-0000-0000-0000-000000000001', 'email', 'OptedOut@seed.edu', 'https://seed.edu') $q$, 'ERROR 23514');
select t.run('contacts', 'admin', 'school: student contact rejected',
  $q$ insert into public.outreach_contacts (institution_id, contact_type, contact_value, source_url, audience)
      values ('31000000-0000-0000-0000-000000000002', 'email', 'kid@seedhs.org', 'https://seedhs.org', 'student_org') $q$, 'ERROR 23514');
select t.run('contacts', 'admin', 'school: staff contact allowed',
  $q$ insert into public.outreach_contacts (institution_id, contact_type, contact_value, source_url, audience)
      values ('31000000-0000-0000-0000-000000000002', 'email', 'mathdept@seedhs.org', 'https://seedhs.org', 'faculty') returning audience::text $q$, 'faculty');
select t.run('contacts', 'admin', 'school: cannot switch a contact to a student audience',
  $q$ update public.outreach_contacts set audience = 'student_org' where id = '32000000-0000-0000-0000-000000000002' $q$, 'ERROR 23514');
select t.run('contacts', 'admin', 'at most 20 contacts per institution',
  $q$ insert into public.outreach_contacts (institution_id, contact_type, contact_value, source_url)
      select '31000000-0000-0000-0000-000000000001', 'email', 'c' || n || '@seed.edu', 'https://seed.edu' from generate_series(1, 20) n $q$,
  'ERROR 23514: An institution can have at most 20');
select t.run('contacts', 'admin', 'status change on a full institution still works',
  $q$ with x as (update public.outreach_contacts set status = 'approved' where id = '32000000-0000-0000-0000-000000000001' returning status::text) select * from x $q$, 'approved');
select t.run('contacts', 'admin', 'suppressing marks existing contacts do-not-contact',
  $q$ insert into public.suppression_list (value, reason) values ('MATHCLUB@seed.edu', 'removal_request') returning reason $q$, 'removal_request / do_not_contact',
  $c$ select status::text from public.outreach_contacts where id = '32000000-0000-0000-0000-000000000001' $c$);
select t.run('contacts', 'admin', 'suppression values are unique (case/@-insensitive)',
  $q$ insert into public.suppression_list (value) values ('@OptedOut@seed.edu') $q$, 'ERROR 23505');
select t.run('contacts', 'viewer', 'viewer reads contacts',
  $q$ select count(*)::text from public.outreach_contacts $q$, '2');
select t.run('contacts', 'viewer', 'viewer cannot approve',
  $q$ with x as (update public.outreach_contacts set status = 'approved' returning 1) select count(*)::text from x $q$, '0');
select t.run('contacts', 'viewer', 'viewer cannot suppress',
  $q$ insert into public.suppression_list (value) values ('x@seed.edu') $q$, 'ERROR 42501');
select t.run('contacts', 'poc', 'POC sees no contacts',
  $q$ select count(*)::text from public.outreach_contacts $q$, '0');
select t.run('contacts', 'poc', 'POC sees no suppression list',
  $q$ select count(*)::text from public.suppression_list $q$, '0');
select t.run('contacts', 'anon', 'anon cannot read contacts',
  $q$ select count(*)::text from public.outreach_contacts $q$, 'ERROR 42501');
select t.run('contacts', 'admin', 'deleting the institution deletes its contacts',
  $q$ with d as (delete from public.outreach_institutions where id = '31000000-0000-0000-0000-000000000001' returning 1) select count(*)::text from d $q$, '1 / 1',
  $c$ select count(*)::text from public.outreach_contacts $c$);
