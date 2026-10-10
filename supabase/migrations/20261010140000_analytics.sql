-- Real analytics (PLAN.md §15 step 11). Signatures are counted from residents.signed_at — it covers signatures made
-- in the app, manual ones and the seed (the signatures table only has the app's). Archived residents are left out.
-- Months are calendar months in Israel time.

-- The last 6 months as Israel-time month starts, oldest first.
create or replace function public.recent_months()
returns setof timestamp language sql stable as $$
  select generate_series(
    date_trunc('month', now() at time zone 'Asia/Jerusalem') - interval '5 months',
    date_trunc('month', now() at time zone 'Asia/Jerusalem'),
    interval '1 month'
  )
$$;

-- Admin analytics screen, in one call. Null for anyone but an admin.
create or replace function public.admin_analytics()
returns jsonb language sql stable security definer set search_path = public as $$
  select case when public.app_role() = 'admin' then jsonb_build_object(
    'signatures_by_month', (
      select jsonb_agg(jsonb_build_object(
        'month', to_char(m, 'YYYY-MM'),
        'count', (
          select count(*) from public.residents r
          where r.archived_at is null and r.signed
            and (r.signed_at at time zone 'Asia/Jerusalem') >= m
            and (r.signed_at at time zone 'Asia/Jerusalem') < m + interval '1 month'
        )
      ) order by m)
      from public.recent_months() as m
    ),
    'projects_by_status', (
      select coalesce(jsonb_object_agg(status, total), '{}'::jsonb)
      from (select status, count(*) as total from public.projects group by status) as s
    ),
    'residents', (select count(*) from public.residents where archived_at is null),
    -- Residents with a login event (lib/auth/session.ts) in the last 30 days.
    'active_residents', (
      select count(distinct e.metadata ->> 'resident_id') from public.events e
      join public.residents r on r.id::text = e.metadata ->> 'resident_id' and r.archived_at is null
      where e.type = 'login' and e.created_at > now() - interval '30 days'
    )
  ) end
$$;

-- A project's signing progress: signed residents by the end of each of the last 6 months, out of today's residents.
-- Runs as the caller, so RLS limits it to projects they may see.
create or replace function public.project_signing_progress(target_project uuid)
returns table (month text, signed bigint, total bigint) language sql stable set search_path = public as $$
  with project_residents as (
    select r.signed, r.signed_at from public.residents r
    join public.buildings b on b.id = r.building_id
    where b.project_id = target_project and r.archived_at is null
  )
  select
    to_char(m, 'YYYY-MM'),
    (select count(*) from project_residents where signed and (signed_at at time zone 'Asia/Jerusalem') < m + interval '1 month'),
    (select count(*) from project_residents)
  from public.recent_months() as m
  order by m
$$;
