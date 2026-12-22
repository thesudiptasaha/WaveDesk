-- N200: notification rules (replaces notify_content_update; notify_content_insert is NOT changed)
-- NOT RUN YET (written 23 Dec 2026). Run in Supabase SQL Editor. After running, change this line to "-- already run live on <date>".
-- Before: every status move told every credited person (and Owner/Managers at some steps).
-- Now only: (1) YOUR TURN (the person who must act next), (2) WORK RETURNED to you, (3) PROBLEMS (On Hold, Dropped,
-- Re-Shoot, and coming back from On Hold / Dropped) to all crew credited on the content, (4) PUBLISH TIME changed to the crew,
-- plus the unchanged "You were assigned as ..." messages. Tasks and notices are separate (N199 / the notice badge).
-- Your turn, by the new status:
--   Script Submitted -> script approvers + Owner/Managers      Ready for Shoot -> camera operator, producer, production manager, presenter
--   Assign Editor    -> holders of "Assign Video Editor"        Editing -> the video editor
--   Video Review     -> video reviewers + Owner/Managers       Ready to Publish -> the publisher (or all Publisher-role holders if none) + Owner/Managers
--   Photo card: Requested -> graphic designers; In Review -> card approvers + the requester
-- Returned: Script Submitted -> Draft (writer); Video Review -> Editing (editor); In Review -> Designing (designer).

begin;

create or replace function public.notify_content_update()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  actor_name text;
  actor_display text;
  label text;
  n int;
  credited text[];
  shoot_crew text[];
  kind text;
  msg text;
  why text;
begin
  if new.organization_id is null then
    return new;
  end if;
  if coalesce(current_setting('nw.bypass_guard', true), '') = '1' then
    return new;
  end if;
  label := coalesce(nullif(new.slug_name, ''), nullif(new.title, ''), 'Content');
  begin
    n := jsonb_array_length(new.audit_log);
    if n > 0 then
      actor_name := new.audit_log -> (n - 1) ->> 'actor';
    end if;
  exception when others then
    actor_name := null;
  end;

  if actor_name is not null then
    select nullif(tm.nickname, '') into actor_display
    from team_members tm
    where tm.organization_id = new.organization_id
      and tm.full_name = actor_name
    limit 1;
  end if;
  actor_display := coalesce(actor_display, actor_name, 'Someone');

  -- everyone credited on this content
  credited := array_remove(array[
    new.writer, new.presenter_name, new.video_editor, new.camera_operator,
    new.concept_creator, new.producer, new.publisher,
    new.motion_graphics_designer, new.graphic_designer, new.voice_over_artist,
    new.colorist, new.light_designer, new.sound_recordist, new.teleprompter_operator,
    new.audio_mixer, new.live_video_switcher, new.live_audio_mixer, new.production_manager, new.set_designer, new.makeup_artist, new.data_wrangler, new.multimedia_journalist, new.requested_by
  ], null);
  shoot_crew := array_remove(array[new.camera_operator, new.producer, new.production_manager, new.presenter_name], null);

  if new.status is distinct from old.status then
    kind := case
      when new.status in ('On Hold', 'Dropped', 'Re-Shoot') then 'problem'
      when old.status in ('On Hold', 'Dropped') then 'problem'
      when old.status = 'Script Submitted' and new.status = 'Draft' then 'back'
      when old.status = 'Video Review' and new.status = 'Editing' then 'back'
      when old.status = 'In Review' and new.status = 'Designing' then 'back'
      when new.status in ('Script Submitted', 'Ready for Shoot', 'Assign Editor', 'Editing', 'Video Review', 'Ready to Publish', 'Requested', 'In Review') then 'turn'
      else null
    end;

    if kind is not null then
      why := case new.status
        when 'On Hold' then new.hold_reason
        when 'Dropped' then new.drop_reason
        when 'Re-Shoot' then new.reshoot_reason
        when 'Editing' then case when kind = 'back' then new.revisions -> (jsonb_array_length(new.revisions) - 1) ->> 'note' end
        when 'Designing' then new.correction_note
        else null
      end;
      msg := case kind
        when 'problem' then actor_display || ' moved ' || label || ' from ' || coalesce(old.status, 'New') || ' to ' || new.status
        when 'back' then actor_display || ' sent ' || label || ' back (' || coalesce(old.status, 'New') || ' to ' || new.status || ')'
        else actor_display || ' moved ' || label || ' from ' || coalesce(old.status, 'New') || ' to ' || new.status || ' - your turn'
      end || case when nullif(btrim(coalesce(why, '')), '') is not null then ': ' || left(btrim(why), 150) else '' end;

      insert into notifications (organization_id, member_id, content_id, message)
      select tm.organization_id, tm.id, new.id::text, msg
      from team_members tm
      where tm.organization_id = new.organization_id
        and tm.active
        and tm.full_name is distinct from actor_name
        and (
          (kind = 'problem' and tm.full_name = any(credited))
          or (kind = 'back' and tm.full_name = (case new.status
                when 'Draft' then new.writer
                when 'Editing' then new.video_editor
                when 'Designing' then new.graphic_designer end))
          or (kind = 'turn' and (case new.status
                when 'Script Submitted' then coalesce(tm.can_approve_scripts, false) or tm.role in ('owner', 'manager')
                when 'Ready for Shoot' then tm.full_name = any(shoot_crew)
                when 'Assign Editor' then coalesce(tm.can_assign_video_editor, false)
                when 'Editing' then tm.full_name = new.video_editor
                when 'Video Review' then coalesce(tm.can_review_videos, false) or tm.role in ('owner', 'manager')
                when 'Ready to Publish' then tm.full_name = new.publisher or (coalesce(new.publisher, '') = '' and coalesce(tm.role_publisher, false)) or tm.role in ('owner', 'manager')
                when 'Requested' then coalesce(tm.role_graphic_designer, false)
                when 'In Review' then coalesce(tm.can_approve_photo_cards, false) or tm.full_name = new.requested_by
                else false end)
          )
        );
    end if;
  end if;

  -- publish time changed: tell the crew
  if new.scheduled_publish_time is distinct from old.scheduled_publish_time
     and new.status not in ('Draft', 'Published', 'Dropped')
     and new.content_type is distinct from 'PHOTO CARD' then
    insert into notifications (organization_id, member_id, content_id, message)
    select tm.organization_id, tm.id, new.id::text,
           actor_display || ' changed the publish time of ' || label || ': '
             || coalesce(to_char(old.scheduled_publish_time at time zone 'Asia/Dhaka', 'DD Mon HH12:MI AM'), 'none')
             || ' to ' || coalesce(to_char(new.scheduled_publish_time at time zone 'Asia/Dhaka', 'DD Mon HH12:MI AM'), 'none')
    from team_members tm
    where tm.organization_id = new.organization_id
      and tm.active
      and tm.full_name is distinct from actor_name
      and tm.full_name = any(credited);
  end if;

  insert into notifications (organization_id, member_id, content_id, message)
  select tm.organization_id, tm.id, new.id::text,
         'You were assigned as ' || a.role_label || ' on ' || label
  from (values
         ('Research & Script Writer', new.writer, old.writer),
         ('Presenter', new.presenter_name, old.presenter_name),
         ('Video Editor', new.video_editor, old.video_editor),
         ('Camera Operator', new.camera_operator, old.camera_operator),
         ('Concept Creator', new.concept_creator, old.concept_creator),
         ('Producer', new.producer, old.producer),
         ('Publisher', new.publisher, old.publisher),
         ('Motion Graphics Designer', new.motion_graphics_designer, old.motion_graphics_designer),
         ('Graphic Designer', new.graphic_designer, old.graphic_designer),
         ('Voice Over Artist', new.voice_over_artist, old.voice_over_artist),
         ('Colorist', new.colorist, old.colorist),
         ('Light Designer', new.light_designer, old.light_designer),
         ('Sound Recordist', new.sound_recordist, old.sound_recordist),
         ('Teleprompter Operator', new.teleprompter_operator, old.teleprompter_operator),
         ('Audio Mixer', new.audio_mixer, old.audio_mixer),
         ('Live Video Switcher', new.live_video_switcher, old.live_video_switcher),
         ('Live Audio Mixer', new.live_audio_mixer, old.live_audio_mixer),
         ('Production Manager', new.production_manager, old.production_manager),
         ('Set Designer', new.set_designer, old.set_designer),
         ('Makeup Artist', new.makeup_artist, old.makeup_artist),
         ('Data Wrangler', new.data_wrangler, old.data_wrangler),
         ('Multimedia Journalist', new.multimedia_journalist, old.multimedia_journalist)
       ) as a(role_label, cur, prev)
  join team_members tm
    on tm.organization_id = new.organization_id
   and tm.active
   and tm.full_name = a.cur
  where a.cur is not null
    and a.cur is distinct from a.prev
    and tm.full_name is distinct from actor_name
    and not (coalesce(current_setting('nw.post_fill', true), '') = '1'
             and a.role_label in ('Motion Graphics Designer', 'Graphic Designer', 'Colorist', 'Audio Mixer')
             and a.cur = new.video_editor);

  return new;
end;
$$;

-- sanity check: the function exists and still has the assignment part and the new rules
do $$
declare src text;
begin
  select pg_get_functiondef(p.oid) into src from pg_proc p join pg_namespace n on n.oid = p.pronamespace
   where n.nspname = 'public' and p.proname = 'notify_content_update';
  if src is null or position('You were assigned as' in src) = 0 or position('your turn' in src) = 0 or position('changed the publish time' in src) = 0 then
    raise exception 'Check failed: notify_content_update was not replaced correctly';
  end if;
end $$;

commit;
