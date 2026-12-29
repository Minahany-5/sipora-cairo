-- SIPORA Spider Rush: admin-only reward-code issuance
-- Run in Supabase SQL Editor after game_discount_codes exists.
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
  if _user_id is null then
    raise exception 'Choose a customer';
  end if;
  if _percent is null or _percent < 1 or _percent > 50 then
    raise exception 'Reward percentage must be between 1 and 50';
  end if;
  if not exists (select 1 from auth.users where id = _user_id) then
    raise exception 'Customer account not found';
  end if;

  new_code := upper('SPDR-' || substr(md5(gen_random_uuid()::text), 1, 8));
  insert into public.game_discount_codes (code, user_id, percent)
  values (new_code, _user_id, _percent);
  return new_code;
end;
$fn$;

revoke all on function public.admin_issue_game_discount(uuid, integer) from public, anon;
grant execute on function public.admin_issue_game_discount(uuid, integer) to authenticated;
