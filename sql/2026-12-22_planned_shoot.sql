-- already run live (confirmed by the owner on 2026-12-22; the exact run date was not recorded)
-- Planned shoot time for every content type (22 Dec 2026): run once in the Supabase SQL Editor.
-- Before: shoot_planned_at (planned start) existed only for PODCAST. Now:
--   * every content type may have a planned start (shoot_planned_at) and a planned finish (shoot_planned_end_at, new column);
--   * the actual times (shoot_started_at / shoot_finished_at) are still filled by the Start / Finish buttons and are not touched;
--   * only an Owner, Manager, Producer or Production Manager can set the planned times (same rule as before);
--   * the crew notice messages (Set / Light / Makeup / Graphic) still go out only for PODCAST.
-- Rollback: alter table public.contents drop column shoot_planned_end_at;
--           then run the guard function of sql/2026-12-22_podcast_crew_notice.sql again (PODCAST only).

alter table public.contents add column if not exists shoot_planned_end_at timestamptz;
comment on column public.contents.shoot_planned_end_at is 'Planned end of the shoot (shoot_planned_at is the planned start).';

create or replace function public.contents_crew_plan_guard()
returns trigger language plpgsql security definer set search_path = public as $$
declare me public.team_members;
begin
  if new.shoot_planned_at is not distinct from (case when tg_op = 'UPDATE' then old.shoot_planned_at else null end)
     and new.shoot_planned_end_at is not distinct from (case when tg_op = 'UPDATE' then old.shoot_planned_end_at else null end) then
    return new;
  end if;
  if auth.uid() is not null then
    select * into me from public.my_member_row();
    if me.id is null or not (me.role in ('owner', 'manager') or me.role_producer or me.role_production_manager) then
      raise exception 'Only a Manager, Producer or Production Manager can set the planned shoot time';
    end if;
  end if;
  return new;
end $$;
-- The trigger contents_crew_plan_guard_trg already exists and keeps using this function.
