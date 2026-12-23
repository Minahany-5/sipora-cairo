drop policy "Visitors view photos of visible products" on storage.objects;
create policy "Visitors view photos of visible products" on storage.objects
  for select to anon
  using (
    bucket_id = 'product-images'
    and exists (select 1 from public.products p where p.image_path = objects.name and p.is_visible)
  );

drop policy "Read visible product photos; payment screenshots owner and admin only" on storage.objects;
create policy "Read visible product photos; payment screenshots owner and admin only" on storage.objects
  for select to authenticated
  using (
    (
      bucket_id = 'product-images'
      and (
        exists (select 1 from public.products p where p.image_path = objects.name and p.is_visible)
        or (select public.has_role((select auth.uid()), 'admin'))
      )
    )
    or (
      bucket_id = 'payment-proofs'
      and (
        (storage.foldername(objects.name))[1] = ((select auth.uid()))::text
        or (select public.has_role((select auth.uid()), 'admin'))
      )
    )
  );