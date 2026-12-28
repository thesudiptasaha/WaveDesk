-- already run live (confirmed by the owner on 2026-12-28)
-- N215: Studio locations list (Setup page > Locations tab)
-- Run once in the Supabase SQL Editor (one transaction).
-- 1. Table studio_locations: the places where the station shoots (Studio 1, Studio 2, Outdoor ...). Shoot location pickers show this list plus "Other".
-- 2. Everybody active in the organisation reads. Only the Owner and Managers add and delete. A name is unique per organisation (any letter case).
-- 3. contents.shoot_location stays free text: old values and "Other" values are never touched, deleting a list entry changes no content.
-- Rollback: drop table public.studio_locations;

begin;

create table public.studio_locations (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null default public.my_org_id() references public.organizations(id) on delete cascade,
  name text not null,
  created_by uuid default public.my_member_id() references public.team_members(id) on delete set null,
  created_at timestamptz not null default now(),
  constraint studio_locations_name_len check (char_length(btrim(name)) between 1 and 120)
);
create unique index studio_locations_org_name_uq on public.studio_locations (organization_id, lower(btrim(name)));

alter table public.studio_locations enable row level security;

create policy studio_locations_select on public.studio_locations for select to authenticated
  using (organization_id = my_org_id() and i_am_active());
create policy studio_locations_insert on public.studio_locations for insert to authenticated
  with check (organization_id = my_org_id() and i_am_active() and is_manager());
create policy studio_locations_delete on public.studio_locations for delete to authenticated
  using (organization_id = my_org_id() and i_am_active() and is_manager());

grant select, insert, delete on public.studio_locations to authenticated;

commit;
