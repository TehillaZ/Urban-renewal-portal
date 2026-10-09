-- Documents written in the app as text, no PDF files (PLAN.md §15 step 6, decision 7).

-- The document body: [{ "title": "...", "body": "..." }, ...] — sections shown to the resident (and signed, for the agreement).
alter table public.documents add column content jsonb not null default '[]'::jsonb;

-- New document → "document_upload" event (developers may only read events, so a trigger logs it).
create or replace function public.on_document_created()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.events (project_id, type, description, metadata)
  values (new.project_id, 'document_upload', 'המסמך "' || new.title || '" נוסף', jsonb_build_object('document_id', new.id));
  return new;
end;
$$;

create trigger documents_after_insert
after insert on public.documents
for each row execute function public.on_document_created();
