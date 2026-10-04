-- Core schema for the Pinuy-Binuy portal (see PLAN.md §5).
-- Shapes follow the UI's data types (lib/mock/data.ts) so screens can switch from mock to Supabase unchanged.

create extension if not exists pgcrypto;

-- Tenant: the developer company.
create table public.companies (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  logo_url text,
  created_at timestamptz not null default now()
);

-- Role + tenant for an authenticated user (auth.users). Used by RLS once real login is enabled.
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role text not null check (role in ('resident', 'developer', 'admin')),
  company_id uuid references public.companies (id),
  created_at timestamptz not null default now()
);

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies (id),
  name text not null,
  status text not null default 'draft' check (status in ('draft', 'active', 'signing', 'construction', 'completed')),
  progress_stage text not null,
  -- [{ stage, completed, current? }] — rendered by the resident timeline.
  timeline jsonb not null default '[]'::jsonb,
  -- Maintained by trigger from residents (see triggers migration).
  total_residents integer not null default 0,
  signed_count integer not null default 0,
  signature_percentage numeric(5, 2) not null default 0,
  created_at timestamptz not null default now()
);

create table public.buildings (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  address text not null,
  floors integer not null,
  created_at timestamptz not null default now()
);
create index buildings_project_id_idx on public.buildings (project_id);

create table public.residents (
  id uuid primary key default gen_random_uuid(),
  -- Linked when the resident first logs in with real auth.
  user_id uuid unique references auth.users (id) on delete set null,
  building_id uuid not null references public.buildings (id) on delete cascade,
  name text not null,
  phone text not null unique,
  apartment_number text not null,
  signed boolean not null default false,
  signed_at timestamptz,
  created_at timestamptz not null default now(),
  unique (building_id, apartment_number)
);
create index residents_building_id_idx on public.residents (building_id);

-- The resident's future apartment. rooms/openings drive the 2D plan and the 3D tour.
create table public.apartments_future (
  id uuid primary key default gen_random_uuid(),
  resident_id uuid not null unique references public.residents (id) on delete cascade,
  size_before numeric not null,
  size_after numeric not null,
  rooms_before integer not null,
  rooms_after integer not null,
  balcony boolean not null default false,
  balcony_size numeric,
  parking boolean not null default false,
  mamad boolean not null default false,
  model_3d_url text,
  render_fallback_url text not null,
  rooms jsonb not null default '[]'::jsonb,
  openings jsonb not null default '[]'::jsonb
);

create table public.documents (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  title text not null,
  type text not null check (type in ('agreement', 'plan', 'info', 'other')),
  description text not null default '',
  requires_signature boolean not null default false,
  file_url text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);
create index documents_project_id_idx on public.documents (project_id);

-- Immutable signing record (audit): image + hash, time, IP, user agent.
create table public.signatures (
  id uuid primary key default gen_random_uuid(),
  resident_id uuid not null references public.residents (id) on delete cascade,
  document_id uuid references public.documents (id) on delete set null,
  signed_at timestamptz not null default now(),
  signature_data jsonb not null,
  ip_address text,
  user_agent text
);
create index signatures_resident_id_idx on public.signatures (resident_id);

-- Audit log of meaningful actions.
create table public.events (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  type text not null check (type in ('signature', 'signature_reset', 'stage_change', 'document_upload', 'invite', 'login', 'view_document')),
  description text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index events_project_id_created_at_idx on public.events (project_id, created_at desc);

-- Completed projects showcase. `representative_apartment` is an example layout, never a specific resident's home.
create table public.completed_projects (
  id text primary key, -- URL slug, e.g. /completed-projects/cp1
  company_id uuid not null references public.companies (id) on delete cascade,
  name text not null,
  category text not null check (category in ('מגורים', 'מסחרי')),
  duration text not null,
  units integer not null,
  before_image_url text not null,
  after_image_url text not null,
  representative_apartment jsonb,
  sort_order integer not null default 0
);
