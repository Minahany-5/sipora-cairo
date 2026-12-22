create policy "Visitors view product photos" on storage.objects
  for select to anon
  using (bucket_id = 'product-images');
drop policy "Payment screenshots: owner and admin only" on storage.objects;
create policy "Read product photos; payment screenshots owner and admin only" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'product-images'
    or (
      bucket_id = 'payment-proofs'
      and (
        (storage.foldername(name))[1] = (select auth.uid())::text
        or (select public.has_role((select auth.uid()), 'admin'))
      )
    )
  );