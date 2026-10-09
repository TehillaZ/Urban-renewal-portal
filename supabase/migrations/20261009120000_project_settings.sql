-- Project creation and settings from the developer screens (PLAN.md §15 step 2).

alter table public.projects add column description text not null default '';
-- Signing percentage the developer aims for before moving on (the settings tab offers 66 / 80 / 100).
alter table public.projects add column signature_target integer not null default 80 check (signature_target between 1 and 100);

-- New audit event: a project was created from the app.
alter table public.events drop constraint events_type_check;
alter table public.events add constraint events_type_check check (
  type in ('signature', 'signature_reset', 'stage_change', 'document_upload', 'invite', 'login', 'view_document', 'project_created')
);
