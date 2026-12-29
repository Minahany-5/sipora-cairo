-- SIPORA Spider Rush: automatic, account-bound points and reward codes.
-- Run once in Supabase SQL Editor as project owner AFTER the existing
-- game_discount_codes table and place_order_with_game function are installed.
--
-- Economy:
--   1 verified point = 1% off individual bottles (max 50% per code).
--   Points earned while a previous Spider Rush code is still unused are banked.
--   Only one unused automatically-issued Spider Rush code is kept per customer.
--   Server limits: max 10 points per run, max 50 points per UTC day, and
--   a time-based cap (0.65 points/second). This bounds client score tampering;
--   it is not a full deterministic replay/anti-bot proof of the canvas game.

begin;

create table if not exists public.spider_rush_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  claimed_coins integer,
  awarded_points integer not null default 0 check (awarded_points between 0 and 10),
  created_at timestamptz not null default now()
);

create index if not exists spider_rush_sessions_user_started_idx
  on public.spider_rush_sessions (user_id, started_at desc);

alter table public.spider_rush_sessions enable row level security;
revoke all on public.spider_rush_sessions from public, anon, authenticated;

create table if not exists public.spider_rush_wallets (
  user_id uuid primary key references auth.users(id) on delete cascade,
  points_balance integer not null default 0 check (points_balance >= 0),
  points_earned_total integer not null default 0 check (points_earned_total >= 0),
  updated_at timestamptz not null default now()
);

alter table public.spider_rush_wallets enable row level security;
revoke all on public.spider_rush_wallets from public, anon, authenticated;

-- Keep support for the existing manual-code table and distinguish automatic codes.
alter table public.game_discount_codes
  add column if not exists reward_source text not null default 'admin';
alter table public.game_discount_codes
  add column if not exists source_session_id uuid references public.spider_rush_sessions(id);
alter table public.game_discount_codes
  add column if not exists earned_points integer;

do $constraint$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'game_discount_codes_reward_source_check'
      and conrelid = 'public.game_discount_codes'::regclass
  ) then
    alter table public.game_discount_codes
      add constraint game_discount_codes_reward_source_check
      check (reward_source in ('admin', 'spider_rush'));
  end if;
end;
$constraint$;

create unique index if not exists game_discount_codes_one_active_spider_reward_per_user
  on public.game_discount_codes(user_id)
  where reward_source = 'spider_rush' and used_order_id is null;

alter table public.game_discount_codes enable row level security;
revoke all on public.game_discount_codes from public, anon, authenticated;

create or replace function public.spider_rush_start()
returns uuid
language plpgsql
security definer
set search_path = public
as $fn$
declare
  v_uid uuid := auth.uid();
  v_session_id uuid;
  v_attempts integer;
begin
  if v_uid is null then
    raise exception 'Sign in to earn Spider Rush points';
  end if;

  select count(*) into v_attempts
  from public.spider_rush_sessions
  where user_id = v_uid
    and started_at >= date_trunc('day', now());

  if v_attempts >= 20 then
    raise exception 'Daily game attempt limit reached. Come back tomorrow.';
  end if;

  insert into public.spider_rush_sessions (user_id)
  values (v_uid)
  returning id into v_session_id;

  return v_session_id;
end;
$fn$;

revoke all on function public.spider_rush_start() from public, anon;
grant execute on function public.spider_rush_start() to authenticated;

create or replace function public.spider_rush_finish(
  _session_id uuid,
  _claimed_coins integer
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $fn$
declare
  v_uid uuid := auth.uid();
  v_session public.spider_rush_sessions%rowtype;
  v_elapsed numeric;
  v_time_cap integer;
  v_daily_points integer;
  v_awarded integer;
  v_balance integer := 0;
  v_total_earned integer := 0;
  v_code text;
  v_percent integer;
  v_code_points integer;
begin
  if v_uid is null then
    raise exception 'Sign in to earn Spider Rush points';
  end if;
  if _session_id is null or _claimed_coins is null or _claimed_coins < 0 or _claimed_coins > 500 then
    raise exception 'Invalid game result';
  end if;

  select * into v_session
  from public.spider_rush_sessions
  where id = _session_id and user_id = v_uid
  for update;

  if not found then
    raise exception 'Game session not found';
  end if;
  if v_session.finished_at is not null then
    raise exception 'This game session has already been submitted';
  end if;
  if now() > v_session.started_at + interval '15 minutes' then
    update public.spider_rush_sessions
      set finished_at = now(), claimed_coins = _claimed_coins, awarded_points = 0
    where id = _session_id;
    raise exception 'Game session expired. Start a new round.';
  end if;

  v_elapsed := greatest(0, extract(epoch from (now() - v_session.started_at)));
  v_time_cap := least(10, floor(v_elapsed * 0.65)::integer);

  select coalesce(sum(awarded_points), 0)::integer into v_daily_points
  from public.spider_rush_sessions
  where user_id = v_uid
    and finished_at >= date_trunc('day', now())
    and id <> _session_id;

  -- The database, not localStorage/the canvas, decides how many points are credited.
  v_awarded := least(
    _claimed_coins,
    v_time_cap,
    greatest(0, 50 - v_daily_points)
  );

  update public.spider_rush_sessions
  set finished_at = now(), claimed_coins = _claimed_coins, awarded_points = v_awarded
  where id = _session_id;

  insert into public.spider_rush_wallets (user_id, points_balance, points_earned_total, updated_at)
  values (v_uid, v_awarded, v_awarded, now())
  on conflict (user_id) do update
    set points_balance = public.spider_rush_wallets.points_balance + excluded.points_balance,
        points_earned_total = public.spider_rush_wallets.points_earned_total + excluded.points_earned_total,
        updated_at = now();

  select points_balance, points_earned_total
    into v_balance, v_total_earned
  from public.spider_rush_wallets
  where user_id = v_uid
  for update;

  -- Reuse the one outstanding automatic code. Otherwise redeem up to 50 banked points.
  select code, percent into v_code, v_percent
  from public.game_discount_codes
  where user_id = v_uid
    and reward_source = 'spider_rush'
    and used_order_id is null
  order by created_at desc
  limit 1;

  if v_code is null and v_balance > 0 then
    v_code_points := least(50, v_balance);
    v_code := upper('SPDR-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
    v_percent := v_code_points;

    insert into public.game_discount_codes (
      code, user_id, percent, reward_source, source_session_id, earned_points
    ) values (
      v_code, v_uid, v_percent, 'spider_rush', _session_id, v_code_points
    );

    update public.spider_rush_wallets
      set points_balance = points_balance - v_code_points, updated_at = now()
    where user_id = v_uid
    returning points_balance, points_earned_total into v_balance, v_total_earned;
  end if;

  return jsonb_build_object(
    'claimed_coins', _claimed_coins,
    'awarded_points', v_awarded,
    'points_balance', v_balance,
    'points_earned_total', v_total_earned,
    'code', v_code,
    'percent', v_percent,
    'daily_points_remaining', greatest(0, 50 - v_daily_points - v_awarded)
  );
end;
$fn$;

revoke all on function public.spider_rush_finish(uuid, integer) from public, anon;
grant execute on function public.spider_rush_finish(uuid, integer) to authenticated;

create or replace function public.spider_rush_abandon(_session_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $fn$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then return false; end if;
  update public.spider_rush_sessions
  set finished_at = now(), claimed_coins = 0, awarded_points = 0
  where id = _session_id and user_id = v_uid and finished_at is null;
  return found;
end;
$fn$;

revoke all on function public.spider_rush_abandon(uuid) from public, anon;
grant execute on function public.spider_rush_abandon(uuid) to authenticated;

create or replace function public.spider_rush_admin_overview()
returns table (
  user_id uuid,
  customer_name text,
  email text,
  points_balance integer,
  points_earned_total integer,
  games_played bigint,
  last_play timestamptz,
  active_code text,
  active_percent integer
)
language plpgsql
security definer
set search_path = public
as $fn$
begin
  if auth.uid() is null or not public.has_role(auth.uid(), 'admin'::public.app_role) then
    raise exception 'Only a SIPORA admin can view Spider Rush rewards';
  end if;

  return query
  select
    players.user_id,
    coalesce(nullif(btrim(p.full_name), ''), u.email::text, 'SIPORA customer')::text,
    u.email::text,
    coalesce(w.points_balance, 0)::integer,
    coalesce(w.points_earned_total, 0)::integer,
    stats.games_played,
    stats.last_play,
    active.code,
    active.percent
  from (select distinct s.user_id from public.spider_rush_sessions s) players
  join auth.users u on u.id = players.user_id
  left join public.profiles p on p.user_id = players.user_id
  left join public.spider_rush_wallets w on w.user_id = players.user_id
  left join lateral (
    select count(*)::bigint as games_played, max(s.finished_at) as last_play
    from public.spider_rush_sessions s where s.user_id = players.user_id
  ) stats on true
  left join lateral (
    select c.code, c.percent
    from public.game_discount_codes c
    where c.user_id = players.user_id
      and c.reward_source = 'spider_rush'
      and c.used_order_id is null
    order by c.created_at desc limit 1
  ) active on true
  order by coalesce(w.points_earned_total, 0) desc, stats.last_play desc nulls last;
end;
$fn$;

revoke all on function public.spider_rush_admin_overview() from public, anon;
grant execute on function public.spider_rush_admin_overview() to authenticated;

commit;
