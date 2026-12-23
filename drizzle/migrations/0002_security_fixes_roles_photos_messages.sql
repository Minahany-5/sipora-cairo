-- 1. Contact messages: the database, not the sender, sets the date and the unread state
create or replace function public.contact_messages_set_defaults()
returns trigger
language plpgsql
set search_path to 'public'
as $$
begin
  new.created_at = now();
  new.is_read = false;
  return new;
end;
$$;

create trigger contact_messages_set_defaults
  before insert on public.contact_messages
  for each row execute function public.contact_messages_set_defaults();

-- 2. has_role answers only about the caller (or for trusted server code)
create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean
language sql
stable security definer
set search_path to 'public'
as $$
  select coalesce(_user_id = (select auth.uid()) or (select auth.role()) = 'service_role', false)
    and exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;

-- 3. Product photos: only photos of visible products are readable, hidden ones by the admin only
drop policy "Visitors view product photos" on storage.objects;
create policy "Visitors view photos of visible products" on storage.objects
  for select to anon
  using (
    bucket_id = 'product-images'
    and exists (select 1 from public.products p where p.image_path = name and p.is_visible)
  );

drop policy "Read product photos; payment screenshots owner and admin only" on storage.objects;
create policy "Read visible product photos; payment screenshots owner and admin only" on storage.objects
  for select to authenticated
  using (
    (
      bucket_id = 'product-images'
      and (
        exists (select 1 from public.products p where p.image_path = name and p.is_visible)
        or (select public.has_role((select auth.uid()), 'admin'))
      )
    )
    or (
      bucket_id = 'payment-proofs'
      and (
        (storage.foldername(name))[1] = ((select auth.uid()))::text
        or (select public.has_role((select auth.uid()), 'admin'))
      )
    )
  );

create index if not exists products_image_path_idx on public.products (image_path);

-- 4. An admin cannot change the status or payment of their own order
drop policy "Admin updates order and payment status" on public.orders;
create policy "Admin updates order and payment status" on public.orders
  for update to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')) and user_id <> (select auth.uid()))
  with check ((select public.has_role((select auth.uid()), 'admin')) and user_id <> (select auth.uid()));

-- 5. The admin account cannot place orders (it controls prices, the delivery fee and payment approval)
create or replace function public.place_order(_customer_name text, _phone text, _address text, _latitude double precision, _longitude double precision, _notes text, _payment_method public.payment_method, _instapay_reference text, _instapay_screenshot_path text, _items jsonb)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  _uid uuid := auth.uid();
  _settings public.store_settings%rowtype;
  _item jsonb;
  _product public.products%rowtype;
  _size integer;
  _qty integer;
  _subtotal integer := 0;
  _prior integer;
  _pct integer := 0;
  _discount integer := 0;
  _order_id uuid;
  _order_number bigint;
  _reference text := nullif(btrim(coalesce(_instapay_reference, '')), '');
  _shot text := nullif(btrim(coalesce(_instapay_screenshot_path, '')), '');
  _pay_status public.payment_status;
begin
  if _uid is null then
    raise exception 'Please sign in to place an order';
  end if;
  if exists (select 1 from public.user_roles where user_id = _uid and role = 'admin') then
    raise exception 'The admin account cannot place orders. Please use a customer account.';
  end if;
  if char_length(btrim(coalesce(_customer_name, ''))) not between 2 and 120 then
    raise exception 'Please enter your name';
  end if;
  if btrim(coalesce(_phone, '')) !~ '^\+?[0-9 ]{8,20}$' then
    raise exception 'Please enter a valid phone number';
  end if;
  if char_length(btrim(coalesce(_address, ''))) not between 5 and 500 then
    raise exception 'Please enter your delivery address';
  end if;
  if _latitude is null or _longitude is null
     or _latitude not between -90 and 90 or _longitude not between -180 and 180 then
    raise exception 'Please place the pin on the map';
  end if;
  if char_length(coalesce(_notes, '')) > 500 then
    raise exception 'The note is too long';
  end if;
  if _items is null or jsonb_typeof(_items) <> 'array'
     or jsonb_array_length(_items) not between 1 and 50 then
    raise exception 'Your bag is empty';
  end if;

  if _payment_method = 'instapay' then
    if _reference is null and _shot is null then
      raise exception 'Enter the Instapay transfer reference or upload a screenshot';
    end if;
    if _reference is not null and char_length(_reference) > 100 then
      raise exception 'The transfer reference is too long';
    end if;
    if _shot is not null and _shot not like (_uid::text || '/%') then
      raise exception 'The screenshot could not be linked to your account';
    end if;
    _pay_status := 'awaiting_approval';
  else
    _reference := null;
    _shot := null;
    _pay_status := 'cash_on_delivery';
  end if;

  -- one order at a time per customer, so the loyalty count is exact
  perform pg_advisory_xact_lock(hashtextextended(_uid::text, 0));

  select * into _settings from public.store_settings where id;

  insert into public.orders (
    user_id, customer_name, phone, address, latitude, longitude, notes,
    subtotal_egp, delivery_fee_egp, total_egp, payment_method, payment_status,
    instapay_reference, instapay_screenshot_path
  ) values (
    _uid, btrim(_customer_name), btrim(_phone), btrim(_address), _latitude, _longitude,
    btrim(coalesce(_notes, '')), 0, _settings.delivery_fee_egp, 0, _payment_method, _pay_status,
    _reference, _shot
  ) returning id, order_number into _order_id, _order_number;

  for _item in select * from jsonb_array_elements(_items) loop
    _size := (_item->>'size_ml')::integer;
    _qty := (_item->>'quantity')::integer;
    if _qty is null or _qty not between 1 and 20 then
      raise exception 'Quantity must be between 1 and 20';
    end if;
    select * into _product from public.products
      where id = (_item->>'product_id')::uuid and is_visible and is_available;
    if not found or _size is null or not (_size = any (_product.sizes_ml)) then
      raise exception 'A bottle in your bag is no longer available. Please review your bag.';
    end if;
    insert into public.order_items (order_id, product_id, product_name, size_ml, unit_price_egp, quantity)
      values (_order_id, _product.id, _product.name, _size, _product.price_egp, _qty);
    _subtotal := _subtotal + _product.price_egp * _qty;
  end loop;

  -- loyalty: the customer's 3rd order (cancelled ones do not count) gets the discount on products only
  select count(*) into _prior from public.orders
    where user_id = _uid and id <> _order_id and status <> 'cancelled';
  if _prior = 2 then
    _pct := _settings.loyalty_discount_percent;
    _discount := round(_subtotal * _pct / 100.0);
  end if;

  update public.orders set
    subtotal_egp = _subtotal,
    discount_percent = _pct,
    discount_egp = _discount,
    total_egp = _subtotal - _discount + _settings.delivery_fee_egp
  where id = _order_id;

  return jsonb_build_object(
    'id', _order_id,
    'order_number', _order_number,
    'total_egp', _subtotal - _discount + _settings.delivery_fee_egp
  );
end;
$function$;