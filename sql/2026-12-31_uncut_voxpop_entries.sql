-- already run live (confirmed by the owner on 2026-12-31)
-- N228: Vox Pop content type + field entries (one entry holds many Uncut / Vox Pop contents)
-- Run once in the Supabase SQL Editor (one transaction; if any step fails nothing changes).
-- (1) The content type rule now allows 'VOX POP'.
-- (2) New table field_entries: one day's collection of a Multimedia Journalist at one place or event
--     (entry_date, place, channel, multimedia_journalist, video_editor = the default editor of the entry, note).
--     Same access rules as podcasts: everyone active in the organization can read, creating and changing needs a Manager, the Producer or a Multimedia Journalist,
--     deleting needs a Manager.
-- (3) New column contents.field_entry_id (optional link to the entry; the entry may be deleted, then the contents stay and the link is cleared).
--     A check makes sure only UNCUT and VOX POP contents can belong to an entry.
-- (4) Vox Pop works exactly like Uncut in the live functions: contents_production_rules (the Multimedia Journalist runs the production fields),
--     guard_contents_update (Draft -> Assign Editor by the journalist; the journalist may name himself as Video Editor) and
--     contents_speakers_guard (the journalist may change the speakers). Each patch is applied only if its text is found EXACTLY once, otherwise everything rolls back.
-- Rollback (only if no VOX POP content and no entry exists): drop column contents.field_entry_id; drop table field_entries; put the old type rule back;
--   in the three functions change "in ('UNCUT', 'VOX POP')" back to "= 'UNCUT'" (marker: vox pop (2026-12-31)).
begin;

alter table public.contents drop constraint contents_content_type_valid;
alter table public.contents add constraint contents_content_type_valid
  check (content_type = any (array['EXPLAINER','LIVE','RECORDED LIVE','SOT','PACKAGE','SHOW','UNCUT','PHOTO CARD','PODCAST','VOX POP']));

create table if not exists public.field_entries (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  entry_date date not null default ((now() at time zone 'Asia/Dhaka')::date),
  place text not null check (char_length(btrim(place)) between 1 and 150),
  channel text,
  multimedia_journalist text,
  video_editor text,
  note text,
  created_by text,
  created_at timestamptz not null default now()
);
create index if not exists field_entries_org_date_idx on public.field_entries (organization_id, entry_date desc);

alter table public.field_entries enable row level security;
drop policy if exists "field_entries_select" on public.field_entries;
drop policy if exists "field_entries_insert" on public.field_entries;
drop policy if exists "field_entries_update" on public.field_entries;
drop policy if exists "field_entries_delete" on public.field_entries;
create policy "field_entries_select" on public.field_entries for select to authenticated
  using (organization_id = my_org_id() and i_am_active());
create policy "field_entries_insert" on public.field_entries for insert to authenticated
  with check (organization_id = my_org_id() and i_am_active()
    and (is_manager() or i_am_producer() or coalesce((select m.role_multimedia_journalist from public.my_member_row() m), false)));
create policy "field_entries_update" on public.field_entries for update to authenticated
  using (organization_id = my_org_id() and i_am_active()
    and (is_manager() or i_am_producer() or coalesce((select m.role_multimedia_journalist from public.my_member_row() m), false)))
  with check (organization_id = my_org_id());
create policy "field_entries_delete" on public.field_entries for delete to authenticated
  using (organization_id = my_org_id() and is_manager());

alter table public.contents add column if not exists field_entry_id uuid references public.field_entries(id) on delete set null;
create index if not exists contents_field_entry_idx on public.contents (field_entry_id) where field_entry_id is not null;
alter table public.contents drop constraint if exists contents_field_entry_type_ok;
alter table public.contents add constraint contents_field_entry_type_ok
  check (field_entry_id is null or content_type in ('UNCUT', 'VOX POP'));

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
  if position('vox pop (2026-12-31)' in def) = 0 then
    def := pg_temp.rep(def,
      'or (new.content_type = ''UNCUT'' and coalesce(me.role_multimedia_journalist, false))',
      'or (new.content_type in (''UNCUT'', ''VOX POP'') /* vox pop (2026-12-31) */ and coalesce(me.role_multimedia_journalist, false))');
    execute def;
  end if;

  select pg_get_functiondef('public.guard_contents_update'::regproc) into def;
  if position('vox pop (2026-12-31)' in def) = 0 then
    def := pg_temp.rep(def,
      'and not (new.content_type = ''UNCUT'' and coalesce(me.role_multimedia_journalist, false) and new.video_editor = me.full_name)',
      'and not (new.content_type in (''UNCUT'', ''VOX POP'') /* vox pop (2026-12-31) */ and coalesce(me.role_multimedia_journalist, false) and new.video_editor = me.full_name)');
    def := pg_temp.rep(def,
      'when old.status = ''Draft'' and new.status = ''Assign Editor'' and old.content_type = ''UNCUT''',
      'when old.status = ''Draft'' and new.status = ''Assign Editor'' and old.content_type in (''UNCUT'', ''VOX POP'')');
    def := pg_temp.rep(def,
      '(old.content_type = ''UNCUT'' and coalesce(me.role_multimedia_journalist, false) and new.video_editor = me.full_name)',
      '(old.content_type in (''UNCUT'', ''VOX POP'') and coalesce(me.role_multimedia_journalist, false) and new.video_editor = me.full_name)');
    execute def;
  end if;

  select pg_get_functiondef('public.contents_speakers_guard'::regproc) into def;
  if position('vox pop (2026-12-31)' in def) = 0 then
    def := pg_temp.rep(def,
      'or (old.content_type = ''UNCUT'' and coalesce(me.role_multimedia_journalist, false))',
      'or (old.content_type in (''UNCUT'', ''VOX POP'') /* vox pop (2026-12-31) */ and coalesce(me.role_multimedia_journalist, false))');
    execute def;
  end if;
end $do$;

commit;

-- Check result after running: 6 rows (the type rule, the table, the column, the 3 patched functions are counted as 3 rows).
select 'type rule' as kind, pg_get_constraintdef(oid) as detail
from pg_constraint where conname = 'contents_content_type_valid'
union all
select 'table', 'field_entries' from pg_tables where schemaname = 'public' and tablename = 'field_entries'
union all
select 'column', 'contents.field_entry_id' from information_schema.columns
where table_schema = 'public' and table_name = 'contents' and column_name = 'field_entry_id'
union all
select 'patched function', proname
from pg_proc where pronamespace = 'public'::regnamespace and prosrc like '%vox pop (2026-12-31)%'
order by 1, 2;
