-- already run live (confirmed by the owner on 2026-12-28)
-- N220: Package is RECORDED by a voice artist (not shot). The Package steps Ready for Shoot / Shooting are shown as Ready for Recording / Recording.
-- Run once in the Supabase SQL Editor (one transaction). Run it BEFORE pushing the code.
-- What it changes: in the live function contents_production_rules, the people allowed to start / finish this step on a PACKAGE now also include
-- the Voice Over Artist (the one named in the Voice Over Artist column, or anyone with the Voice Over Artist role) and the Sound Recordist.
-- The patch is applied only if its anchor text is found EXACTLY once; otherwise everything rolls back. Marker: 'package recording (2026-12-28)'.
-- No new column, no new status. The earlier N219 SQL (approved Package goes to Ready for Shoot) stays as it is.
-- Rollback: delete the added "or (new.content_type = 'PACKAGE' ...)" lines marked package recording.
begin;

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
  select pg_get_functiondef('public.contents_production_rules'::regproc) into def;
  if position('package recording (2026-12-28)' in def) > 0 then
    raise notice 'contents_production_rules already patched, skipped';
    return;
  end if;
  def := pg_temp.rep(def,
    $a$or (old.camera_operator is not null and old.camera_operator = me.full_name);$a$,
    $b$or (old.camera_operator is not null and old.camera_operator = me.full_name)
               /* package recording (2026-12-28) */
               or (new.content_type = 'PACKAGE'
                   and (coalesce(me.role_sound_recordist, false) or coalesce(me.role_voice_over_artist, false)
                        or (old.voice_over_artist is not null and old.voice_over_artist = me.full_name)));$b$);
  def := pg_temp.rep(def,
    $a$raise exception 'Only the Camera Operator, Producer, Production Manager or a Manager can start or finish a shoot';$a$,
    $b$raise exception 'Only the Camera Operator, Producer, Production Manager or a Manager can start or finish a shoot (a Package: also the Voice Over Artist or Sound Recordist)';$b$);
  execute def;
end $do$;

commit;

-- Check after running: 1 row (the patched function).
select 'patched function' as kind, proname as detail from pg_proc
where pronamespace = 'public'::regnamespace and prosrc like '%package recording (2026-12-28)%';
