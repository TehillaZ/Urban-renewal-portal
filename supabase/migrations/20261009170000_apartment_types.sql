-- Future apartment setup (PLAN.md §15 step 7, decision 4: ready-made apartment types, no drawing editor).

-- Standard apartment layouts shared by all projects. A layout (rooms + doors/windows) drives the resident's
-- floor plan and 3D tour; the developer picks a type for each resident and fills in the numbers.
-- Without a drawing editor nobody creates layouts in the app, so the library is managed by the platform (seed / admin).
create table public.apartment_types (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  rooms jsonb not null,
  openings jsonb not null,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

alter table public.apartment_types enable row level security;
create policy admin_all on public.apartment_types for all to authenticated using (public.app_role() = 'admin') with check (public.app_role() = 'admin');
create policy apartment_types_read on public.apartment_types for select to authenticated using (true);

-- Which type a resident's apartment was set up from. Its rooms/openings are copied into the apartment row,
-- so changing the library later never changes an apartment a resident already saw.
alter table public.apartments_future add column apartment_type_id uuid references public.apartment_types (id) on delete set null;
