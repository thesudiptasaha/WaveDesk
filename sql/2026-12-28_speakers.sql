-- already run live (confirmed by the owner on 2026-12-28)
-- N218: Speakers of an Uncut or SOT content (MASTER CORRECTION step 9)
-- Run once in the Supabase SQL Editor (one transaction).
-- (1) New column contents.speakers: a list of speakers, each { id, name, identity, designation, political_designation }.
--     Only the name is required; the other three may be empty. Place and date/time of the shoot are NOT new: the existing
--     shoot_location and shoot planned / started times are used.
-- (2) A trigger checks the list: it must be a list of at most 20 speakers, each with a name of 1-150 characters, and every other
--     text up to 300 characters.
-- (3) Who may change the list: the same people who may change shoot times: Owner, Managers, Producer, Production Manager, Camera Operator,
--     the camera operator named on the content, and (for an UNCUT) the Multimedia Journalist.
-- Rollback: drop trigger contents_speakers_guard_trg on public.contents; drop function public.contents_speakers_guard(); alter table public.contents drop column speakers;
begin;

alter table public.contents add column if not exists speakers jsonb not null default '[]'::jsonb;

create or replace function public.contents_speakers_guard()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  me public.team_members;
  s jsonb;
  k text;
begin
  if tg_op = 'UPDATE' and new.speakers is not distinct from old.speakers then
    return new;
  end if;
  if coalesce(current_setting('nw.bypass_guard', true), '') = '1' then
    return new;
  end if;

  if new.speakers is null or jsonb_typeof(new.speakers) <> 'array' then
    raise exception 'Speakers must be a list';
  end if;
  if jsonb_array_length(new.speakers) > 20 then
    raise exception 'A content can have up to 20 speakers';
  end if;
  for s in select * from jsonb_array_elements(new.speakers) loop
    if jsonb_typeof(s) <> 'object' then raise exception 'Each speaker must be an object'; end if;
    if char_length(btrim(coalesce(s ->> 'name', ''))) not between 1 and 150 then
      raise exception 'Each speaker needs a name (up to 150 characters)';
    end if;
    foreach k in array array['identity', 'designation', 'political_designation'] loop
      if char_length(coalesce(s ->> k, '')) > 300 then
        raise exception 'Speaker % can be up to 300 characters', replace(k, '_', ' ');
      end if;
    end loop;
  end loop;

  if tg_op = 'UPDATE' and auth.uid() is not null then
    select * into me from public.my_member_row();
    if me.id is not null and coalesce(me.active, true) then
      if not (
        me.role in ('owner', 'manager')
        or coalesce(me.role_producer, false)
        or coalesce(me.role_production_manager, false)
        or coalesce(me.role_camera_operator, false)
        or (old.camera_operator is not null and old.camera_operator = me.full_name)
        or (old.content_type = 'UNCUT' and coalesce(me.role_multimedia_journalist, false))
      ) then
        raise exception 'Only the Camera Operator, Producer, Production Manager, Multimedia Journalist (Uncut) or a Manager can change the speakers';
      end if;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists contents_speakers_guard_trg on public.contents;
create trigger contents_speakers_guard_trg before insert or update on public.contents
  for each row execute function public.contents_speakers_guard();

commit;

-- Check after running: 1 column and 1 trigger.
select 'column' as kind, column_name as detail from information_schema.columns
where table_schema = 'public' and table_name = 'contents' and column_name = 'speakers'
union all
select 'trigger', tgname from pg_trigger where tgname = 'contents_speakers_guard_trg' and not tgisinternal;
