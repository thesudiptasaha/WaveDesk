-- already run live (confirmed by the owner on 26 Dec 2026)
-- N204: external people look after themselves
-- NOT run yet. Run once in the Supabase SQL Editor (one transaction).
-- 1. update_my_external_profile(nickname, phone, whatsapp, avatar_url): the signed-in EXTERNAL person changes only his own screen name, phone,
--    whatsapp and photo (his full name stays, because credits are saved by name). guard_team_members() lets exactly this function through.
-- 2. Storage: an external person may upload and replace his own photo avatars/<organization id>/<his member id>.jpg (nobody else's).
-- 3. notify_shoot_schedule_change(): when the planned shoot time, end or place of a content changes, every active EXTERNAL person credited on it gets
--    a message "Schedule changed: ..." (staff are not touched).
-- 4. external_home() also returns phone/whatsapp, his shoot entries (audition, test shoot ...), his latest 20 messages and a time_changed flag per content.
-- 5. external_mark_updates_read(): marks his messages as read.
-- Rollback: drop the functions/trigger of this file; put back external_home() and guard_team_members() from sql/2026-12-25_external_login.sql;
--           drop policy "avatars_external_insert", "avatars_external_update" on storage.objects.

begin;

CREATE OR REPLACE FUNCTION public.guard_team_members()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  me public.team_members;
  is_self boolean;
begin
  if auth.uid() is null then
    return new;  -- SQL Editor / server tools
  end if;
  -- N204: update_my_external_profile() changes only nickname, phone, whatsapp and photo of the signed-in external person
  if coalesce(current_setting('nw.ext_self', true), '') = '1' then
    return new;
  end if;
  select * into me from public.my_member_row();
  if new.organization_id is distinct from old.organization_id then
    raise exception 'A member cannot be moved to another organization';
  end if;
  if me.id is null or me.organization_id is distinct from old.organization_id then
    raise exception 'Not allowed';
  end if;
  is_self := (old.auth_user_id = auth.uid())
    or (old.auth_user_id is null and old.email is not null
        and lower(old.email) = lower(coalesce(auth.jwt() ->> 'email', '')));

  -- external people (no login): Owner, Managers, Producers and Production Managers may edit them
  if old.member_type = 'external' then
    if not public.can_manage_externals() then
      raise exception 'Only the Owner, Managers, Producers and Production Managers can change external people';
    end if;
    if new.member_type is distinct from 'external' or new.role is distinct from 'general'
       or new.auth_user_id is not null
       or new.user_id is distinct from old.user_id then
      raise exception 'External people cannot be given access permissions';
    end if;
    -- N202: only the Owner or a Manager may set or change the login email of an external person
    if new.email is distinct from old.email and not public.is_manager() then
      raise exception 'Only the Owner or a Manager can set the login email of an external person';
    end if;
    return new;
  end if;
  if new.member_type is distinct from old.member_type then
    raise exception 'A member type cannot be changed';
  end if;

  if me.role = 'owner' and coalesce(me.active, true) then
    return new;
  end if;

  if me.role = 'manager' and coalesce(me.active, true) and old.role = 'general' then
    if new.role is distinct from old.role then
      raise exception 'Only the Owner can change roles';
    end if;
    return new;
  end if;

  if is_self then
    if (new.role, new.active, new.email, new.user_id, new.employee_id,
        new.can_write_edit_scripts, new.can_approve_scripts, new.can_edit_content_details,
        new.can_change_channel, new.can_reschedule_content, new.can_assign_video_editor,
        new.can_assign_presenter, new.can_review_videos, new.can_manage_sponsors, new.can_request_photo_cards, new.can_approve_photo_cards, new.can_manage_photo_templates,
        new.role_research_script_writer, new.role_concept_creator, new.role_producer,
        new.role_presenter, new.role_camera_operator, new.role_light_designer,
        new.role_sound_recordist, new.role_teleprompter_operator, new.role_voice_over_artist, new.role_video_editor,
        new.role_motion_graphics_designer, new.role_graphic_designer, new.role_colorist,
        new.role_audio_mixer, new.role_live_video_switcher, new.role_live_audio_mixer,
        new.role_publisher, new.role_production_manager, new.role_set_designer, new.role_makeup_artist, new.role_data_wrangler, new.role_multimedia_journalist)
       is distinct from
       (old.role, old.active, old.email, old.user_id, old.employee_id,
        old.can_write_edit_scripts, old.can_approve_scripts, old.can_edit_content_details,
        old.can_change_channel, old.can_reschedule_content, old.can_assign_video_editor,
        old.can_assign_presenter, old.can_review_videos, old.can_manage_sponsors, old.can_request_photo_cards, old.can_approve_photo_cards, old.can_manage_photo_templates,
        old.role_research_script_writer, old.role_concept_creator, old.role_producer,
        old.role_presenter, old.role_camera_operator, old.role_light_designer,
        old.role_sound_recordist, old.role_teleprompter_operator, old.role_voice_over_artist, old.role_video_editor,
        old.role_motion_graphics_designer, old.role_graphic_designer, old.role_colorist,
        old.role_audio_mixer, old.role_live_video_switcher, old.role_live_audio_mixer,
        old.role_publisher, old.role_production_manager, old.role_set_designer, old.role_makeup_artist, old.role_data_wrangler, old.role_multimedia_journalist) then
      raise exception 'You can only change your own name, nickname, designation, photo and phone numbers';
    end if;
    if new.auth_user_id is distinct from old.auth_user_id
       and not (old.auth_user_id is null and new.auth_user_id = auth.uid()) then
      raise exception 'Login link cannot be changed';
    end if;
    return new;
  end if;

  raise exception 'Not allowed';
end;
$function$;
create or replace function public.external_home()
returns jsonb language plpgsql stable security definer set search_path = public, pg_temp as $$
declare
  me public.team_members;
  org_name text;
  nm text;
  items jsonb;
  entries jsonb;
  updates jsonb;
begin
  if auth.uid() is null then return jsonb_build_object('state', 'none'); end if;
  select * into me from public.my_external_row();
  if me.id is null then return jsonb_build_object('state', 'none'); end if;
  if me.active is not true then return jsonb_build_object('state', 'inactive'); end if;
  select o.name into org_name from public.organizations o where o.id = me.organization_id;
  nm := lower(btrim(me.full_name));

  select coalesce(jsonb_agg(x.item order by x.is_past, x.sort_at nulls last, x.id desc), '[]'::jsonb) into items
  from (
    select
      c.id,
      (c.status in ('Published', 'Dropped')) as is_past,
      coalesce(c.shoot_planned_at, c.scheduled_publish_time) as sort_at,
      jsonb_build_object(
        'id', c.id,
        'content_uid', c.content_uid,
        'slug_name', c.slug_name,
        'title', c.title,
        'channel', c.channel,
        'status', c.status,
        'content_type', c.content_type,
        'shoot_planned_at', c.shoot_planned_at,
        'shoot_planned_end_at', c.shoot_planned_end_at,
        'shoot_location', c.shoot_location,
        'scheduled_publish_time', c.scheduled_publish_time,
        'is_past', (c.status in ('Published', 'Dropped')),
        'my_roles', to_jsonb(array_remove(array[
          case when lower(btrim(coalesce(c.writer,''))) = nm then 'writer' end,
          case when lower(btrim(coalesce(c.presenter_name,''))) = nm then 'presenter_name' end,
          case when lower(btrim(coalesce(c.video_editor,''))) = nm then 'video_editor' end,
          case when lower(btrim(coalesce(c.camera_operator,''))) = nm then 'camera_operator' end,
          case when lower(btrim(coalesce(c.concept_creator,''))) = nm then 'concept_creator' end,
          case when lower(btrim(coalesce(c.producer,''))) = nm then 'producer' end,
          case when lower(btrim(coalesce(c.publisher,''))) = nm then 'publisher' end,
          case when lower(btrim(coalesce(c.motion_graphics_designer,''))) = nm then 'motion_graphics_designer' end,
          case when lower(btrim(coalesce(c.graphic_designer,''))) = nm then 'graphic_designer' end,
          case when lower(btrim(coalesce(c.voice_over_artist,''))) = nm then 'voice_over_artist' end,
          case when lower(btrim(coalesce(c.colorist,''))) = nm then 'colorist' end,
          case when lower(btrim(coalesce(c.light_designer,''))) = nm then 'light_designer' end,
          case when lower(btrim(coalesce(c.sound_recordist,''))) = nm then 'sound_recordist' end,
          case when lower(btrim(coalesce(c.teleprompter_operator,''))) = nm then 'teleprompter_operator' end,
          case when lower(btrim(coalesce(c.audio_mixer,''))) = nm then 'audio_mixer' end,
          case when lower(btrim(coalesce(c.live_video_switcher,''))) = nm then 'live_video_switcher' end,
          case when lower(btrim(coalesce(c.live_audio_mixer,''))) = nm then 'live_audio_mixer' end,
          case when lower(btrim(coalesce(c.production_manager,''))) = nm then 'production_manager' end,
          case when lower(btrim(coalesce(c.set_designer,''))) = nm then 'set_designer' end,
          case when lower(btrim(coalesce(c.makeup_artist,''))) = nm then 'makeup_artist' end,
          case when lower(btrim(coalesce(c.data_wrangler,''))) = nm then 'data_wrangler' end,
          case when lower(btrim(coalesce(c.multimedia_journalist,''))) = nm then 'multimedia_journalist' end
        ], null)),
        'time_changed', exists (
          select 1 from public.notifications n
          where n.member_id = me.id and n.content_id = c.id::text and n.read = false and n.message like 'Schedule changed:%'
        ),
        'show_script', (nm = lower(btrim(coalesce(c.presenter_name, ''))) or nm = lower(btrim(coalesce(c.voice_over_artist, '')))),
        'booking', (
          select jsonb_build_object(
            'id', b.id, 'status', b.status, 'role_field', b.role_field, 'starts_at', b.starts_at, 'place', b.place, 'note', b.note,
            'expires_at', b.expires_at, 'can_answer', (b.expires_at > now()),
            'invited_by_name', coalesce(nullif(inv.nickname, ''), inv.full_name),
            'invited_by_phone', inv.phone)
          from public.bookings b
          left join public.team_members inv on inv.id = b.invited_by
          where b.content_id = c.id and b.member_id = me.id and b.status in ('sent', 'confirmed', 'declined')
          order by b.created_at desc limit 1
        )
      ) as item
    from public.contents c
    where c.organization_id = me.organization_id
      and (lower(btrim(coalesce(c.writer,''))) = nm or lower(btrim(coalesce(c.presenter_name,''))) = nm or lower(btrim(coalesce(c.video_editor,''))) = nm or lower(btrim(coalesce(c.camera_operator,''))) = nm or lower(btrim(coalesce(c.concept_creator,''))) = nm or lower(btrim(coalesce(c.producer,''))) = nm or lower(btrim(coalesce(c.publisher,''))) = nm or lower(btrim(coalesce(c.motion_graphics_designer,''))) = nm or lower(btrim(coalesce(c.graphic_designer,''))) = nm or lower(btrim(coalesce(c.voice_over_artist,''))) = nm or lower(btrim(coalesce(c.colorist,''))) = nm or lower(btrim(coalesce(c.light_designer,''))) = nm or lower(btrim(coalesce(c.sound_recordist,''))) = nm or lower(btrim(coalesce(c.teleprompter_operator,''))) = nm or lower(btrim(coalesce(c.audio_mixer,''))) = nm or lower(btrim(coalesce(c.live_video_switcher,''))) = nm or lower(btrim(coalesce(c.live_audio_mixer,''))) = nm or lower(btrim(coalesce(c.production_manager,''))) = nm or lower(btrim(coalesce(c.set_designer,''))) = nm or lower(btrim(coalesce(c.makeup_artist,''))) = nm or lower(btrim(coalesce(c.data_wrangler,''))) = nm or lower(btrim(coalesce(c.multimedia_journalist,''))) = nm)
    order by (c.status in ('Published', 'Dropped')), coalesce(c.shoot_planned_at, c.scheduled_publish_time) nulls last, c.id desc
    limit 300
  ) x;

  -- shoots that have no content (audition, test shoot ...) where he is named
  select coalesce(jsonb_agg(jsonb_build_object(
      'id', e.id, 'kind', e.kind, 'title', e.title, 'status', e.status, 'planned_at', e.planned_at,
      'planned_end_at', e.planned_end_at, 'location', e.location) order by e.planned_at nulls last), '[]'::jsonb) into entries
  from public.shoot_entries e
  where e.organization_id = me.organization_id
    and e.status in ('planned', 'shooting')
    and me.id in (e.presenter_id, e.camera_operator_id, e.producer_id, e.production_manager_id);

  -- his latest messages (assigned, schedule changed ...)
  select coalesce(jsonb_agg(jsonb_build_object('id', u.id, 'message', u.message, 'read', u.read, 'created_at', u.created_at, 'content_id', u.content_id)
      order by u.created_at desc), '[]'::jsonb) into updates
  from (select * from public.notifications n where n.member_id = me.id order by n.created_at desc limit 20) u;

  return jsonb_build_object(
    'state', 'ok',
    'org_name', org_name,
    'person', jsonb_build_object('id', me.id, 'organization_id', me.organization_id, 'full_name', me.full_name, 'nickname', me.nickname,
                                 'avatar_url', me.avatar_url, 'designation', me.designation, 'email', me.email,
                                 'phone', me.phone, 'whatsapp', me.whatsapp),
    'items', items,
    'entries', entries,
    'updates', updates
  );
end;
$$;

create or replace function public.update_my_external_profile(p_nickname text, p_phone text, p_whatsapp text, p_avatar_url text)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  me public.team_members;
  nick text := btrim(coalesce(p_nickname, ''));
  ph text := btrim(coalesce(p_phone, ''));
  wa text := nullif(btrim(coalesce(p_whatsapp, '')), '');
  av text := nullif(btrim(coalesce(p_avatar_url, '')), '');
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  select * into me from public.my_external_row();
  if me.id is null or me.active is not true then raise exception 'Not allowed'; end if;
  if char_length(nick) < 1 or char_length(nick) > 60 then raise exception 'Screen name must be 1 to 60 characters'; end if;
  if ph !~ '^\+[1-9][0-9]{7,14}$' then raise exception 'Phone must be in international format, like +8801712345678'; end if;
  if wa is not null and wa !~ '^\+[1-9][0-9]{7,14}$' then raise exception 'WhatsApp must be in international format, like +8801712345678'; end if;
  if av is not null and (char_length(av) > 600 or av !~ ('/avatars/' || me.organization_id::text || '/' || me.id::text || '\.jpg')) then
    raise exception 'Photo is not valid';
  end if;
  perform set_config('nw.ext_self', '1', true);
  update public.team_members set nickname = nick, phone = ph, whatsapp = wa, avatar_url = av where id = me.id;
  perform set_config('nw.ext_self', '', true);
  return jsonb_build_object('nickname', nick, 'phone', ph, 'whatsapp', wa, 'avatar_url', av);
end;
$$;
revoke all on function public.update_my_external_profile(text, text, text, text) from public, anon;
grant execute on function public.update_my_external_profile(text, text, text, text) to authenticated;

create or replace function public.external_mark_updates_read()
returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare me public.team_members;
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  select * into me from public.my_external_row();
  if me.id is null or me.active is not true then raise exception 'Not allowed'; end if;
  update public.notifications set read = true where member_id = me.id and read = false;
end;
$$;
revoke all on function public.external_mark_updates_read() from public, anon;
grant execute on function public.external_mark_updates_read() to authenticated;

-- photo of his own: avatars/<organization id>/<his member id>.jpg
drop policy if exists avatars_external_insert on storage.objects;
create policy avatars_external_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and exists (
    select 1 from public.my_external_row() x where name = x.organization_id::text || '/' || x.id::text || '.jpg'));
drop policy if exists avatars_external_update on storage.objects;
create policy avatars_external_update on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and exists (
    select 1 from public.my_external_row() x where name = x.organization_id::text || '/' || x.id::text || '.jpg'))
  with check (bucket_id = 'avatars' and exists (
    select 1 from public.my_external_row() x where name = x.organization_id::text || '/' || x.id::text || '.jpg'));

-- schedule change -> message to the credited external people
create or replace function public.notify_shoot_schedule_change()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  label text;
  when_txt text;
begin
  if new.organization_id is null then return new; end if;
  if coalesce(current_setting('nw.bypass_guard', true), '') = '1' then return new; end if;
  label := coalesce(nullif(new.slug_name, ''), nullif(new.title, ''), 'Content');
  if new.shoot_planned_at is null then
    when_txt := 'shoot time removed';
  else
    when_txt := to_char(new.shoot_planned_at at time zone 'Asia/Dhaka', 'Dy DD Mon, HH12:MI AM');
    if new.shoot_planned_end_at is not null then
      when_txt := when_txt || ' to ' || to_char(new.shoot_planned_end_at at time zone 'Asia/Dhaka', 'HH12:MI AM');
    end if;
  end if;
  if nullif(btrim(coalesce(new.shoot_location, '')), '') is not null then
    when_txt := when_txt || ' at ' || btrim(new.shoot_location);
  end if;
  insert into public.notifications (organization_id, member_id, content_id, message)
  select tm.organization_id, tm.id, new.id::text, 'Schedule changed: ' || label || ' - ' || when_txt
  from public.team_members tm
  where tm.organization_id = new.organization_id and tm.active and tm.member_type = 'external'
    and lower(btrim(tm.full_name)) = any(array(
      select lower(btrim(v)) from unnest(array[
        new.writer, new.presenter_name, new.video_editor, new.camera_operator, new.concept_creator, new.producer, new.publisher,
        new.motion_graphics_designer, new.graphic_designer, new.voice_over_artist, new.colorist, new.light_designer, new.sound_recordist,
        new.teleprompter_operator, new.audio_mixer, new.live_video_switcher, new.live_audio_mixer, new.production_manager,
        new.set_designer, new.makeup_artist, new.data_wrangler, new.multimedia_journalist]) as v where v is not null));
  return new;
end;
$$;
drop trigger if exists notify_shoot_schedule_change_trg on public.contents;
create trigger notify_shoot_schedule_change_trg after update of shoot_planned_at, shoot_planned_end_at, shoot_location on public.contents
  for each row when (old.shoot_planned_at is distinct from new.shoot_planned_at
                     or old.shoot_planned_end_at is distinct from new.shoot_planned_end_at
                     or old.shoot_location is distinct from new.shoot_location)
  execute function public.notify_shoot_schedule_change();


commit;
