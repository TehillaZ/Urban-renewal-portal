-- Company management by the admin (PLAN.md §15 step 10): disable a company instead of deleting it, and real
-- per-company numbers for the admin dashboard.

alter table public.companies add column active boolean not null default true;

-- Developers may edit their own company (step 8), but only an admin may disable or enable it.
create or replace function public.guard_company_active()
returns trigger language plpgsql set search_path = public as $$
begin
  if new.active is distinct from old.active and public.app_role() = 'developer' then
    raise exception 'only an admin can disable or enable a company';
  end if;
  return new;
end;
$$;

create trigger companies_guard_active before update on public.companies
  for each row execute function public.guard_company_active();

-- A disabled company's developers lose every role-based policy at once, and proxy.ts (which reads this same
-- function) sends them to /login. Residents keep access: their signatures are their own record.
create or replace function public.app_role()
returns text language sql stable security definer set search_path = public as $$
  select p.role
  from public.profiles p
  left join public.companies c on c.id = p.company_id
  where p.id = auth.uid() and (p.role <> 'developer' or c.active)
$$;

-- One row per company with its counts (archived residents left out). Admins only; empty for anyone else.
create or replace function public.admin_company_stats()
returns table (
  id uuid,
  name text,
  contact_email text,
  active boolean,
  projects bigint,
  residents bigint,
  signed bigint,
  staff bigint
)
language sql stable security definer set search_path = public as $$
  select
    c.id,
    c.name,
    c.contact_email,
    c.active,
    (select count(*) from public.projects p where p.company_id = c.id),
    count(r.id),
    count(r.id) filter (where r.signed),
    (select count(*) from public.staff s where s.company_id = c.id)
  from public.companies c
  left join public.projects p on p.company_id = c.id
  left join public.buildings b on b.project_id = p.id
  left join public.residents r on r.building_id = b.id and r.archived_at is null
  where public.app_role() = 'admin'
  group by c.id
  order by c.created_at, c.name
$$;
