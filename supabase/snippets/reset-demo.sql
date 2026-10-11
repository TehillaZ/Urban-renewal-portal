-- Reset after a demo rehearsal: the demo residents go back to "not signed", and the rehearsal's signature entries
-- disappear from the developer's activity list. Signing percentages update by themselves (residents trigger).
-- How: Supabase → SQL Editor → New query → paste this file → Run. Safe to run again (nothing to reset = no change).
-- To reset another resident, add their email in both lists below.

begin;

create temporary table demo_residents on commit drop as
select id from public.residents
where email in ('tehillazc@gmail.com', 'demo@renewal.demo');

-- 1. The signatures themselves (with the drawing), then the "signed" mark. The update logs a "signature reset" entry.
delete from public.signatures where resident_id in (select id from demo_residents);
update public.residents set signed = false, signed_at = null where id in (select id from demo_residents) and signed;

-- 2. Clean activity list: the rehearsal's "signed" / "signature reset" entries and today's signature emails.
delete from public.events
where type in ('signature', 'signature_reset')
  and metadata ->> 'resident_id' in (select id::text from demo_residents);
delete from public.events
where type = 'email'
  and created_at > now() - interval '1 day'
  and (description like 'מייל אישור חתימה%' or description like 'התראה ליזם על חתימה%');

commit;

-- What it looks like now (each should show signed = false):
select name, email, signed from public.residents where email in ('tehillazc@gmail.com', 'demo@renewal.demo');
