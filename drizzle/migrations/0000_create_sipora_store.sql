-- Roles
create type public.app_role as enum ('admin', 'user');

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  role public.app_role not null,
  created_at timestamptz not null default now(),
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;
create policy "Users read their own roles" on public.user_roles
  for select to authenticated using (user_id = (select auth.uid()));

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

-- Role invitations (read only by the server at sign-in)
create table public.invitations (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  role public.app_role not null,
  used_at timestamptz,
  used_by uuid,
  created_at timestamptz not null default now()
);
create unique index invitations_email_role_idx on public.invitations (lower(email), role);
grant all on public.invitations to service_role;
alter table public.invitations enable row level security;
insert into public.invitations (email, role) values ('minahany455@gmail.com', 'admin');

-- updated_at helper
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- Store settings (single row)
create table public.store_settings (
  id boolean primary key default true check (id),
  delivery_fee_egp integer not null default 80 check (delivery_fee_egp >= 0),
  loyalty_discount_percent integer not null default 25 check (loyalty_discount_percent between 0 and 100),
  instapay_number text not null default '01210033628',
  whatsapp_number text not null default '+201210033628',
  instagram_url text not null default '',
  updated_at timestamptz not null default now()
);
grant select on public.store_settings to anon, authenticated;
grant update on public.store_settings to authenticated;
grant all on public.store_settings to service_role;
alter table public.store_settings enable row level security;
create policy "Anyone can read settings" on public.store_settings
  for select to anon, authenticated using (true);
create policy "Admin updates settings" on public.store_settings
  for update to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')))
  with check ((select public.has_role((select auth.uid()), 'admin')));
create trigger store_settings_updated_at before update on public.store_settings
  for each row execute function public.set_updated_at();
insert into public.store_settings (id) values (true);

-- Products
create table public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null check (char_length(name) between 1 and 120),
  color_name text not null check (char_length(color_name) between 1 and 60),
  tile_color text not null default '#CFE6D9' check (tile_color ~ '^#[0-9A-Fa-f]{6}$'),
  sizes_ml integer[] not null default '{900,710}' check (cardinality(sizes_ml) >= 1),
  price_egp integer not null check (price_egp >= 0),
  old_price_egp integer check (old_price_egp is null or old_price_egp >= 0),
  description text not null default '',
  image_path text,
  is_visible boolean not null default true,
  is_available boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index products_visible_sort_idx on public.products (is_visible, sort_order);
grant select on public.products to anon;
grant select, insert, update on public.products to authenticated;
grant all on public.products to service_role;
alter table public.products enable row level security;
create policy "Visitors read visible products" on public.products
  for select to anon using (is_visible);
create policy "Signed-in read visible products, admin reads all" on public.products
  for select to authenticated
  using (is_visible or (select public.has_role((select auth.uid()), 'admin')));
create policy "Admin adds products" on public.products
  for insert to authenticated
  with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admin edits products" on public.products
  for update to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')))
  with check ((select public.has_role((select auth.uid()), 'admin')));
create trigger products_updated_at before update on public.products
  for each row execute function public.set_updated_at();

insert into public.products (slug, name, color_name, tile_color, sizes_ml, price_egp, old_price_egp, sort_order) values
  ('owala-freesip-sage-green', 'Owala FreeSip Sage Green', 'Sage Green', '#A9BFA2', '{900,710}', 850, 1350, 1),
  ('owala-freesip-hot-pink', 'Owala FreeSip Hot Pink', 'Hot Pink', '#F0569A', '{900,710}', 850, 1350, 2),
  ('owala-freesip-charcoal-black', 'Owala FreeSip Charcoal Black', 'Charcoal Black', '#3B3A3D', '{900,710}', 850, 1350, 3),
  ('owala-freesip-golden-ghosts', 'Owala FreeSip Golden Ghosts', 'Golden Ghosts', '#E6C36A', '{900,710}', 850, 1350, 4),
  ('owala-freesip-pink-bows', 'Owala FreeSip Pink Bows', 'Pink Bows', '#F2C6D4', '{900,710}', 850, 1350, 5),
  ('owala-freesip-blue-toile', 'Owala FreeSip Blue Toile', 'Blue Toile', '#9FB9DC', '{900,710}', 850, 1350, 6);

-- Customer profiles
create table public.profiles (
  user_id uuid primary key,
  full_name text not null default '' check (char_length(full_name) <= 120),
  phone text not null default '' check (char_length(phone) <= 30),
  address text not null default '' check (char_length(address) <= 500),
  latitude double precision check (latitude is null or latitude between -90 and 90),
  longitude double precision check (longitude is null or longitude between -180 and 180),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select, insert, update on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;
create policy "Customers read own profile" on public.profiles
  for select to authenticated using (user_id = (select auth.uid()));
create policy "Customers create own profile" on public.profiles
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "Customers edit own profile" on public.profiles
  for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

-- Orders
create type public.order_status as enum ('new', 'confirmed', 'shipped', 'delivered', 'cancelled');
create type public.payment_method as enum ('cash_on_delivery', 'instapay');
create type public.payment_status as enum ('cash_on_delivery', 'awaiting_approval', 'approved', 'rejected');

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number bigint generated always as identity (start with 1001) unique,
  user_id uuid not null,
  customer_name text not null,
  phone text not null,
  address text not null,
  latitude double precision not null,
  longitude double precision not null,
  notes text not null default '',
  subtotal_egp integer not null,
  discount_percent integer not null default 0,
  discount_egp integer not null default 0,
  delivery_fee_egp integer not null,
  total_egp integer not null,
  status public.order_status not null default 'new',
  payment_method public.payment_method not null,
  payment_status public.payment_status not null,
  instapay_reference text,
  instapay_screenshot_path text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index orders_user_created_idx on public.orders (user_id, created_at desc);
create index orders_created_idx on public.orders (created_at desc);
grant select on public.orders to authenticated;
grant update (status, payment_status) on public.orders to authenticated;
grant all on public.orders to service_role;
alter table public.orders enable row level security;
create policy "Customers read own orders, admin reads all" on public.orders
  for select to authenticated
  using (user_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));
create policy "Admin updates order and payment status" on public.orders
  for update to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')))
  with check ((select public.has_role((select auth.uid()), 'admin')));
create trigger orders_updated_at before update on public.orders
  for each row execute function public.set_updated_at();

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  product_name text not null,
  size_ml integer not null,
  unit_price_egp integer not null,
  quantity integer not null check (quantity > 0),
  created_at timestamptz not null default now()
);
create index order_items_order_idx on public.order_items (order_id);
create index order_items_product_idx on public.order_items (product_id);
grant select on public.order_items to authenticated;
grant all on public.order_items to service_role;
alter table public.order_items enable row level security;
create policy "Customers read own order items, admin reads all" on public.order_items
  for select to authenticated
  using (
    order_id in (select id from public.orders where user_id = (select auth.uid()))
    or (select public.has_role((select auth.uid()), 'admin'))
  );

-- Contact messages
create table public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 100),
  contact text not null check (char_length(btrim(contact)) between 3 and 200),
  message text not null check (char_length(btrim(message)) between 1 and 2000),
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);
create index contact_messages_created_idx on public.contact_messages (created_at desc);
grant insert on public.contact_messages to anon, authenticated;
grant select on public.contact_messages to authenticated;
grant update (is_read) on public.contact_messages to authenticated;
grant all on public.contact_messages to service_role;
alter table public.contact_messages enable row level security;
create policy "Anyone can send a message" on public.contact_messages
  for insert to anon, authenticated with check (is_read = false);
create policy "Admin reads messages" on public.contact_messages
  for select to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admin marks messages read" on public.contact_messages
  for update to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')))
  with check ((select public.has_role((select auth.uid()), 'admin')));

-- Placing an order: every amount is worked out here, never taken from the customer
create or replace function public.place_order(
  _customer_name text,
  _phone text,
  _address text,
  _latitude double precision,
  _longitude double precision,
  _notes text,
  _payment_method public.payment_method,
  _instapay_reference text,
  _instapay_screenshot_path text,
  _items jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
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
$$;
revoke execute on function public.place_order(text, text, text, double precision, double precision, text, public.payment_method, text, text, jsonb) from public, anon;
grant execute on function public.place_order(text, text, text, double precision, double precision, text, public.payment_method, text, text, jsonb) to authenticated, service_role;

-- File access
create policy "Admin uploads product photos" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'product-images' and (select public.has_role((select auth.uid()), 'admin')));
create policy "Admin replaces product photos" on storage.objects
  for update to authenticated
  using (bucket_id = 'product-images' and (select public.has_role((select auth.uid()), 'admin')))
  with check (bucket_id = 'product-images' and (select public.has_role((select auth.uid()), 'admin')));
create policy "Admin removes product photos" on storage.objects
  for delete to authenticated
  using (bucket_id = 'product-images' and (select public.has_role((select auth.uid()), 'admin')));
create policy "Customers upload their own payment screenshots" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'payment-proofs'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
create policy "Payment screenshots: owner and admin only" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'payment-proofs'
    and (
      (storage.foldername(name))[1] = (select auth.uid())::text
      or (select public.has_role((select auth.uid()), 'admin'))
    )
  );