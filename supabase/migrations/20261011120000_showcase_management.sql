-- Completed projects ("before/after" showcase) managed by the developer (PLAN.md §15 step 14).

-- Which standard apartment type the representative apartment was copied from, so the edit form can show it.
-- The layout itself stays copied in representative_apartment (a later change to the type library doesn't alter it).
alter table public.completed_projects
  add column representative_type_id uuid references public.apartment_types (id) on delete set null;

-- Residents (and developers) see only their own company's completed projects; admins keep admin_all.
drop policy showcase_read on public.completed_projects;
create policy showcase_read on public.completed_projects for select to authenticated
  using (company_id = public.app_company_id());

-- Developers manage their own company's showcase.
create policy developer_showcase on public.completed_projects for all to authenticated
  using (public.app_role() = 'developer' and company_id = public.app_company_id())
  with check (public.app_role() = 'developer' and company_id = public.app_company_id());
