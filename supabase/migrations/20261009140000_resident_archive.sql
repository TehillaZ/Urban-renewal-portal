-- Full resident management (PLAN.md §15 step 4).

-- A resident who signed is never deleted (the signature is a legal record); the developer archives them instead.
-- Archived residents can't log in and don't count in the project's signing totals.
alter table public.residents add column archived_at timestamptz;

create or replace function public.refresh_project_signature_stats(p_project_id uuid)
returns void
language sql
security definer
set search_path = public
as $$
  update public.projects p
  set total_residents = stats.total,
      signed_count = stats.signed,
      signature_percentage = case when stats.total = 0 then 0 else round(stats.signed * 100.0 / stats.total, 2) end
  from (
    select count(*)::int as total, count(*) filter (where r.signed)::int as signed
    from public.residents r
    join public.buildings b on b.id = r.building_id
    where b.project_id = p_project_id and r.archived_at is null
  ) stats
  where p.id = p_project_id;
$$;

-- Recount when a resident is archived or restored, too.
drop trigger residents_signature_stats on public.residents;
create trigger residents_signature_stats
after insert or delete or update of signed, building_id, archived_at on public.residents
for each row execute function public.on_residents_changed();

-- A developer may record a signature given outside the app (e.g. on paper) — only marked as manual.
-- The signatures trigger then marks the resident signed and logs the event, exactly like an in-app signature.
create policy developer_signatures_manual_insert on public.signatures for insert to authenticated
  with check (
    signature_data ->> 'method' = 'manual'
    and resident_id in (
      select r.id from public.residents r join public.buildings b on b.id = r.building_id
      where b.project_id in (select public.app_developer_project_ids())
    )
  );

-- Signed → not signed (a developer correcting a status, or the demo reset) is logged; signature rows are kept.
create or replace function public.on_resident_unsigned()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.events (project_id, type, description, metadata)
  select b.project_id, 'signature_reset', 'סימון החתימה של ' || new.name || ' בוטל', jsonb_build_object('resident_id', new.id)
  from public.buildings b where b.id = new.building_id;
  return new;
end;
$$;

create trigger residents_after_unsigned
after update of signed on public.residents
for each row when (old.signed and not new.signed)
execute function public.on_resident_unsigned();
