-- already run live (confirmed by the owner on 2026-12-28)
-- N214: Digital Asset Directory (Directory page > Digital Assets tab)
-- Run once in the Supabase SQL Editor (one transaction).
-- 1. Table digital_assets: where the station keeps its shared files (graphics assets, archive footage, software repositories ...).
--    Each entry: title, category, location (a folder path or a link, copied by people), note.
-- 2. Everybody active in the organisation (staff, not external) can read. Only the Owner and Managers add, change and delete.
-- 3. updated_at / updated_by are set by a trigger. Nothing else is touched.
-- Rollback: drop table public.digital_assets; drop function public.digital_assets_touch();

begin;

create table public.digital_assets (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null default public.my_org_id() references public.organizations(id) on delete cascade,
  title text not null,
  category text not null default 'other',
  location text not null,
  note text,
  created_by uuid default public.my_member_id() references public.team_members(id) on delete set null,
  updated_by uuid references public.team_members(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint digital_assets_category check (category in ('graphics','archive_footage','software','fonts','music_sound','templates','other')),
  constraint digital_assets_title_len check (char_length(btrim(title)) between 1 and 150),
  constraint digital_assets_location_len check (char_length(btrim(location)) between 1 and 1000),
  constraint digital_assets_note_len check (note is null or char_length(note) <= 2000)
);
create index digital_assets_org_idx on public.digital_assets (organization_id, category, title);

create or replace function public.digital_assets_touch()
returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  new.updated_by := public.my_member_id();
  return new;
end;
$$;
create trigger digital_assets_touch_trg before update on public.digital_assets
  for each row execute function public.digital_assets_touch();

alter table public.digital_assets enable row level security;

create policy digital_assets_select on public.digital_assets for select to authenticated
  using (
    organization_id = my_org_id() and i_am_active()
    and exists (select 1 from public.team_members t where t.auth_user_id = auth.uid() and t.active and t.member_type = 'staff')
  );
create policy digital_assets_insert on public.digital_assets for insert to authenticated
  with check (organization_id = my_org_id() and i_am_active() and is_manager());
create policy digital_assets_update on public.digital_assets for update to authenticated
  using (organization_id = my_org_id() and i_am_active() and is_manager())
  with check (organization_id = my_org_id() and i_am_active() and is_manager());
create policy digital_assets_delete on public.digital_assets for delete to authenticated
  using (organization_id = my_org_id() and i_am_active() and is_manager());

grant select, insert, update, delete on public.digital_assets to authenticated;

commit;
