-- already run live on 2026-12-12 (Supabase SQL Editor). This file is only the record.
-- Publisher cover: (A) any Publisher-role holder may move videos Ready to Publish -> Scheduled / Published and Scheduled -> Published / Ready to Publish; the database stamps published_by = the person who pressed when the new status is Published, and fills an EMPTY publisher slot for a Publisher-role holder. (B) a Publisher-role holder may put his own name over another Publisher (field publisher only, not on Published / Dropped); the previous Publisher is notified. (C) Publisher-role holders may also ask for a Manager decision on the publish check.
-- Markers inside the live functions: 'publish on behalf (2026-12-10)', 'Publisher take over (2026-12-10)', 'publisher cover (2026-12-10)'.
begin;

create or replace function pg_temp.rep(fname text, pat text, rep text)
returns void
language plpgsql
as $f$
declare
  fid oid;
  def text;
  cnt int;
begin
  select p.oid into fid
  from pg_proc p
  join pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public' and p.proname = fname and p.prokind = 'f';
  if fid is null then
    raise exception 'function % not found', fname;
  end if;
  def := pg_get_functiondef(fid);
  cnt := (length(def) - length(replace(def, pat, ''))) / length(pat);
  if cnt <> 1 then
    raise exception 'pattern in % matched % times (expected exactly 1): %', fname, cnt, left(pat, 80);
  end if;
  execute replace(def, pat, rep);
end;
$f$;

-- A1
select pg_temp.rep('guard_contents_update',
$p1$pub := mgr or (old.publisher is not null and old.publisher = me.full_name);$p1$,
$r1$pub := mgr or coalesce(me.role_publisher, false) or (old.publisher is not null and old.publisher = me.full_name);$r1$);

-- A2
select pg_temp.rep('guard_contents_update',
$p2$-- workflow: only the real steps, by the right people$p2$,
$r2$-- publish on behalf (2026-12-10): the database stamps who pressed Publish,
  -- and a Publisher-role holder who publishes fills an empty Publisher slot
  if new.status is distinct from old.status
     and old.status in ('Ready to Publish', 'Scheduled')
     and new.status in ('Scheduled', 'Published') then
    if coalesce(new.publisher, '') = '' and coalesce(me.role_publisher, false) then
      new.publisher := me.full_name;
    end if;
    if new.status = 'Published' then
      new.published_by := me.full_name;
    end if;
  end if;

  -- workflow: only the real steps, by the right people$r2$);

-- B1
select pg_temp.rep('contents_production_rules',
$p3$or (o = coalesce(me.full_name, '') and n = '');$p3$,
$r3$or (o = coalesce(me.full_name, '') and n = '')
        or (f = 'publisher' and n = coalesce(me.full_name, '') and o <> ''
            and coalesce(me.role_publisher, false)
            and old.status not in ('Published', 'Dropped'));$r3$);

-- B2
select pg_temp.rep('contents_production_rules',
$p4$end loop;$p4$,
$r4$end loop;

  -- Publisher take over (2026-12-10): tell the previous Publisher
  if coalesce(old.publisher, '') <> ''
     and old.publisher is distinct from new.publisher
     and coalesce(new.publisher, '') = coalesce(me.full_name, '') then
    insert into notifications (organization_id, member_id, content_id, message)
    select tm.organization_id, tm.id, new.id::text,
           label || ': ' || me.full_name || ' took over as Publisher from you'
    from team_members tm
    where tm.organization_id = new.organization_id and tm.active
      and tm.full_name = old.publisher and tm.id <> me.id;
  end if;$r4$);

-- C1
select pg_temp.rep('contents_publish_check_rules',
$p5$if not (mgr or (coalesce(old.publisher, '') <> '' and old.publisher = me.full_name)) then$p5$,
$r5$if not (mgr or coalesce(me.role_publisher, false) or (coalesce(old.publisher, '') <> '' and old.publisher = me.full_name)) then -- publisher cover (2026-12-10)$r5$);

-- C2
select pg_temp.rep('contents_publish_check_rules',
$p6$Only the assigned Publisher or a Manager can ask for a Manager decision$p6$,
$r6$Only a Publisher or a Manager can ask for a Manager decision$r6$);

commit;
