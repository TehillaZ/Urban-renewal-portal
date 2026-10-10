-- Company settings (PLAN.md §15 step 8): contact email, notification preferences, and a folder for the logo.

alter table public.companies
  add column contact_email text,
  -- Which emails the company sends (step 12). Keys match lib/data/companySettings.ts.
  add column notification_settings jsonb not null default '{"resident_invite": true, "stage_update": true, "signature_alert": true}'::jsonb;

-- Developers edit their own company (admins already can, through admin_all).
create policy developer_company_update on public.companies for update to authenticated
  using (public.app_role() = 'developer' and id = public.app_company_id())
  with check (public.app_role() = 'developer' and id = public.app_company_id());

-- The logo belongs to the company, not to a project, so it lives under <company_id>/company/... — developers may
-- manage that folder of their own company too.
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
      and (
        (storage.foldername(object_name))[2] = 'company'
        or (storage.foldername(object_name))[2] in (select id::text from public.app_developer_project_ids() as id)
      )
    )
$$;
