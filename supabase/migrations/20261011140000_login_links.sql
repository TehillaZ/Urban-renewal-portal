-- Personal login links (invitation links): a developer (for a resident) or an admin (for staff) creates a link and
-- sends it themselves (WhatsApp/SMS), so people can log in while Resend can only email the account owner.
-- Only a SHA-256 hash of the token is stored; a link works once and expires (lib/auth/loginLinks.ts).
-- No RLS policies: only the server (service role) reads or writes this table.

create table public.login_links (
  id uuid primary key default gen_random_uuid(),
  token_hash text not null unique,
  email text not null check (email = lower(email)),
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  used_at timestamptz
);
create index login_links_email_idx on public.login_links (email);

alter table public.login_links enable row level security;
