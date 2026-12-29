-- Coordinate with authenticated image delivery before rollout. No objects are moved.
-- Existing hosted projects must use the Storage dashboard or updateBucket first.
-- Policy changes alone cannot make public object URLs private.
do $guard$
begin
  if not exists (select 1 from storage.buckets where id = 'company-logos' and public is false) then
    raise exception 'Set company-logos to private in Storage before applying this migration';
  end if;
end $guard$;
drop policy if exists "company_logos_public_read" on storage.objects;
drop policy if exists "company_logos_select_own" on storage.objects;
create policy "company_logos_select_own" on storage.objects
for select to authenticated using (
  bucket_id = 'company-logos' and (storage.foldername(name))[1] = (select auth.uid())::text
);
