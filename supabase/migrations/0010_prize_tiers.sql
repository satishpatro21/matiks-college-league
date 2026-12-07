-- =============================================================
-- 0010 — New India prize tiers (6 tiers). Must match PRIZE_TIERS in src/lib/league.ts.
--   Tier 1:   0–150 → ₹1,500  ·  Tier 2: 151–300 → ₹2,500  ·  Tier 3: 301–450 → ₹4,500
--   Tier 4: 451–600 → ₹6,500  ·  Tier 5: 601–750 → ₹8,500  ·  Tier 6: 751+    → ₹10,000
-- Merch prizes per tier: 0 / 3 / 5 / 7 / 10 / 15 (calc_merch_count).
-- Top 3 split the pool 3:2:1; 3 Campus Leads per college get goodies (shown in the app).
-- Views and functions call calc_prize_pool(), so every auto prize pool updates at once.
-- Admin overrides (prize_pool_override) and USA pools are unchanged.
-- =============================================================

create or replace function public.calc_prize_pool(p_count int)
returns int
language sql
immutable
set search_path = ''
as $$
  select case
    when p_count >= 751 then 10000
    when p_count >= 601 then 8500
    when p_count >= 451 then 6500
    when p_count >= 301 then 4500
    when p_count >= 151 then 2500
    else 1500
  end;
$$;

create or replace function public.calc_merch_count(p_count int)
returns int
language sql
immutable
set search_path = ''
as $$
  select case
    when p_count >= 751 then 15
    when p_count >= 601 then 10
    when p_count >= 451 then 7
    when p_count >= 301 then 5
    when p_count >= 151 then 3
    else 0
  end;
$$;

revoke all on function public.calc_merch_count(int) from public, anon;
grant execute on function public.calc_merch_count(int) to authenticated, service_role;
