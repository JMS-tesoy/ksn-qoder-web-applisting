-- Shared listing photos: public-read catalog bucket with owner-scoped writes
-- for active agents. Catalog photos are uploaded by service_role.
-- Rollback: drop policies ksn_listing_photos_* on storage.objects; remove the
-- bucket (after reverting any storage URLs written into listings.images).

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'listing-photos',
  'listing-photos',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy ksn_listing_photos_select_public
  on storage.objects
  for select
  to anon, authenticated
  using (bucket_id = 'listing-photos');

create policy ksn_listing_photos_insert_own
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'listing-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and (select private.is_active_agent())
  );

create policy ksn_listing_photos_update_own
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'listing-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and (select private.is_active_agent())
  )
  with check (
    bucket_id = 'listing-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and (select private.is_active_agent())
  );

create policy ksn_listing_photos_delete_own
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'listing-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and (select private.is_active_agent())
  );
