-- already run live (confirmed by the owner on 2026-12-28)
-- N223: Daily Summary gets a "Presenters and voice artists" table. work_report_daily_shots() now also returns the presenter and the voice over artist of each content.
-- The function result gets two new columns, so the old function is dropped and created again (read-only function, nothing is lost).
-- Run once in the Supabase SQL Editor (one transaction). Run it BEFORE pushing the code.
-- Rollback: run sql/2026-12-28_daily_summary.sql again after dropping this function.
begin;

drop function if exists public.work_report_daily_shots(timestamptz, timestamptz);

create function public.work_report_daily_shots(p_from timestamptz, p_to timestamptz)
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
