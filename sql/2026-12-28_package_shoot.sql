-- already run live (confirmed by the owner on 2026-12-28)
-- N219: Package gets the shoot step (Production page and Production report now include Package)
-- Run once in the Supabase SQL Editor (one transaction).
-- Before: an approved Package script went straight to Assign Editor. Now it goes to Ready for Shoot like Explainer, Show and the rest.
-- The patch is placed inside the live function guard_contents_update and is applied only if its anchor text is found EXACTLY once;
-- otherwise everything rolls back and nothing changes. Marker inside the function: 'package shoot (2026-12-28)'.
-- Packages already waiting in Assign Editor, Editing, Video Review ... carry on as before (they have no shoot time, so they do not appear on the Production page).
-- No new column and no change to the Production report function: it already lists every content type that has a shoot start time.
-- Rollback: put back  when 'PACKAGE' then 'Assign Editor'  in the one marked line of the function.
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
  select pg_get_functiondef('public.guard_contents_update'::regproc) into def;
  if position('package shoot (2026-12-28)' in def) > 0 then
    raise notice 'guard_contents_update already patched, skipped';
    return;
  end if;
  def := pg_temp.rep(def,
    $a$new.status = (case old.content_type when 'LIVE' then 'Published' when 'PACKAGE' then 'Assign Editor' else 'Ready for Shoot' end)$a$,
    $b$new.status = (case old.content_type when 'LIVE' then 'Published' /* package shoot (2026-12-28) */ else 'Ready for Shoot' end)$b$);
  execute def;
end $do$;

commit;

-- Check after running: 1 row (the patched function).
select 'patched function' as kind, proname as detail from pg_proc
where pronamespace = 'public'::regnamespace and prosrc like '%package shoot (2026-12-28)%';
