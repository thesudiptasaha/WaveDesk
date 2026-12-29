-- already run live (confirmed by the owner on 2026-12-29)
-- N224-N226: Production log / Production report / Daily Summary now count Explainer, Package, Live, Recorded Live, Show and Podcast (SOT is not counted).
-- Two read-only report functions are replaced (nothing is lost):
--  1. work_report_production(): the six types (Live by its live times, the others by shoot start), shoot entries as before, and a new column voice_artist.
--     The result gets a new column, so the old function is dropped and created again.
--  2. work_report_daily_shots() (Daily Summary): also returns SHOW and PODCAST so presenters of Show and Podcast are counted.
-- Run once in the Supabase SQL Editor (one transaction). Run it BEFORE pushing the code. Safe to run again.
-- Rollback: run sql/2026-12-26_shoot_entry_id.sql (old production function) and sql/2026-12-28_daily_summary_people.sql (old daily shots function) again.
begin;

drop function if exists public.work_report_production(timestamptz, timestamptz);

create function public.work_report_production(p_from timestamptz, p_to timestamptz)
returns table (
  kind text, content_id text, content_uid text, slug_name text, channel text, content_type text,
  started_at timestamptz, finished_at timestamptz, location text,
  presenter text, camera_operator text, producer text, production_manager text, writer text,
  files_delivered_at timestamptz, script_words integer, voice_artist text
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
         (case when c.content_type = 'LIVE' then c.live_started_at else c.shoot_started_at end),
         (case when c.content_type = 'LIVE' then c.live_finished_at else c.shoot_finished_at end),
         c.shoot_location,
         c.presenter_name, c.camera_operator, c.producer, c.production_manager, c.writer,
         c.files_delivered_at, (select case when q.t = '' then 0 else array_length(regexp_split_to_array(q.t, '\s+'), 1) end from (select btrim(regexp_replace(regexp_replace(coalesce(c.script, ''), '<[^>]+>', ' ', 'g'), '&nbsp;', ' ', 'g')) as t) q),
         c.voice_over_artist
  from contents c
  where (c.organization_id = (select my_org_id()) or c.organization_id is null)
    and c.content_type in ('EXPLAINER', 'PACKAGE', 'RECORDED LIVE', 'LIVE', 'SHOW', 'PODCAST')
    and (case when c.content_type = 'LIVE' then c.live_started_at else c.shoot_started_at end) >= p_from
    and (case when c.content_type = 'LIVE' then c.live_started_at else c.shoot_started_at end) < p_to
    and c.status <> 'Dropped'
  union all
  select 'entry'::text, e.id::text, e.content_uid, e.title, null::text, null::text,
         coalesce(e.started_at, e.finished_at, e.planned_at), e.finished_at, e.location,
         (select m.full_name from team_members m where m.id = e.presenter_id),
         (select m.full_name from team_members m where m.id = e.camera_operator_id),
         (select m.full_name from team_members m where m.id = e.producer_id),
         (select m.full_name from team_members m where m.id = e.production_manager_id),
         null::text, null::timestamptz, 0, null::text
  from shoot_entries e
  where e.organization_id = (select my_org_id()) and e.status = 'shot' and e.converted_content_id is null
    and coalesce(e.started_at, e.finished_at, e.planned_at) >= p_from
    and coalesce(e.started_at, e.finished_at, e.planned_at) < p_to
  order by 7, 4;
end;
$fn$;
revoke all on function public.work_report_production(timestamptz, timestamptz) from public, anon;
grant execute on function public.work_report_production(timestamptz, timestamptz) to authenticated;

create or replace function public.work_report_daily_shots(p_from timestamptz, p_to timestamptz)
returns table (content_id text, content_uid text, slug_name text, channel text, content_type text, finished_at timestamptz,
               presenter text, voice_artist text)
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
  select c.id::text, c.content_uid, c.slug_name, c.channel, c.content_type,
         (case when c.content_type = 'LIVE' then c.live_finished_at else c.shoot_finished_at end),
         c.presenter_name, c.voice_over_artist
  from contents c
  where (c.organization_id = (select my_org_id()) or c.organization_id is null)
    and c.status <> 'Dropped'
    and c.content_type in ('EXPLAINER', 'PACKAGE', 'RECORDED LIVE', 'LIVE', 'SHOW', 'PODCAST')
    and (case when c.content_type = 'LIVE' then c.live_finished_at else c.shoot_finished_at end) >= p_from
    and (case when c.content_type = 'LIVE' then c.live_finished_at else c.shoot_finished_at end) < p_to
  order by 6, 3;
end;
$fn$;

commit;

-- Check after running: 2 rows.
select 'function' as kind, proname as detail from pg_proc where pronamespace = 'public'::regnamespace and proname in ('work_report_production', 'work_report_daily_shots') order by 2;
