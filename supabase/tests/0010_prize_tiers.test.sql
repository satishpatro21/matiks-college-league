-- 0010: new India prize tiers and merch counts (boundaries of every tier).
select t.run('functions', 'postgres', 'calc_prize_pool tiers at 0/150/151/300/301/450/451/600/601/750/751/5000',
  $q$ select string_agg(public.calc_prize_pool(n)::text, ',' order by n) from unnest(array[0,150,151,300,301,450,451,600,601,750,751,5000]) n $q$,
  '1500,1500,2500,2500,4500,4500,6500,6500,8500,8500,10000,10000');
select t.run('functions', 'postgres', 'calc_merch_count tiers at 0/150/151/300/301/450/451/600/601/750/751/5000',
  $q$ select string_agg(public.calc_merch_count(n)::text, ',' order by n) from unnest(array[0,150,151,300,301,450,451,600,601,750,751,5000]) n $q$,
  '0,0,3,3,5,5,7,7,10,10,15,15');
select t.run('functions', 'anon', 'anon cannot call calc_prize_pool',
  $q$ select public.calc_prize_pool(1)::text $q$, 'ERROR 42501');
select t.run('functions', 'anon', 'anon cannot call calc_merch_count',
  $q$ select public.calc_merch_count(1)::text $q$, 'ERROR 42501');
