-- already run live (confirmed by the owner on 2026-12-28)
-- N221: Daily Summary report (4 tables, one A4 paper). It reuses work_report() and work_report_publishing(); this file adds ONE read-only function:
-- work_report_daily_shots(p_from, p_to) = contents whose shoot / recording FINISHED in the range (Explainer, Package, Recorded Live: shoot_finished_at)
-- plus Live contents whose live FINISHED in the range (live_finished_at). Dropped contents are left out.
-- Same permission as the other work reports (can_view_work_reports): Owner, Managers, Producers, Production Managers.
-- Run once in the Supabase SQL Editor (one transaction). Rollback: drop function public.work_report_daily_shots(timestamptz, timestamptz);
begin;

create or replace function public.work_report_daily_shots(p_from timestamptz, p_to timestamptz)
returns table (content_id text, content_uid text, slug_name text, channel text, content_type text, finished_at timestamptz)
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
         (case when c.content_type = 'LIVE' then c.live_finished_at else c.shoot_finished_at end)
  from contents c
  where (c.organization_id = (select my_org_id()) or c.organization_id is null)
    and c.status <> 'Dropped'
    and c.content_type in ('EXPLAINER', 'PACKAGE', 'RECORDED LIVE', 'LIVE')
    and (case when c.content_type = 'LIVE' then c.live_finished_at else c.shoot_finished_at end) >= p_from
    and (case when c.content_type = 'LIVE' then c.live_finished_at else c.shoot_finished_at end) < p_to
  order by 6, 3;
end;
$fn$;
revoke all on function public.work_report_daily_shots(timestamptz, timestamptz) from public, anon;
grant execute on function public.work_report_daily_shots(timestamptz, timestamptz) to authenticated;

commit;

-- Check after running: 1 row.
select 'function' as kind, proname as detail from pg_proc where pronamespace = 'public'::regnamespace and proname = 'work_report_daily_shots';
