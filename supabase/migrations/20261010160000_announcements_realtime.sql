-- Updates to residents + live screens (PLAN.md §15 step 13).

-- A developer's update to residents is an "announcement" event (subject, message and audience in metadata).
alter table public.events drop constraint events_type_check;
alter table public.events add constraint events_type_check check (
  type in ('signature', 'signature_reset', 'stage_change', 'document_upload', 'invite', 'login', 'view_document', 'project_created', 'email', 'announcement')
);

-- Residents read their own project's updates: the developer's announcements and stage changes — nothing else
-- (logins, emails and other residents' signatures stay hidden). Which announcement is meant for which resident
-- (all / a building / not signed yet) is filtered by the app.
create policy resident_updates_read on public.events for select to authenticated
  using (project_id = public.app_resident_project_id() and type in ('stage_change', 'announcement'));

-- Live screens: the browser listens for project changes (signing %) and new events. Realtime applies the same RLS
-- policies, so every user only receives rows they may read.
alter publication supabase_realtime add table public.projects, public.events;
