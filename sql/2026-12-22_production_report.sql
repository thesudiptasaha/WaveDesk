-- already run live (confirmed by the owner on 2026-12-22; the exact run date was not recorded)
-- Production report (22 Dec 2026): run once in the Supabase SQL Editor. Read-only: no table or row is changed.
-- One function production_report(p_from, p_to) that lists, for the chosen time range, three kinds of events:
--   'shot'   : the first time a content left Shooting for a later step (shoot finished). If a content has no such step in its
--              status log, its shoot_finished_at is used instead.
--   'audio'  : contents with a Voice Over Artist that reached Editing for the first time (voice over counted as recorded).
--   'script' : the first time the content was sent as Script Submitted.
-- Same design as work_report v2: only a Manager or Owner can run it (is_manager()), it runs as the function owner so row
-- security is not tested row by row, and only the needed status steps are opened before any joining.
-- Rollback: drop function public.production_report(timestamptz, timestamptz);

create or replace function public.production_report(p_from timestamptz, p_to timestamptz)
returns table (
  kind text,
  person text,
  content_id text,
  content_uid text,
  slug_name text,
  channel text,
  content_type text,
  event_at timestamptz
)
language plpgsql
stable
security definer
set search_path = public
as $fn$
#variable_conflict use_column
begin
  if not coalesce(is_manager(), false) then
    raise exception 'Only a Manager or Owner can run the production report';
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
$fn$;

revoke all on function public.production_report(timestamptz, timestamptz) from public;
grant execute on function public.production_report(timestamptz, timestamptz) to authenticated;
