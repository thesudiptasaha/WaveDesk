-- already run live (confirmed by the owner on 2026-12-22; the exact run date was not recorded)
-- Work report v3 (22 Dec 2026): run once in the Supabase SQL Editor. Same as v2 plus one new result column, script_words (the number of words in the script, used for the estimated duration).
-- Because the result columns change, the old function is dropped first (nothing else depends on it).
-- Rollback: run sql/2026-12-21_work_report_v2.sql after 'drop function if exists public.work_report(timestamptz, timestamptz);'.
-- (v2 notes follow.)
-- Why: v1 timed out ("canceling statement due to statement timeout") because every content row went through row security
-- and every status log was opened in full. v2 (a) runs as the function owner, after the Manager/Owner check, so row security
-- is not tested row by row (a Manager or Owner may see every content anyway), (b) reads the organisation once (a sub-select),
-- (c) keeps only the three kinds of status steps the report needs before any joining.
-- Still read-only: no table or row is changed. Only a Manager or Owner can run it (is_manager()).
-- Rollback: run sql/2026-12-21_work_report.sql again (v1).

drop function if exists public.work_report(timestamptz, timestamptz);

create function public.work_report(p_from timestamptz, p_to timestamptz)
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

revoke all on function public.work_report(timestamptz, timestamptz) from public;
grant execute on function public.work_report(timestamptz, timestamptz) to authenticated;
