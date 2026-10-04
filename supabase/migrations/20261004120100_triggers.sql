-- Business rules that must hold no matter which client writes the data.

-- Recompute a project's signing totals from its residents.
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
    where b.project_id = p_project_id
  ) stats
  where p.id = p_project_id;
$$;

create or replace function public.on_residents_changed()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  affected uuid;
begin
  for affected in
    select b.project_id from public.buildings b
    where b.id in (
      case when tg_op in ('INSERT', 'UPDATE') then new.building_id end,
      case when tg_op in ('UPDATE', 'DELETE') then old.building_id end
    )
  loop
    perform public.refresh_project_signature_stats(affected);
  end loop;
  return null;
end;
$$;

create trigger residents_signature_stats
after insert or delete or update of signed, building_id on public.residents
for each row execute function public.on_residents_changed();

-- A signature row is the source of truth for "signed": mark the resident and log the event in the same transaction.
create or replace function public.on_signature_created()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_project_id uuid;
  v_name text;
begin
  update public.residents
  set signed = true, signed_at = new.signed_at
  where id = new.resident_id
  returning name into v_name;

  select b.project_id into v_project_id
  from public.residents r join public.buildings b on b.id = r.building_id
  where r.id = new.resident_id;

  insert into public.events (project_id, type, description, metadata)
  values (
    v_project_id,
    'signature',
    coalesce(v_name, 'דייר') || ' חתם/ה על ההסכם',
    jsonb_build_object('resident_id', new.resident_id, 'document_id', new.document_id, 'signature_id', new.id, 'ip_address', new.ip_address)
  );
  return new;
end;
$$;

create trigger signatures_after_insert
after insert on public.signatures
for each row execute function public.on_signature_created();

-- Log stage changes (the email to residents hooks in here later — PLAN.md stage 9).
create or replace function public.on_project_stage_changed()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.events (project_id, type, description, metadata)
  values (new.id, 'stage_change', 'הפרויקט עבר לשלב ' || new.progress_stage, jsonb_build_object('from', old.progress_stage, 'to', new.progress_stage));
  return new;
end;
$$;

create trigger projects_stage_change
after update of progress_stage on public.projects
for each row when (old.progress_stage is distinct from new.progress_stage)
execute function public.on_project_stage_changed();

-- New resident → invite event (the invite email hooks in here later).
create or replace function public.on_resident_created()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.events (project_id, type, description, metadata)
  select b.project_id, 'invite', new.name || ' נוסף/ה לפרויקט', jsonb_build_object('resident_id', new.id)
  from public.buildings b where b.id = new.building_id;
  return new;
end;
$$;

create trigger residents_after_insert
after insert on public.residents
for each row execute function public.on_resident_created();
