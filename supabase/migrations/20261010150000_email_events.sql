-- Project emails (PLAN.md §15 step 12) are logged as "email" events: who got it, who didn't, and why.
alter table public.events drop constraint events_type_check;
alter table public.events add constraint events_type_check check (
  type in ('signature', 'signature_reset', 'stage_change', 'document_upload', 'invite', 'login', 'view_document', 'project_created', 'email')
);
