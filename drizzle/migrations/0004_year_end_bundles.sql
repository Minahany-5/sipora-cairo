CREATE TABLE public.bundles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  tagline text NOT NULL DEFAULT '',
  extra_items text[] NOT NULL DEFAULT '{}',
  image_path text,
  price_egp integer NOT NULL CHECK (price_egp >= 0),
  free_shipping boolean NOT NULL DEFAULT true,
  starts_at timestamptz NOT NULL DEFAULT now(),
  ends_at timestamptz NOT NULL,
  quantity_total integer CHECK (quantity_total IS NULL OR quantity_total >= 0),
  quantity_sold integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX bundles_image_path_idx ON public.bundles (image_path);

CREATE TABLE public.bundle_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  bundle_id uuid NOT NULL REFERENCES public.bundles(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES public.products(id),
  size_ml integer NOT NULL CHECK (size_ml > 0),
  UNIQUE (bundle_id, product_id)
);
CREATE INDEX bundle_items_product_id_idx ON public.bundle_items (product_id);

GRANT SELECT ON public.bundles, public.bundle_items TO anon, authenticated;
GRANT INSERT, UPDATE ON public.bundles TO authenticated;
GRANT INSERT, DELETE ON public.bundle_items TO authenticated;
GRANT ALL ON public.bundles, public.bundle_items TO service_role;

ALTER TABLE public.bundles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bundle_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Visitors read running bundles" ON public.bundles FOR SELECT TO anon
  USING (is_active AND now() >= starts_at AND now() <= ends_at);
CREATE POLICY "Signed-in read running bundles, admin reads all" ON public.bundles FOR SELECT TO authenticated
  USING ((is_active AND now() >= starts_at AND now() <= ends_at)
         OR (SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)));
CREATE POLICY "Admin adds bundles" ON public.bundles FOR INSERT TO authenticated
  WITH CHECK ((SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)));
CREATE POLICY "Admin edits bundles" ON public.bundles FOR UPDATE TO authenticated
  USING ((SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)))
  WITH CHECK ((SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)));

CREATE POLICY "Anyone reads bundle bottles" ON public.bundle_items FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Admin adds bundle bottles" ON public.bundle_items FOR INSERT TO authenticated
  WITH CHECK ((SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)));
CREATE POLICY "Admin removes bundle bottles" ON public.bundle_items FOR DELETE TO authenticated
  USING ((SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)));

CREATE TRIGGER bundles_updated_at BEFORE UPDATE ON public.bundles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.order_items ADD COLUMN bundle_id uuid REFERENCES public.bundles(id);
ALTER TABLE public.order_items ADD COLUMN bundle_contents text;
CREATE INDEX order_items_bundle_id_idx ON public.order_items (bundle_id);

-- Units and revenue per bundle, cancelled orders left out. Runs with the caller's own access.
CREATE FUNCTION public.bundle_sales()
RETURNS TABLE (bundle_id uuid, units bigint, revenue_egp bigint)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public
AS $$
  select oi.bundle_id, sum(oi.quantity)::bigint, sum(oi.quantity * oi.unit_price_egp)::bigint
  from public.order_items oi
  join public.orders o on o.id = oi.order_id
  where oi.bundle_id is not null and o.status <> 'cancelled'
  group by oi.bundle_id
$$;
REVOKE EXECUTE ON FUNCTION public.bundle_sales() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.bundle_sales() TO authenticated, service_role;

-- Cancelling an order gives its bundles back; un-cancelling takes them again.
CREATE FUNCTION public.orders_restore_bundle_stock()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
declare
  _sign integer;
begin
  if new.status = 'cancelled' and old.status <> 'cancelled' then
    _sign := -1;
  elsif old.status = 'cancelled' and new.status <> 'cancelled' then
    _sign := 1;
  else
    return new;
  end if;
  update public.bundles b
    set quantity_sold = greatest(0, b.quantity_sold + _sign * s.qty)
    from (select bundle_id, sum(quantity)::integer as qty from public.order_items
          where order_id = new.id and bundle_id is not null group by bundle_id) s
    where b.id = s.bundle_id;
  return new;
end;
$$;
REVOKE EXECUTE ON FUNCTION public.orders_restore_bundle_stock() FROM public, anon, authenticated;
CREATE TRIGGER orders_bundle_stock AFTER UPDATE OF status ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.orders_restore_bundle_stock();

CREATE OR REPLACE FUNCTION public.place_order(_customer_name text, _phone text, _address text, _latitude double precision, _longitude double precision, _notes text, _payment_method payment_method, _instapay_reference text, _instapay_screenshot_path text, _items jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  _uid uuid := auth.uid();
  _settings public.store_settings%rowtype;
  _item jsonb;
  _product public.products%rowtype;
  _bundle public.bundles%rowtype;
  _contents text;
  _ok boolean;
  _size integer;
  _qty integer;
  _subtotal integer := 0;         -- single bottles, the part the loyalty discount applies to
  _bundle_subtotal integer := 0;  -- bundles, never discounted further
  _free_ship boolean := false;
  _fee integer;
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
    _qty := (_item->>'quantity')::integer;
    if _qty is null or _qty not between 1 and 20 then
      raise exception 'Quantity must be between 1 and 20';
    end if;

    if _item ? 'bundle_id' then
      -- locked so two customers cannot take the last bundle
      select * into _bundle from public.bundles where id = (_item->>'bundle_id')::uuid for update;
      if not found or not _bundle.is_active or now() < _bundle.starts_at or now() > _bundle.ends_at then
        raise exception 'This offer has ended. Please remove it from your bag.';
      end if;
      if _bundle.quantity_total is not null and _bundle.quantity_sold + _qty > _bundle.quantity_total then
        raise exception 'The bundle is sold out or fewer are left than you asked for. Please review your bag.';
      end if;
      select string_agg(p.name || ' (' || bi.size_ml || ' ml)', ' + ' order by p.name),
             bool_and(p.is_visible and p.is_available and bi.size_ml = any (p.sizes_ml)),
             min(bi.size_ml)
        into _contents, _ok, _size
        from public.bundle_items bi join public.products p on p.id = bi.product_id
        where bi.bundle_id = _bundle.id;
      if _ok is not true then
        raise exception 'Part of this bundle is not available right now. Please remove it from your bag.';
      end if;
      _contents := concat_ws(' + ', _contents, nullif(array_to_string(_bundle.extra_items, ' + '), ''));
      update public.bundles set quantity_sold = quantity_sold + _qty where id = _bundle.id;
      insert into public.order_items (order_id, product_id, product_name, size_ml, unit_price_egp, quantity, bundle_id, bundle_contents)
        values (_order_id, null, _bundle.name, _size, _bundle.price_egp, _qty, _bundle.id, _contents);
      _bundle_subtotal := _bundle_subtotal + _bundle.price_egp * _qty;
      if _bundle.free_shipping then
        _free_ship := true;
      end if;
      continue;
    end if;

    _size := (_item->>'size_ml')::integer;
    select * into _product from public.products
      where id = (_item->>'product_id')::uuid and is_visible and is_available;
    if not found or _size is null or not (_size = any (_product.sizes_ml)) then
      raise exception 'A bottle in your bag is no longer available. Please review your bag.';
    end if;
    insert into public.order_items (order_id, product_id, product_name, size_ml, unit_price_egp, quantity)
      values (_order_id, _product.id, _product.name, _size, _product.price_egp, _qty);
    _subtotal := _subtotal + _product.price_egp * _qty;
  end loop;

  -- loyalty: the customer's 3rd order (cancelled ones do not count) gets the discount on single bottles only
  select count(*) into _prior from public.orders
    where user_id = _uid and id <> _order_id and status <> 'cancelled';
  if _prior = 2 and _subtotal > 0 then
    _pct := _settings.loyalty_discount_percent;
    _discount := round(_subtotal * _pct / 100.0);
  end if;

  _fee := case when _free_ship then 0 else _settings.delivery_fee_egp end;

  update public.orders set
    subtotal_egp = _subtotal + _bundle_subtotal,
    discount_percent = _pct,
    discount_egp = _discount,
    delivery_fee_egp = _fee,
    total_egp = _subtotal + _bundle_subtotal - _discount + _fee
  where id = _order_id;

  return jsonb_build_object(
    'id', _order_id,
    'order_number', _order_number,
    'total_egp', _subtotal + _bundle_subtotal - _discount + _fee
  );
end;
$function$;

INSERT INTO public.bundles (id, slug, name, tagline, extra_items, image_path, price_egp, free_shipping, starts_at, ends_at, quantity_total, is_active)
VALUES ('b0000000-0000-4000-8000-000000002026', 'year-end-bundle-drop', 'Year-End Bundle Drop', 'Black Cherry Bottle + Bear Mug',
        ARRAY['Bear Mug'], 'bundle-year-end-2026.webp', 799, true, now(), '2026-12-31 23:59:59+02', NULL, true);
INSERT INTO public.bundle_items (bundle_id, product_id, size_ml)
VALUES ('b0000000-0000-4000-8000-000000002026', '50a05f96-258b-4832-8ff9-665602fc967b', 710);