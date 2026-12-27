-- already run live (confirmed by the owner on 27 Dec 2026)
-- N206: a shoot entry (Production page) gets its own content ID (WAVECON-...) the moment it is added, has no content type, and keeps the same ID when "Make content" is used.
-- Run once in the Supabase SQL Editor (one transaction).
-- 1. shoot_entries.content_uid: a WAVECON- ID from the same daily counter as contents (content_uid_counters). Set by the database on insert, cannot be changed later.
--    Entries that already exist get an ID now (in the order they were created).
-- 2. link_content_to_shoot(entry, content): after a Draft content was created from a shoot entry ("Make content"), this gives the content the ID, the shoot times,
--    the place and the notes of the entry and puts it on the right step: shot -> Assign Editor, shooting -> Shooting, planned -> Ready for Shoot.
--    Allowed for can_manage_shoots(). The content must be a fresh Draft (created in the last day, no shoot times) of a studio type.
-- 3. work_report_production(): entries show their ID and have no type; an entry that was made into a content is counted once (as the content).
-- Rollback: alter table public.shoot_entries drop column content_uid; drop function public.link_content_to_shoot(uuid, bigint); drop function public.wavecon_next_uid(uuid, timestamptz);
--   drop trigger shoot_entries_assign_uid_trg on public.shoot_entries; drop function public.shoot_entries_assign_uid();
--   then put back work_report_production from sql/2026-12-26_work_report_v4.sql and shoot_entries_touch from sql/2026-12-26_shoot_entries.sql.

begin;

alter table public.shoot_entries add column content_uid text;

create or replace function public.wavecon_next_uid(p_org uuid, p_when timestamptz)
returns text language plpgsql security definer set search_path = public as $fn$
declare
  d date;
  n int;
begin
  d := (coalesce(p_when, now()) at time zone 'Asia/Dhaka')::date;
  insert into public.content_uid_counters (org_key, day, last_n)
  values (coalesce(p_org::text, 'none'), d, 1)
  on conflict (org_key, day)
  do update set last_n = content_uid_counters.last_n + 1
  returning last_n into n;
  return 'WAVECON-' || to_char(d, 'YYYYMMDD') || '_' || lpad(n::text, 4, '0');
end;
$fn$;
revoke all on function public.wavecon_next_uid(uuid, timestamptz) from public, anon, authenticated;

create or replace function public.shoot_entries_assign_uid()
returns trigger language plpgsql security definer set search_path = public as $fn$
begin
  new.content_uid := public.wavecon_next_uid(new.organization_id, coalesce(new.created_at, now()));
  return new;
end;
$fn$;
create trigger shoot_entries_assign_uid_trg before insert on public.shoot_entries
  for each row execute function public.shoot_entries_assign_uid();

create or replace function public.shoot_entries_touch()
returns trigger language plpgsql set search_path = public as $fn$
begin
  new.updated_at := now();
  new.organization_id := old.organization_id;
  if old.content_uid is not null then
    new.content_uid := old.content_uid;
  end if;
  return new;
end;
$fn$;

do $do$
declare r record;
begin
  for r in select id, organization_id, created_at from public.shoot_entries where content_uid is null order by created_at, id loop
    update public.shoot_entries set content_uid = public.wavecon_next_uid(r.organization_id, r.created_at) where id = r.id;
  end loop;
end $do$;

alter table public.shoot_entries alter column content_uid set not null;
create unique index shoot_entries_content_uid_key on public.shoot_entries (content_uid);

create or replace function public.link_content_to_shoot(p_entry_id uuid, p_content_id bigint)
returns void language plpgsql security definer set search_path = public as $fn$
declare
  e public.shoot_entries;
  c public.contents;
  me public.team_members;
  st text;
begin
  if not coalesce(can_manage_shoots(), false) then
    raise exception 'Only the Owner, Managers, Producers, Production Managers and Camera Operators can make content from a shoot';
  end if;
  select * into e from public.shoot_entries where id = p_entry_id and organization_id = (select my_org_id()) for update;
  if not found then raise exception 'Shoot not found'; end if;
  if e.converted_content_id is not null then raise exception 'A content was already made from this shoot'; end if;
  if e.status = 'cancelled' then raise exception 'This shoot was cancelled'; end if;
  select * into c from public.contents where id = p_content_id and organization_id = (select my_org_id()) for update;
  if not found then raise exception 'Content not found'; end if;
  if c.status is distinct from 'Draft' or c.shoot_started_at is not null or c.shoot_finished_at is not null or c.created_at < now() - interval '1 day' then
    raise exception 'This content cannot take over a shoot';
  end if;
  if c.content_type is null or c.content_type not in ('EXPLAINER', 'RECORDED LIVE', 'SOT', 'SHOW', 'PODCAST') then
    raise exception 'Choose a studio content type (Explainer, Recorded Live, SOT, Show or Podcast)';
  end if;
  st := case e.status when 'shot' then 'Assign Editor' when 'shooting' then 'Shooting' else 'Ready for Shoot' end;
  select * into me from public.my_member_row();

  perform set_config('nw.bypass_guard', '1', true);
  update public.contents set
    content_uid = e.content_uid,
    status = st,
    shoot_started_at = e.started_at,
    shoot_finished_at = e.finished_at,
    shoot_planned_at = coalesce(c.shoot_planned_at, e.planned_at),
    shoot_planned_end_at = coalesce(c.shoot_planned_end_at, e.planned_end_at),
    shoot_location = coalesce(nullif(c.shoot_location, ''), e.location),
    production_notes = case when nullif(btrim(coalesce(e.note, '')), '') is null then c.production_notes
                            else coalesce(nullif(c.production_notes, '') || E'\n', '') || e.note end,
    audit_log = coalesce(c.audit_log, '[]'::jsonb) || jsonb_build_array(jsonb_build_object(
      'kind', 'status', 'actor', coalesce(me.full_name, ''), 'role', coalesce(me.role, ''),
      'from', 'Draft', 'to', st,
      'time', to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),
      'note', 'Made from shoot ' || e.content_uid))
  where id = c.id;
  update public.shoot_entries set converted_content_id = c.id::text where id = e.id;
  perform set_config('nw.bypass_guard', '', true);
end;
$fn$;
revoke all on function public.link_content_to_shoot(uuid, bigint) from public, anon;
grant execute on function public.link_content_to_shoot(uuid, bigint) to authenticated;

create or replace function public.work_report_production(p_from timestamptz, p_to timestamptz)
returns table (
  kind text, content_id text, content_uid text, slug_name text, channel text, content_type text,
  started_at timestamptz, finished_at timestamptz, location text,
  presenter text, camera_operator text, producer text, production_manager text, writer text,
  files_delivered_at timestamptz, script_words integer
)
language plpgsql stable security definer set search_path = public
as $fn$
#variable_conflict use_column
begin
  if not coalesce(can_view_work_reports(), false) then
    raise exception 'Only the Owner, Managers, Producers and Production Managers can run the work report';
  end if;
  if p_from is null or p_to is null or p_to <= p_from then raise exception 'Choose a valid date range'; end if;
  if p_to - p_from > interval '400 days' then raise exception 'The range is too long (400 days at most)'; end if;

  return query
  select 'content'::text, c.id::text, c.content_uid, c.slug_name, c.channel, c.content_type,
         c.shoot_started_at, c.shoot_finished_at, c.shoot_location,
         c.presenter_name, c.camera_operator, c.producer, c.production_manager, c.writer,
         c.files_delivered_at, (select case when q.t = '' then 0 else array_length(regexp_split_to_array(q.t, '\s+'), 1) end from (select btrim(regexp_replace(regexp_replace(coalesce(c.script, ''), '<[^>]+>', ' ', 'g'), '&nbsp;', ' ', 'g')) as t) q)
  from contents c
  where (c.organization_id = (select my_org_id()) or c.organization_id is null)
    and c.shoot_started_at >= p_from and c.shoot_started_at < p_to
    and c.status <> 'Dropped'
  union all
  select 'entry'::text, e.id::text, e.content_uid, e.title, null::text, null::text,
         coalesce(e.started_at, e.finished_at, e.planned_at), e.finished_at, e.location,
         (select m.full_name from team_members m where m.id = e.presenter_id),
         (select m.full_name from team_members m where m.id = e.camera_operator_id),
         (select m.full_name from team_members m where m.id = e.producer_id),
         (select m.full_name from team_members m where m.id = e.production_manager_id),
         null::text, null::timestamptz, 0
  from shoot_entries e
  where e.organization_id = (select my_org_id()) and e.status = 'shot' and e.converted_content_id is null
    and coalesce(e.started_at, e.finished_at, e.planned_at) >= p_from
    and coalesce(e.started_at, e.finished_at, e.planned_at) < p_to
  order by 7, 4;
end;
$fn$;
revoke all on function public.work_report_production(timestamptz, timestamptz) from public, anon;
grant execute on function public.work_report_production(timestamptz, timestamptz) to authenticated;

commit;
