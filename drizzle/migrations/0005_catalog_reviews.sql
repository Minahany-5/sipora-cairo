-- Apply after 0004 on the SAME Supabase database used by the shop.
alter table public.products add column if not exists gallery_paths text[] not null default '{}';
-- Existing primary image remains unchanged. Gallery paths refer to product-images.
drop policy "Visitors view photos of visible products" on storage.objects;
create policy "Visitors view photos of visible products" on storage.objects for select to anon
using (bucket_id='product-images' and exists (
 select 1 from public.products p where p.is_visible and (p.image_path=objects.name or objects.name=any(p.gallery_paths))
));
drop policy "Read visible product photos; payment screenshots owner and admin only" on storage.objects;
create policy "Read visible product photos; payment screenshots owner and admin only" on storage.objects for select to authenticated
using ((bucket_id='product-images' and (
 exists (select 1 from public.products p where p.is_visible and (p.image_path=objects.name or objects.name=any(p.gallery_paths)))
 or (select public.has_role((select auth.uid()), 'admin'))
)) or (bucket_id='payment-proofs' and (
 (storage.foldername(objects.name))[1]=((select auth.uid())::text)
 or (select public.has_role((select auth.uid()), 'admin'))
)));

create table public.product_reviews (
 id uuid primary key default gen_random_uuid(),
 product_id uuid not null references public.products(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 rating integer not null check (rating between 1 and 5),
 comment text not null default '' check (char_length(comment)<=1000),
 approved boolean not null default false,
 created_at timestamptz not null default now(),
 unique(product_id,user_id)
);
alter table public.product_reviews enable row level security;
grant select on public.product_reviews to anon, authenticated;
grant insert, update, delete on public.product_reviews to authenticated;
create policy "Read approved reviews" on public.product_reviews for select to anon, authenticated
using (approved and exists(select 1 from public.products p where p.id=product_id and p.is_visible));
create policy "Read own or moderate reviews" on public.product_reviews for select to authenticated
using (user_id=(select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));
create policy "Create own review" on public.product_reviews for insert to authenticated
with check (user_id=(select auth.uid()) and not approved and exists(select 1 from public.products p where p.id=product_id and p.is_visible));
create policy "Edit own review" on public.product_reviews for update to authenticated
using (user_id=(select auth.uid())) with check (user_id=(select auth.uid()));
create policy "Moderate reviews" on public.product_reviews for update to authenticated
using ((select public.has_role((select auth.uid()), 'admin'))) with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Delete own or moderate" on public.product_reviews for delete to authenticated
using (user_id=(select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));
-- Prevent authors from approving their own edits or changing review ownership.
create function public.guard_review_edit() returns trigger language plpgsql set search_path=public as $$
begin
 if not coalesce(public.has_role(auth.uid(), 'admin'),false) then
  if tg_op='UPDATE' then
   if new.id<>old.id or new.user_id<>old.user_id or new.product_id<>old.product_id or new.created_at<>old.created_at then
    raise exception 'Review identity cannot be changed';
   end if;
   new.approved := false;
  else
   new.approved := false; new.created_at := now();
  end if;
 end if;
 return new;
end $$;
create trigger guard_review_edit before insert or update on public.product_reviews for each row execute function public.guard_review_edit();

-- Allow campaign artwork in the same private image bucket.
drop policy "Visitors view photos of visible products" on storage.objects;
create policy "Visitors view photos of visible products" on storage.objects for select to anon
using (bucket_id='product-images' and (
 exists(select 1 from public.products p where p.is_visible and (p.image_path=objects.name or objects.name=any(p.gallery_paths)))
 or exists(select 1 from public.bundles b where b.image_path=objects.name and b.is_active and now() between b.starts_at and b.ends_at)
));
drop policy "Read visible product photos; payment screenshots owner and admin only" on storage.objects;
create policy "Read visible product photos; payment screenshots owner and admin only" on storage.objects for select to authenticated
using ((bucket_id='product-images' and (
 exists(select 1 from public.products p where p.is_visible and (p.image_path=objects.name or objects.name=any(p.gallery_paths)))
 or exists(select 1 from public.bundles b where b.image_path=objects.name and b.is_active and now() between b.starts_at and b.ends_at)
 or (select public.has_role((select auth.uid()),'admin'))
)) or (bucket_id='payment-proofs' and ((storage.foldername(objects.name))[1]=((select auth.uid())::text)
 or (select public.has_role((select auth.uid()),'admin'))));

-- Atomic bundle editor. Runs with caller permissions and existing RLS.
create function public.save_catalog_bundle(_id uuid, _name text, _tagline text, _price integer,
 _free boolean, _active boolean, _start timestamptz, _end timestamptz,
 _quantity integer, _image text, _extra text[], _items jsonb)
returns uuid language plpgsql security invoker set search_path=public as $$
declare bid uuid; item jsonb;
begin
 if not coalesce(public.has_role(auth.uid(),'admin'),false) then raise exception 'Admin required'; end if;
 if length(trim(_name)) not between 1 and 120 or _price<0 or _end<=_start or
    jsonb_typeof(_items)<>'array' or jsonb_array_length(_items) not between 1 and 30 then
   raise exception 'Invalid bundle details';
 end if;
 if _id is null then
  insert into public.bundles(slug,name,tagline,price_egp,free_shipping,is_active,starts_at,ends_at,quantity_total,image_path,extra_items)
  values ('offer-'||gen_random_uuid()::text,trim(_name),_tagline,_price,_free,_active,_start,_end,_quantity,_image,_extra) returning id into bid;
 else
  select id into bid from public.bundles where id=_id for update;
  if bid is null then raise exception 'Bundle not found'; end if;
  if exists(select 1 from public.bundles where id=bid and _quantity is not null and quantity_sold>_quantity) then raise exception 'Quantity below sold units'; end if;
  update public.bundles set name=trim(_name),tagline=_tagline,price_egp=_price,free_shipping=_free,
    is_active=_active,starts_at=_start,ends_at=_end,quantity_total=_quantity,image_path=_image,extra_items=_extra where id=bid;
  delete from public.bundle_items where bundle_id=bid;
 end if;
 for item in select * from jsonb_array_elements(_items) loop
  if not exists(select 1 from public.products p where p.id=(item->>'product_id')::uuid and (item->>'size_ml')::integer=any(p.sizes_ml)) then
   raise exception 'Invalid product or size';
  end if;
  insert into public.bundle_items(bundle_id,product_id,size_ml) values(bid,(item->>'product_id')::uuid,(item->>'size_ml')::integer);
 end loop;
 return bid;
end $$;
revoke all on function public.save_catalog_bundle(uuid,text,text,integer,boolean,boolean,timestamptz,timestamptz,integer,text,text[],jsonb) from public, anon;
grant execute on function public.save_catalog_bundle(uuid,text,text,integer,boolean,boolean,timestamptz,timestamptz,integer,text,text[],jsonb) to authenticated;
