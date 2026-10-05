-- One row per login code emailed, so the server can rate-limit sends (lib/auth/actions.ts) and protect the email quota.
-- Server-only: RLS on with no policies, so only the secret key can read or write it.
create table public.login_code_requests (
  id bigint generated always as identity primary key,
  email text not null,
  created_at timestamptz not null default now()
);
create index login_code_requests_email_created_at_idx on public.login_code_requests (email, created_at desc);
create index login_code_requests_created_at_idx on public.login_code_requests (created_at);

alter table public.login_code_requests enable row level security;
