-- File storage (PLAN.md §15 step 5). Every file lives under <company_id>/<project_id>/... in its bucket.
-- Uploads go straight from the browser to Storage with a one-time signed upload URL made by the server
-- (lib/storage/actions.ts), so large files never pass through Vercel. Creating that URL runs as the user,
-- so the insert policies below decide who may upload where.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('documents', 'documents', false, 10485760, array['application/pdf']),
  ('models-3d', 'models-3d', true, 31457280, array['model/gltf-binary', 'model/gltf+json', 'application/octet-stream']),
  ('images', 'images', true, 5242880, array['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml'])
on conflict (id) do nothing;

-- True when the current user may manage files under this object path: admins anywhere; developers only in
-- their own company's folder and one of its projects.
create or replace function public.can_manage_storage_path(object_name text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.app_role() = 'admin'
    or (
      public.app_role() = 'developer'
      and (storage.foldername(object_name))[1] = public.app_company_id()::text
      and (storage.foldername(object_name))[2] in (select id::text from public.app_developer_project_ids() as id)
    )
$$;

create policy staff_files_insert on storage.objects for insert to authenticated
  with check (bucket_id in ('documents', 'models-3d', 'images') and public.can_manage_storage_path(name));
create policy staff_files_update on storage.objects for update to authenticated
  using (bucket_id in ('documents', 'models-3d', 'images') and public.can_manage_storage_path(name));
create policy staff_files_delete on storage.objects for delete to authenticated
  using (bucket_id in ('documents', 'models-3d', 'images') and public.can_manage_storage_path(name));
create policy staff_files_read on storage.objects for select to authenticated
  using (bucket_id in ('documents', 'models-3d', 'images') and public.can_manage_storage_path(name));

-- Residents read their own project's documents (through short-lived signed URLs). Models and images are public.
create policy resident_documents_read on storage.objects for select to authenticated
  using (bucket_id = 'documents' and (storage.foldername(name))[2] = public.app_resident_project_id()::text);
