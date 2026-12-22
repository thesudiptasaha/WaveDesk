-- already run live (confirmed by the owner on 2026-12-22; the exact run date was not recorded)
-- SUPERSEDED by sql/2026-12-22_work_report_v3.sql (the function was replaced; keep this file only as history)
-- Work report (21 Dec 2026): run once in the Supabase SQL Editor. Adds ONE read-only function; no table or row is changed.
-- public.work_report(p_from, p_to) returns, for the given time range, two kinds of rows:
--   kind 'script': one row per script whose FIRST "Script Submitted" step falls in the range.
--                  person = the content's Writer (or whoever pressed Submit if no Writer),
--                  event_at = submit time, approved_at / approved_by = first approval after that submit.
--   kind 'edit'  : one row per content whose FIRST "Editing -> Video Review" step falls in the range.
--                  person = the content's Video Editor (or whoever pressed the button if empty),
--                  event_at = that time, shorts_count = number of short clips on the content.
-- Only a Manager or Owner may run it (is_manager()). Row security of the contents table still applies (security invoker).
-- The SQL Editor runs without a login, so calling it there is refused on purpose; use the app.
-- Rollback: drop function public.work_report(timestamptz, timestamptz);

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
  shorts_count integer
)
language plpgsql
stable
security invoker
set search_path = public
as $fn$
#variable_conflict use_column
begin
  if not coalesce(is_manager(), false) then
    raise exception 'Only a Manager or Owner can run the work report';
  end if;
  if p_from is null or p_to is null or p_to <= p_from then
    raise exception 'Choose a valid date range';
  end if;
  if p_to - p_from > interval '400 days' then
    raise exception 'The range is too long (400 days at most)';
  end if;

  return query
  with ev as (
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
    where (c.organization_id = my_org_id() or c.organization_id is null)
      and jsonb_typeof(x.value) = 'object'
      and x.value ->> 'kind' = 'status'
      and (x.value ->> 'time') ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}'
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
         s.t, s.actor, a.at, a.aby, 0
  from sub s
  left join appr a on a.cid = s.cid
  where s.t >= p_from and s.t < p_to
  union all
  select 'edit'::text,
         coalesce(nullif(btrim(r.ceditor), ''), r.actor),
         r.cid::text, r.cuid, r.cslug, r.cchannel, r.ctype,
         r.t, r.actor, null::timestamptz, null::text,
         case when jsonb_typeof(r.cshorts::jsonb) = 'array' then jsonb_array_length(r.cshorts::jsonb) else 0 end
  from rev r
  where r.t >= p_from and r.t < p_to
  order by 1, 2, 8;
end;
$fn$;

revoke all on function public.work_report(timestamptz, timestamptz) from public;
grant execute on function public.work_report(timestamptz, timestamptz) to authenticated;
