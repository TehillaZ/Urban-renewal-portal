-- Building management from the developer screens (PLAN.md §15 step 3).

-- Where the building is in the Pinuy-Binuy process (labels in lib/data/buildingStatus.ts).
alter table public.buildings add column status text not null default 'occupied'
  check (status in ('occupied', 'evacuated', 'demolished', 'construction', 'delivered'));

-- Residents are added to a building by its address, so an address may appear only once per project.
alter table public.buildings add constraint buildings_project_address_key unique (project_id, address);
