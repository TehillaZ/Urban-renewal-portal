-- New project → "project_created" event. A trigger (like the other audit events), because developers may only read events.
create or replace function public.on_project_created()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.events (project_id, type, description, metadata)
  values (new.id, 'project_created', 'הפרויקט "' || new.name || '" נוצר', jsonb_build_object('stage', new.progress_stage));
  return new;
end;
$$;

create trigger projects_after_insert
after insert on public.projects
for each row execute function public.on_project_created();
