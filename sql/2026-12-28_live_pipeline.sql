-- already run live (confirmed by the owner on 2026-12-28)
-- N217: Live / Recorded Live pipeline and "no script step" for the other types (MASTER CORRECTION step 8)
-- Run once in the Supabase SQL Editor (one transaction).
-- (1) Two new columns on contents: live_started_at, live_finished_at (set by Start Live / Finish Live).
-- (2) New statuses are plain text, no rule to change: 'Ready for Live' and 'On Air'.
-- (3) guard_contents_update gets these status moves (patched inside the live function; the anchor text must be found EXACTLY once, otherwise
--     everything rolls back and nothing changes). Marker inside the function: 'live pipeline (2026-12-28)'.
--       Draft -> Ready for Shoot            SOT, SHOW, RECORDED LIVE   Manager/Owner or "Write & Edit Scripts"  (no script approval any more)
--       Draft -> Ready for Live             LIVE                       Manager/Owner, "Write & Edit Scripts", Producer, Production Manager
--       Video Review -> Ready for Live      RECORDED LIVE              "Review Videos"
--       Ready for Live -> On Air            LIVE, RECORDED LIVE        Manager/Owner, Producer, Production Manager, Live Video Switcher
--       On Air -> Published / Ready for Live  LIVE, RECORDED LIVE      same people (Finish Live / undo Start Live)
--     The old moves (Script Submitted approval, Ready to Publish ...) stay, so contents already in those steps carry on.
-- (4) notify_content_update: "Ready for Live" tells the Producer, Production Manager, Live Video Switcher and Owner/Managers (your turn).
--     This part is skipped with a notice if its anchor text is not found exactly once (nothing else is affected).
-- Rollback: alter table public.contents drop column live_started_at, drop column live_finished_at; and remove the marked lines from the two functions.
begin;

alter table public.contents add column if not exists live_started_at timestamptz;
alter table public.contents add column if not exists live_finished_at timestamptz;

create or replace function pg_temp.rep(src text, pat text, repl text) returns text
language plpgsql as $f$
declare n int;
begin
  n := (length(src) - length(replace(src, pat, ''))) / length(pat);
  if n <> 1 then raise exception 'Pattern found % times (need exactly 1): %', n, pat; end if;
  return replace(src, pat, repl);
end $f$;

do $do$
declare def text;
begin
  select pg_get_functiondef('public.guard_contents_update'::regproc) into def;
  if position('live pipeline (2026-12-28)' in def) > 0 then
    raise notice 'guard_contents_update already patched, skipped';
    return;
  end if;
  def := pg_temp.rep(def,
    $a$when old.status = 'Draft' and new.status = 'Assign Editor' and old.content_type = 'UNCUT'$a$,
    $b$-- live pipeline (2026-12-28)
      when old.status = 'Draft' and new.status = 'Ready for Shoot' and old.content_type in ('SOT', 'SHOW', 'RECORDED LIVE')
        then mgr or public.perm_of(me, 'can_write_edit_scripts')
      when old.status = 'Draft' and new.status = 'Ready for Live' and old.content_type = 'LIVE'
        then mgr or public.perm_of(me, 'can_write_edit_scripts') or coalesce(me.role_producer, false) or coalesce(me.role_production_manager, false)
      when old.status = 'Video Review' and new.status = 'Ready for Live' and old.content_type = 'RECORDED LIVE'
        then public.perm_of(me, 'can_review_videos')
      when old.status = 'Ready for Live' and new.status = 'On Air' and old.content_type in ('LIVE', 'RECORDED LIVE')
        then mgr or coalesce(me.role_producer, false) or coalesce(me.role_production_manager, false) or coalesce(me.role_live_video_switcher, false)
      when old.status = 'On Air' and new.status in ('Published', 'Ready for Live') and old.content_type in ('LIVE', 'RECORDED LIVE')
        then mgr or coalesce(me.role_producer, false) or coalesce(me.role_production_manager, false) or coalesce(me.role_live_video_switcher, false)
      when old.status = 'Draft' and new.status = 'Assign Editor' and old.content_type = 'UNCUT'$b$);
  execute def;
end $do$;

do $do$
declare def text;
begin
  select pg_get_functiondef('public.notify_content_update'::regproc) into def;
  if position('live pipeline (2026-12-28)' in def) > 0 then
    raise notice 'notify_content_update already patched, skipped';
    return;
  end if;
  begin
    def := pg_temp.rep(def,
      $a$'Video Review', 'Ready to Publish', 'Requested', 'In Review') then 'turn'$a$,
      $b$'Video Review', 'Ready to Publish', 'Requested', 'In Review', 'Ready for Live') then 'turn'$b$);
    def := pg_temp.rep(def,
      $a$when 'Ready for Shoot' then tm.full_name = any(shoot_crew)$a$,
      $b$when 'Ready for Live' then tm.full_name = any(array[new.producer, new.production_manager, new.live_video_switcher]) or tm.role in ('owner', 'manager') -- live pipeline (2026-12-28)
                when 'Ready for Shoot' then tm.full_name = any(shoot_crew)$b$);
    execute def;
  exception when others then
    raise notice 'notify_content_update not changed (anchor text not found): %', sqlerrm;
  end;
end $do$;

commit;

-- Check after running: 2 columns, and the functions that carry the marker (guard_contents_update, and notify_content_update unless a notice said it was skipped).
select 'column' as kind, column_name as detail from information_schema.columns
where table_schema = 'public' and table_name = 'contents' and column_name in ('live_started_at', 'live_finished_at')
union all
select 'patched function', proname from pg_proc
where pronamespace = 'public'::regnamespace and prosrc like '%live pipeline (2026-12-28)%';
