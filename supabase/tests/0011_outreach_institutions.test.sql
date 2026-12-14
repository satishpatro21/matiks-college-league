-- 0011: outreach institutions + sources are admin-only.
insert into public.outreach_institutions (id, name, state, city, scorecard_id)
  values ('31000000-0000-0000-0000-000000000001', 'Seed University', 'CA', 'Davis', 999000);
insert into public.outreach_sources (institution_id, url, source_type)
  values ('31000000-0000-0000-0000-000000000001', 'https://seed.edu/clubs', 'student_org_directory');

select t.run('outreach', 'admin', 'admin can add an institution',
  $q$ with x as (insert into public.outreach_institutions (name, state, city, scorecard_id) values ('Test University', 'CA', 'Davis', 999001) returning 1) select count(*)::text from x $q$, '1');
select t.run('outreach', 'admin', 'admin can add a source',
  $q$ with x as (insert into public.outreach_sources (institution_id, url, source_type)
       values ('31000000-0000-0000-0000-000000000001', 'https://seed.edu/math', 'club_page') returning 1) select count(*)::text from x $q$, '1');
select t.run('outreach', 'admin', 'scorecard_id is unique',
  $q$ insert into public.outreach_institutions (name, scorecard_id) values ('Dup', 999000) $q$, 'ERROR 23505');
select t.run('outreach', 'admin', 'priority must be 1-3',
  $q$ insert into public.outreach_institutions (name, priority) values ('Bad', 4) $q$, 'ERROR 23514');
select t.run('outreach', 'admin', 'website must be a URL',
  $q$ insert into public.outreach_institutions (name, website) values ('Bad', 'test.edu') $q$, 'ERROR 23514');
select t.run('outreach', 'viewer', 'viewer can read institutions',
  $q$ select count(*)::text from public.outreach_institutions $q$, '1');
select t.run('outreach', 'viewer', 'viewer cannot add',
  $q$ insert into public.outreach_institutions (name) values ('Nope') $q$, 'ERROR 42501');
select t.run('outreach', 'poc', 'POC sees no institutions',
  $q$ select count(*)::text from public.outreach_institutions $q$, '0');
select t.run('outreach', 'poc', 'POC cannot add',
  $q$ insert into public.outreach_institutions (name) values ('Nope') $q$, 'ERROR 42501');
select t.run('outreach', 'anon', 'anon cannot read institutions',
  $q$ select count(*)::text from public.outreach_institutions $q$, 'ERROR 42501');
select t.run('outreach', 'anon', 'anon cannot read sources',
  $q$ select count(*)::text from public.outreach_sources $q$, 'ERROR 42501');
select t.run('outreach', 'admin', 'deleting an institution removes its sources',
  $q$ with d as (delete from public.outreach_institutions where scorecard_id = 999000 returning 1) select count(*)::text from d $q$, '1 / 0',
  $c$ select count(*)::text from public.outreach_sources $c$);
