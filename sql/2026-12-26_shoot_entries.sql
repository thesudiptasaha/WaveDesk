-- already run live (confirmed by the owner on 25 Dec 2026)
-- N203: Production page - shoot entries (audition / own video / test shoot) without a content, and the production report for the production crew
-- NOT run yet. Run once in the Supabase SQL Editor (one transaction).
-- 1. can_manage_shoots(): active STAFF who is Owner, Manager, Producer, Production Manager or Camera Operator.
-- 2. Table shoot_entries: a light list of shoots that have no content (kind, title, planned and actual time, place, note, crew by member id,
--    status planned / shooting / shot / cancelled, and converted_content_id once a content was made from it).
--    Everybody active in the organisation reads; can_manage_shoots() writes; only Owner/Manager delete. No content is touched.
-- 3. production_report() now also runs for can_manage_shoots() (before: Owner/Manager only), so the Producer sees the daily report on the Production page.
-- Rollback: drop table public.shoot_entries; drop function public.can_manage_shoots(); put back the old production_report (sql/2026-12-22_production_report.sql).

begin;

create or replace function public.can_manage_shoots()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.team_members
    where auth_user_id = auth.uid() and active and member_type = 'staff'
      and (role in ('owner','manager') or role_producer or role_production_manager or role_camera_operator)
  );
$$;

create table public.shoot_entries (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null default public.my_org_id() references public.organizations(id) on delete cascade,
  kind text not null default 'test',
  title text not null,
  status text not null default 'planned',
  planned_at timestamptz,
  planned_end_at timestamptz,
  started_at timestamptz,
  finished_at timestamptz,
  location text,
  note text,
  presenter_id uuid references public.team_members(id) on delete set null,
  camera_operator_id uuid references public.team_members(id) on delete set null,
  producer_id uuid references public.team_members(id) on delete set null,
  production_manager_id uuid references public.team_members(id) on delete set null,
  converted_content_id text,
  created_by uuid default public.my_member_id() references public.team_members(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint shoot_entries_kind check (kind in ('audition','own_video','test','other')),
  constraint shoot_entries_status check (status in ('planned','shooting','shot','cancelled')),
  constraint shoot_entries_title_len check (char_length(btrim(title)) between 1 and 200),
  constraint shoot_entries_location_len check (location is null or char_length(location) <= 200),
  constraint shoot_entries_note_len check (note is null or char_length(note) <= 2000),
  constraint shoot_entries_end_after_start check (planned_end_at is null or planned_at is null or planned_end_at >= planned_at)
);
create index shoot_entries_org_status_idx on public.shoot_entries (organization_id, status, planned_at);

alter table public.shoot_entries enable row level security;

create policy shoot_entries_select on public.shoot_entries for select to authenticated
  using (organization_id = my_org_id() and i_am_active());
create policy shoot_entries_insert on public.shoot_entries for insert to authenticated
  with check (organization_id = my_org_id() and can_manage_shoots());
create policy shoot_entries_update on public.shoot_entries for update to authenticated
  using (organization_id = my_org_id() and can_manage_shoots())
  with check (organization_id = my_org_id() and can_manage_shoots());
create policy shoot_entries_delete on public.shoot_entries for delete to authenticated
  using (organization_id = my_org_id() and is_manager());

create or replace function public.shoot_entries_touch()
returns trigger language plpgsql set search_path = public as $$
begin
  new.updated_at := now();
  new.organization_id := old.organization_id;
  return new;
end;
$$;
create trigger shoot_entries_touch_trg before update on public.shoot_entries
  for each row execute function public.shoot_entries_touch();

CREATE OR REPLACE FUNCTION public.production_report(p_from timestamp with time zone, p_to timestamp with time zone)
 RETURNS TABLE(kind text, person text, content_id text, content_uid text, slug_name text, channel text, content_type text, event_at timestamp with time zone)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
#variable_conflict use_column
begin
  if not (coalesce(is_manager(), false) or coalesce(can_manage_shoots(), false)) then
    raise exception 'Only the Owner, Managers, Producers, Production Managers and Camera Operators can run the production report';
  end if;
  if p_from is null or p_to is null or p_to <= p_from then
    raise exception 'Choose a valid date range';
  end if;
  if p_to - p_from > interval '400 days' then
    raise exception 'The range is too long (400 days at most)';
  end if;

  return query
  with ev as materialized (
    select c.id as cid, c.content_uid as cuid, c.slug_name as cslug, c.channel as cchannel,
           c.content_type as ctype, c.writer as cwriter, c.voice_over_artist as cvo, c.camera_operator as ccam,
           (x.value ->> 'time')::timestamptz as t,
           x.value ->> 'actor' as actor,
           x.value ->> 'from' as f,
           x.value ->> 'to' as tto
    from contents c
    cross join lateral jsonb_array_elements(
      case when jsonb_typeof(c.audit_log) = 'array' then c.audit_log else '[]'::jsonb end
    ) as x(value)
    where (c.organization_id = (select my_org_id()) or c.organization_id is null)
      and jsonb_typeof(x.value) = 'object'
      and x.value ->> 'kind' = 'status'
      and (x.value ->> 'time') ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}'
      and ((x.value ->> 'to') in ('Script Submitted', 'Editing')
           or ((x.value ->> 'from') = 'Shooting'
               and (x.value ->> 'to') not in ('Draft', 'Ready for Shoot', 'On Hold', 'Dropped', 'Re-Shoot')))
  ),
  scr as (select distinct on (cid) * from ev where tto = 'Script Submitted' order by cid, t),
  shot_log as (select distinct on (cid) * from ev where f = 'Shooting' order by cid, t),
  edt as (select distinct on (cid) * from ev where tto = 'Editing' and nullif(btrim(cvo), '') is not null order by cid, t)
  select 'script'::text, coalesce(nullif(btrim(s.cwriter), ''), s.actor), s.cid::text, s.cuid, s.cslug, s.cchannel, s.ctype, s.t
  from scr s where s.t >= p_from and s.t < p_to
  union all
  select 'shot'::text, nullif(btrim(h.ccam), ''), h.cid::text, h.cuid, h.cslug, h.cchannel, h.ctype, h.t
  from shot_log h where h.t >= p_from and h.t < p_to
  union all
  select 'shot'::text, nullif(btrim(c.camera_operator), ''), c.id::text, c.content_uid, c.slug_name, c.channel, c.content_type, c.shoot_finished_at
  from contents c
  where (c.organization_id = (select my_org_id()) or c.organization_id is null)
    and c.shoot_finished_at >= p_from and c.shoot_finished_at < p_to
    and not exists (select 1 from shot_log h where h.cid = c.id)
  union all
  select 'audio'::text, nullif(btrim(e.cvo), ''), e.cid::text, e.cuid, e.cslug, e.cchannel, e.ctype, e.t
  from edt e where e.t >= p_from and e.t < p_to
  order by 1, 8;
end;
$function$;

revoke all on function public.can_manage_shoots() from public, anon;
grant execute on function public.can_manage_shoots() to authenticated;

commit;
