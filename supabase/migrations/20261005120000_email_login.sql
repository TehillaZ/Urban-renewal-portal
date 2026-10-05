-- Email login (Supabase Auth, email OTP). Only registered emails may log in:
--   residents.email — a resident's login email, set by the developer;
--   staff          — developer/admin emails with their role and company.
-- On first login the server links the auth user: residents.user_id and a profiles row (lib/auth/actions.ts).

-- Emails are stored lowercase so lookups are exact matches.
alter table public.residents add column email text unique check (email = lower(email));

create table public.staff (
  email text primary key check (email = lower(email)),
  role text not null check (role in ('developer', 'admin')),
  company_id uuid references public.companies (id) on delete cascade,
  created_at timestamptz not null default now(),
  check (role = 'admin' or company_id is not null)
);

alter table public.staff enable row level security;
create policy admin_all on public.staff for all to authenticated using (public.app_role() = 'admin') with check (public.app_role() = 'admin');
