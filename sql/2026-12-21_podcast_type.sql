-- already run live (confirmed by the owner on 2026-12-22; the exact run date was not recorded)
-- Podcast content type (21 Dec 2026): run once in the Supabase SQL Editor.
-- (1) The content type rule now allows 'PODCAST'.
-- (2) A PODCAST has no script approval: it may go straight from Draft to Ready for Shoot, done by a Manager/Owner or by a person
--     with the "Write & Edit Scripts" permission. The patch is placed inside the live function guard_contents_update and is
--     applied only if its anchor text is found EXACTLY once; otherwise everything rolls back and nothing changes.
-- Marker inside the live function: 'podcast (2026-12-21)'.
-- Rollback: alter the constraint back without 'PODCAST' (only if no PODCAST content exists) and remove the marked 3 lines from the function.
begin;

alter table public.contents drop constraint contents_content_type_valid;
alter table public.contents add constraint contents_content_type_valid
  check (content_type = any (array['EXPLAINER','LIVE','RECORDED LIVE','SOT','PACKAGE','SHOW','UNCUT','PHOTO CARD','PODCAST']));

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
  if position('podcast (2026-12-21)' in def) > 0 then
    raise notice 'guard_contents_update already patched, skipped';
    return;
  end if;
  def := pg_temp.rep(def,
    'when old.status = ''Draft'' and new.status = ''Assign Editor'' and old.content_type = ''UNCUT''',
    '-- podcast (2026-12-21): no script approval, Draft -> Ready for Shoot' || chr(10)
    || '      when old.status = ''Draft'' and new.status = ''Ready for Shoot'' and old.content_type = ''PODCAST''' || chr(10)
    || '        then mgr or public.perm_of(me, ''can_write_edit_scripts'')' || chr(10)
    || '      when old.status = ''Draft'' and new.status = ''Assign Editor'' and old.content_type = ''UNCUT''');
  execute def;
end $do$;

commit;

-- Check result after running: 2 rows (the new rule and the patched function).
select 'constraint' as kind, pg_get_constraintdef(oid) as detail
from pg_constraint where conname = 'contents_content_type_valid'
union all
select 'patched function', proname
from pg_proc where pronamespace = 'public'::regnamespace and prosrc like '%podcast (2026-12-21)%';
