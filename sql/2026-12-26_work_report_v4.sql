-- already run live (confirmed by the owner on 26 Dec 2026)
-- N205: work report with four kinds (writers, video editors, production, publishing), for Owner, Managers, Producers and Production Managers
-- Run once in the Supabase SQL Editor (one transaction).
-- 1. can_view_work_reports(): Owner/Manager (is_manager()) or an active STAFF member who is a Producer or Production Manager.
-- 2. work_report() (writers and video editors) now uses that check (before: Manager/Owner only). Nothing else in it changes.
-- 3. work_report_production(): every shoot that started in the range: contents (shoot_started_at) and shoot entries with status shot.
-- 4. work_report_publishing(): every content published in the range (published_at), with its target platforms and the script word count
--    (the report estimates the length from the words; the real video length is not stored).
-- All three only read. Rollback: put back work_report() from sql/2026-12-22_work_report_v3.sql and
--   drop function public.work_report_production(timestamptz, timestamptz), public.work_report_publishing(timestamptz, timestamptz), public.can_view_work_reports();

begin;

create or replace function public.can_view_work_reports()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce(is_manager(), false) or exists (
    select 1 from public.team_members
    where auth_user_id = auth.uid() and active and member_type = 'staff' and (role_producer or role_production_manager)
  );
$$;
revoke all on function public.can_view_work_reports() from public, anon;
grant execute on function public.can_view_work_reports() to authenticated;

create or replace function public.work_report(p_from timestamptz, p_to timestamptz)
returns table (
  kind text,
  person text,
  content_id text,
  content_uid text,
  slug_name text,
  channel text,
  content_type text,
  event_at timestamptz,
  event_by text,
  approved_at timestamptz,
  approved_by text,
  shorts_count integer,
  script_words integer
)
language plpgsql
stable
security definer
set search_path = public
as $fn$
#variable_conflict use_column
begin
  if not coalesce(can_view_work_reports(), false) then
    raise exception 'Only the Owner, Managers, Producers and Production Managers can run the work report';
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
           c.content_type as ctype, c.writer as cwriter, c.video_editor as ceditor, c.shorts as cshorts,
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
      and ((x.value ->> 'to') = 'Script Submitted'
           or (x.value ->> 'from') = 'Script Submitted'
           or ((x.value ->> 'from') = 'Editing' and (x.value ->> 'to') = 'Video Review'))
  ),
  sub as (
    select distinct on (cid) * from ev where tto = 'Script Submitted' order by cid, t
  ),
  appr as (
    select distinct on (s.cid) s.cid, a.t as at, a.actor as aby
    from sub s
    join ev a on a.cid = s.cid and a.f = 'Script Submitted'
      and a.tto not in ('Script Submitted', 'Draft', 'On Hold', 'Dropped')
      and a.t >= s.t
    order by s.cid, a.t
  ),
  rev as (
    select distinct on (cid) * from ev where f = 'Editing' and tto = 'Video Review' order by cid, t
  )
  select 'script'::text,
         coalesce(nullif(btrim(s.cwriter), ''), s.actor),
         s.cid::text, s.cuid, s.cslug, s.cchannel, s.ctype,
         s.t, s.actor, a.at, a.aby, 0, (select case when q.t = '' then 0 else array_length(regexp_split_to_array(q.t, '\s+'), 1) end from (select btrim(regexp_replace(regexp_replace(coalesce(cc.script, ''), '<[^>]+>', ' ', 'g'), '&nbsp;', ' ', 'g')) as t) q)
  from sub s
  join contents cc on cc.id = s.cid
  left join appr a on a.cid = s.cid
  where s.t >= p_from and s.t < p_to
  union all
  select 'edit'::text,
         coalesce(nullif(btrim(r.ceditor), ''), r.actor),
         r.cid::text, r.cuid, r.cslug, r.cchannel, r.ctype,
         r.t, r.actor, null::timestamptz, null::text,
         case when jsonb_typeof(r.cshorts::jsonb) = 'array' then jsonb_array_length(r.cshorts::jsonb) else 0 end,
         (select case when q.t = '' then 0 else array_length(regexp_split_to_array(q.t, '\s+'), 1) end from (select btrim(regexp_replace(regexp_replace(coalesce(rc.script, ''), '<[^>]+>', ' ', 'g'), '&nbsp;', ' ', 'g')) as t) q)
  from rev r
  join contents rc on rc.id = r.cid
  where r.t >= p_from and r.t < p_to
  order by 1, 2, 8;
end;
$fn$;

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
  select 'entry'::text, e.id::text, null::text, e.title, null::text,
         case e.kind when 'audition' then 'AUDITION' when 'own_video' then 'OWN VIDEO' when 'test' then 'TEST SHOOT' else 'OTHER' end,
         coalesce(e.started_at, e.finished_at, e.planned_at), e.finished_at, e.location,
         (select m.full_name from team_members m where m.id = e.presenter_id),
         (select m.full_name from team_members m where m.id = e.camera_operator_id),
         (select m.full_name from team_members m where m.id = e.producer_id),
         (select m.full_name from team_members m where m.id = e.production_manager_id),
         null::text, null::timestamptz, 0
  from shoot_entries e
  where e.organization_id = (select my_org_id()) and e.status = 'shot'
    and coalesce(e.started_at, e.finished_at, e.planned_at) >= p_from
    and coalesce(e.started_at, e.finished_at, e.planned_at) < p_to
  order by 7, 4;
end;
$fn$;
revoke all on function public.work_report_production(timestamptz, timestamptz) from public, anon;
grant execute on function public.work_report_production(timestamptz, timestamptz) to authenticated;

create or replace function public.work_report_publishing(p_from timestamptz, p_to timestamptz)
returns table (
  content_id text, content_uid text, slug_name text, title text, channel text, content_type text,
  published_at timestamptz, publisher text, platforms jsonb, script_words integer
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
  select c.id::text, c.content_uid, c.slug_name, c.title, c.channel, c.content_type,
         c.published_at, c.publisher, c.target_platforms, (select case when q.t = '' then 0 else array_length(regexp_split_to_array(q.t, '\s+'), 1) end from (select btrim(regexp_replace(regexp_replace(coalesce(c.script, ''), '<[^>]+>', ' ', 'g'), '&nbsp;', ' ', 'g')) as t) q)
  from contents c
  where (c.organization_id = (select my_org_id()) or c.organization_id is null)
    and c.published_at >= p_from and c.published_at < p_to
    and c.status = 'Published'
  order by c.published_at, c.id;
end;
$fn$;
revoke all on function public.work_report_publishing(timestamptz, timestamptz) from public, anon;
grant execute on function public.work_report_publishing(timestamptz, timestamptz) to authenticated;

commit;
