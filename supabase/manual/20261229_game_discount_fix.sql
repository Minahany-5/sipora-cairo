-- SIPORA Spider Rush discounts: safe, account-bound, single-use rewards.
-- Run in Supabase SQL Editor as project owner.
begin;

create table if not exists public.game_discount_codes (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  user_id uuid not null references auth.users(id) on delete cascade,
  percent integer not null check (percent between 1 and 50),
  created_at timestamptz not null default now(),
  used_order_id uuid references public.orders(id),
  used_at timestamptz,
  check ((used_order_id is null) = (used_at is null))
);

alter table public.game_discount_codes enable row level security;
revoke all on public.game_discount_codes from public, anon, authenticated;

create or replace function public.admin_issue_game_discount(_user_id uuid, _percent integer)
returns text
language plpgsql
security definer
set search_path = public
as $fn$
declare
  new_code text;
begin
  if auth.uid() is null or not public.has_role(auth.uid(), 'admin'::public.app_role) then
    raise exception 'Only a SIPORA admin can issue reward codes';
  end if;
  if _user_id is null or not exists (select 1 from auth.users where id = _user_id) then
    raise exception 'Customer account not found';
  end if;
  if _percent is null or _percent < 1 or _percent > 50 then
    raise exception 'Reward percentage must be between 1 and 50';
  end if;

  new_code := upper('SPDR-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
  insert into public.game_discount_codes (code, user_id, percent)
  values (new_code, _user_id, _percent);
  return new_code;
end;
$fn$;

revoke all on function public.admin_issue_game_discount(uuid, integer) from public, anon;
grant execute on function public.admin_issue_game_discount(uuid, integer) to authenticated;

create or replace function public.preview_game_discount(_code text)
returns integer
language plpgsql
security definer
set search_path = public
as $fn$
declare
  pct integer;
begin
  if auth.uid() is null then
    raise exception 'Please sign in';
  end if;
  if nullif(btrim(_code), '') is null then
    raise exception 'Enter a reward code';
  end if;

  select percent into pct
  from public.game_discount_codes
  where code = upper(btrim(_code))
    and user_id = auth.uid()
    and used_order_id is null;

  if not found then
    raise exception 'This code is invalid, belongs to another account, or has already been used';
  end if;
  return pct;
end;
$fn$;

revoke all on function public.preview_game_discount(text) from public, anon;
grant execute on function public.preview_game_discount(text) to authenticated;

create or replace function public.place_order_with_game(
  _customer_name text,
  _phone text,
  _address text,
  _latitude double precision,
  _longitude double precision,
  _notes text,
  _payment_method public.payment_method,
  _instapay_reference text,
  _instapay_screenshot_path text,
  _items jsonb,
  _game_code text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $fn$
declare
  uid uuid := auth.uid();
  reward public.game_discount_codes%rowtype;
  result jsonb;
  v_order_id uuid;
  single_total integer;
  game_discount integer;
  existing_discount integer;
  final_total integer;
begin
  if uid is null then
    raise exception 'Please sign in';
  end if;

  if nullif(btrim(_game_code), '') is null then
    return public.place_order(
      _customer_name, _phone, _address, _latitude, _longitude, _notes,
      _payment_method, _instapay_reference, _instapay_screenshot_path, _items
    );
  end if;

  select * into reward
  from public.game_discount_codes
  where code = upper(btrim(_game_code))
    and user_id = uid
    and used_order_id is null
  for update;

  if not found then
    raise exception 'This code is invalid, belongs to another account, or has already been used';
  end if;

  -- The existing order function remains the source of truth for prices, bundles,
  -- stock, shipping, payment validation, and the loyalty discount.
  result := public.place_order(
    _customer_name, _phone, _address, _latitude, _longitude, _notes,
    _payment_method, _instapay_reference, _instapay_screenshot_path, _items
  );
  v_order_id := (result->>'id')::uuid;

  select coalesce(sum(unit_price_egp * quantity), 0)::integer
    into single_total
  from public.order_items
  where order_items.order_id = v_order_id
    and bundle_id is null;

  if single_total <= 0 then
    raise exception 'Spider Rush codes apply to individual bottles only, not bundles';
  end if;

  select coalesce(discount_egp, 0)
    into existing_discount
  from public.orders
  where id = v_order_id;

  game_discount := round(single_total * reward.percent / 100.0);

  -- Best discount wins; the game code is consumed only when it actually improves
  -- the discount. Bundles and delivery are excluded from single_total.
  if game_discount > existing_discount then
    update public.orders
    set discount_percent = reward.percent,
        discount_egp = game_discount,
        total_egp = total_egp + existing_discount - game_discount
    where id = v_order_id;

    update public.game_discount_codes
    set used_order_id = v_order_id, used_at = now()
    where id = reward.id;
  end if;

  select total_egp into final_total
  from public.orders
  where id = v_order_id;

  return result || jsonb_build_object('total_egp', final_total);
end;
$fn$;

revoke all on function public.place_order_with_game(
  text, text, text, double precision, double precision, text,
  public.payment_method, text, text, jsonb, text
) from public, anon;
grant execute on function public.place_order_with_game(
  text, text, text, double precision, double precision, text,
  public.payment_method, text, text, jsonb, text
) to authenticated;

commit;
