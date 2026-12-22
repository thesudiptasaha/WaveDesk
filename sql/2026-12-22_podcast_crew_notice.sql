-- already run live (confirmed by the owner on 2026-12-22; the exact run date was not recorded)
-- Podcast crew notices (22 Dec 2026): run once in the Supabase SQL Editor.
-- (1) contents.shoot_planned_at: the planned shoot date and time (PODCAST only; changing it needs a Manager/Owner,
--     Producer or Production Manager).
-- (2) Table crew_notices: a record of who was told what, and whether the notice was late.
-- (3) Trigger on contents: when a PODCAST has a planned shoot time and a crew person is set (or the person / the time
--     changes), that person gets an in-app notification right away:
--       Set Designer (2 days ahead), Light Designer (1 day ahead), Makeup Artist (no lead time),
--       Graphic Designer (7 days ahead, only for a new podcast or a new season = episode 1).
--     If the shoot is closer than the lead time, the message says LATE NOTICE and the record is marked late. Nothing is blocked.
--     People who are not team members (outside crew) get no message; the app lists them as "tell by phone".
-- Nothing is removed. Rollback: drop trigger contents_crew_notice_trg and contents_crew_plan_guard_trg on public.contents;
--   drop function public.contents_crew_notice(); drop function public.contents_crew_plan_guard();
--   drop table public.crew_notices; alter table public.contents drop column shoot_planned_at;
begin;

alter table public.contents add column if not exists shoot_planned_at timestamptz;

create table if not exists public.crew_notices (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  content_id text not null,
  role_key text not null check (role_key in ('set_designer', 'light_designer', 'makeup_artist', 'graphic_designer')),
  person_name text not null,
  shoot_planned_at timestamptz,
  late boolean not null default false,
  source text not null default 'auto' check (source in ('auto', 'manual')),
  created_by text,
  created_at timestamptz not null default now()
);
create index if not exists crew_notices_content_idx on public.crew_notices (content_id, role_key);

alter table public.crew_notices enable row level security;
drop policy if exists "crew_notices_select" on public.crew_notices;
drop policy if exists "crew_notices_insert" on public.crew_notices;
create policy "crew_notices_select" on public.crew_notices for select to authenticated
  using (organization_id = my_org_id() and i_am_active());
create policy "crew_notices_insert" on public.crew_notices for insert to authenticated
  with check (organization_id = my_org_id() and source = 'manual' and (is_manager() or i_am_producer()));

create or replace function public.contents_crew_plan_guard()
returns trigger language plpgsql security definer set search_path = public as $$
declare me public.team_members;
begin
  if new.shoot_planned_at is not distinct from (case when tg_op = 'UPDATE' then old.shoot_planned_at else null end) then
    return new;
  end if;
  if new.shoot_planned_at is not null and new.content_type is distinct from 'PODCAST' then
    raise exception 'A planned shoot time is only for PODCAST content';
  end if;
  if auth.uid() is not null then
    select * into me from public.my_member_row();
    if me.id is null or not (me.role in ('owner', 'manager') or me.role_producer or me.role_production_manager) then
      raise exception 'Only a Manager, Producer or Production Manager can set the planned shoot time';
    end if;
  end if;
  return new;
end $$;
drop trigger if exists contents_crew_plan_guard_trg on public.contents;
create trigger contents_crew_plan_guard_trg before insert or update on public.contents
  for each row execute function public.contents_crew_plan_guard();

create or replace function public.contents_crew_notice()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  label text;
  tag text;
  when_text text;
  me_name text;
  r record;
  m record;
  is_late boolean;
begin
  if new.content_type is distinct from 'PODCAST' or new.shoot_planned_at is null or new.organization_id is null
     or new.shoot_started_at is not null or new.status in ('Dropped', 'On Hold') then
    return new;
  end if;
  label := coalesce(nullif(new.slug_name, ''), nullif(new.title, ''), 'Podcast');
  if new.season is not null and new.episode is not null then
    label := label || ' S' || new.season || ' · E' || new.episode;
  end if;
  when_text := to_char(new.shoot_planned_at at time zone 'Asia/Dhaka', 'DD Mon YYYY, HH12:MI AM');
  select full_name into me_name from public.my_member_row();

  for r in
    select * from (values
      ('set_designer', 'Set Designer', new.set_designer, case when tg_op = 'UPDATE' then old.set_designer end, 48, 'install the set before the shoot', true),
      ('light_designer', 'Light Designer', new.light_designer, case when tg_op = 'UPDATE' then old.light_designer end, 24, 'plan the lights', true),
      ('makeup_artist', 'Makeup Artist', new.makeup_artist, case when tg_op = 'UPDATE' then old.makeup_artist end, 0, 'makeup is needed', true),
      ('graphic_designer', 'Graphic Designer', new.graphic_designer, case when tg_op = 'UPDATE' then old.graphic_designer end, 168, 'prepare the graphic material for this new podcast', coalesce(new.episode, 0) = 1)
    ) as t(role_key, role_label, cur, prev, lead_hours, what, applies)
  loop
    continue when not r.applies or r.cur is null or btrim(r.cur) = '';
    continue when tg_op = 'UPDATE' and r.cur is not distinct from r.prev and new.shoot_planned_at is not distinct from old.shoot_planned_at;
    select tm.id, tm.organization_id into m from public.team_members tm
      where tm.organization_id = new.organization_id and tm.active and tm.full_name = r.cur limit 1;
    continue when m.id is null;
    continue when me_name is not null and me_name = r.cur;
    is_late := (new.shoot_planned_at - now()) < (r.lead_hours * interval '1 hour');
    insert into public.notifications (organization_id, member_id, content_id, message)
    values (m.organization_id, m.id, new.id::text,
            label || ': you are the ' || r.role_label || ' - ' || r.what || '. Shoot: ' || when_text
            || case when is_late then ' (LATE NOTICE)' else '' end);
    insert into public.crew_notices (organization_id, content_id, role_key, person_name, shoot_planned_at, late, source, created_by)
    values (new.organization_id, new.id::text, r.role_key, r.cur, new.shoot_planned_at, is_late, 'auto', me_name);
  end loop;
  return new;
end $$;
drop trigger if exists contents_crew_notice_trg on public.contents;
create trigger contents_crew_notice_trg after insert or update of shoot_planned_at, set_designer, light_designer, makeup_artist, graphic_designer on public.contents
  for each row execute function public.contents_crew_notice();

commit;
