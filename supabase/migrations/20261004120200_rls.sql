-- Row Level Security. Every table is locked by default; policies grant access per role (PLAN.md §2).
-- The anon role gets nothing. The server (service role) bypasses RLS; these policies protect
-- direct client access once real Supabase Auth login is switched on.

-- Helpers run as definer so policies can read profiles/residents without recursive RLS checks.
create or replace function public.app_role()
returns text language sql stable security definer set search_path = public as $$
  select role from public.profiles where id = auth.uid()
$$;

create or replace function public.app_company_id()
returns uuid language sql stable security definer set search_path = public as $$
  select company_id from public.profiles where id = auth.uid()
$$;

create or replace function public.app_resident_id()
returns uuid language sql stable security definer set search_path = public as $$
  select id from public.residents where user_id = auth.uid()
$$;

create or replace function public.app_resident_project_id()
returns uuid language sql stable security definer set search_path = public as $$
  select b.project_id from public.residents r join public.buildings b on b.id = r.building_id where r.user_id = auth.uid()
$$;

-- Projects a developer may manage (their company's).
create or replace function public.app_developer_project_ids()
returns setof uuid language sql stable security definer set search_path = public as $$
  select p.id from public.projects p where p.company_id = public.app_company_id() and public.app_role() = 'developer'
$$;

alter table public.companies enable row level security;
alter table public.profiles enable row level security;
alter table public.projects enable row level security;
alter table public.buildings enable row level security;
alter table public.residents enable row level security;
alter table public.apartments_future enable row level security;
alter table public.documents enable row level security;
alter table public.signatures enable row level security;
alter table public.events enable row level security;
alter table public.completed_projects enable row level security;

-- Admin: everything.
create policy admin_all on public.companies for all to authenticated using (public.app_role() = 'admin') with check (public.app_role() = 'admin');
create policy admin_all on public.profiles for all to authenticated using (public.app_role() = 'admin') with check (public.app_role() = 'admin');
create policy admin_all on public.projects for all to authenticated using (public.app_role() = 'admin') with check (public.app_role() = 'admin');
create policy admin_all on public.buildings for all to authenticated using (public.app_role() = 'admin') with check (public.app_role() = 'admin');
create policy admin_all on public.residents for all to authenticated using (public.app_role() = 'admin') with check (public.app_role() = 'admin');
create policy admin_all on public.apartments_future for all to authenticated using (public.app_role() = 'admin') with check (public.app_role() = 'admin');
create policy admin_all on public.documents for all to authenticated using (public.app_role() = 'admin') with check (public.app_role() = 'admin');
create policy admin_all on public.signatures for all to authenticated using (public.app_role() = 'admin') with check (public.app_role() = 'admin');
create policy admin_all on public.events for all to authenticated using (public.app_role() = 'admin') with check (public.app_role() = 'admin');
create policy admin_all on public.completed_projects for all to authenticated using (public.app_role() = 'admin') with check (public.app_role() = 'admin');

-- Everyone signed in: own profile; their company; the completed-projects showcase.
create policy own_profile on public.profiles for select to authenticated using (id = auth.uid());
create policy company_read on public.companies for select to authenticated using (
  id = public.app_company_id()
  or id = (select company_id from public.projects where id = public.app_resident_project_id())
);
create policy showcase_read on public.completed_projects for select to authenticated using (true);

-- Developer: full control of their company's projects and everything under them.
create policy developer_projects on public.projects for all to authenticated
  using (id in (select public.app_developer_project_ids()))
  with check (company_id = public.app_company_id() and public.app_role() = 'developer');
create policy developer_buildings on public.buildings for all to authenticated
  using (project_id in (select public.app_developer_project_ids()))
  with check (project_id in (select public.app_developer_project_ids()));
create policy developer_residents on public.residents for all to authenticated
  using (building_id in (select id from public.buildings where project_id in (select public.app_developer_project_ids())))
  with check (building_id in (select id from public.buildings where project_id in (select public.app_developer_project_ids())));
create policy developer_apartments on public.apartments_future for all to authenticated
  using (resident_id in (select r.id from public.residents r join public.buildings b on b.id = r.building_id where b.project_id in (select public.app_developer_project_ids())))
  with check (resident_id in (select r.id from public.residents r join public.buildings b on b.id = r.building_id where b.project_id in (select public.app_developer_project_ids())));
create policy developer_documents on public.documents for all to authenticated
  using (project_id in (select public.app_developer_project_ids()))
  with check (project_id in (select public.app_developer_project_ids()));
create policy developer_signatures_read on public.signatures for select to authenticated
  using (resident_id in (select r.id from public.residents r join public.buildings b on b.id = r.building_id where b.project_id in (select public.app_developer_project_ids())));
create policy developer_events_read on public.events for select to authenticated
  using (project_id in (select public.app_developer_project_ids()));

-- Resident: read their own project, row, apartment and documents; create (never edit) their own signature.
create policy resident_project on public.projects for select to authenticated using (id = public.app_resident_project_id());
create policy resident_buildings on public.buildings for select to authenticated using (project_id = public.app_resident_project_id());
create policy resident_self on public.residents for select to authenticated using (user_id = auth.uid());
create policy resident_apartment on public.apartments_future for select to authenticated using (resident_id = public.app_resident_id());
create policy resident_documents on public.documents for select to authenticated using (project_id = public.app_resident_project_id());
create policy resident_signatures_read on public.signatures for select to authenticated using (resident_id = public.app_resident_id());
create policy resident_signatures_insert on public.signatures for insert to authenticated with check (resident_id = public.app_resident_id());
