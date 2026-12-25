-- already run live (confirmed by the owner on 2026-12-25)
-- N202: external people can sign in and see ONLY the contents they are credited on (read-only) + answer their bookings
-- What it does:
--  1. my_member_row() now ignores external people. So every existing row rule (my_org_id / i_am_active / is_manager ...) is closed for
--     an external login: he cannot read contents, team, notices, channels, anything. (Staff are not affected.)
--  2. An external person may now have a login email (still never an auth link or any access tick).
--     Only the Owner or a Manager may set / change that email (trigger guard_team_members + insert policy).
--  3. New functions for the external home page (all match the person by the verified email of the signed-in user):
--       external_home()                     -> the person + his contents (only credited ones, basic fields, no script)
--       external_script(content_id)         -> the script, only for presenter / voice-over credit
--       answer_my_booking(booking_id, ans)  -> "can come" / "cannot come" (same effect as the public link; notifies the inviter)
-- Before: constraint team_members_external_rules also demanded (email IS NULL); guard_team_members refused any email on an external.

begin;

-- 1. staff only for the row rules
create or replace function public.my_member_row()
returns setof team_members language sql stable security definer set search_path = public as $$
  select * from public.team_members
  where auth.uid() is not null
    and member_type = 'staff'
    and (
      auth_user_id = auth.uid()
      or (auth_user_id is null and email is not null
          and lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')))
    )
  order by (auth_user_id = auth.uid()) desc nulls last
  limit 1
$$;

-- 2. login email on an external person
alter table public.team_members drop constraint team_members_external_rules;
alter table public.team_members add constraint team_members_external_rules check (
  member_type <> 'external'
  or (
    auth_user_id is null
    and role = 'general'
    and nickname is not null
    and phone ~ '^\+[1-9][0-9]{7,14}$'
    and not (can_write_edit_scripts or can_approve_scripts or can_edit_content_details or can_change_channel
             or can_reschedule_content or can_assign_video_editor or can_assign_presenter or can_review_videos
             or can_manage_sponsors or can_request_photo_cards or can_approve_photo_cards or can_manage_photo_templates)
  )
);

drop policy if exists team_members_insert_external on public.team_members;
create policy team_members_insert_external on public.team_members for insert to authenticated
  with check (
    organization_id = my_org_id() and member_type = 'external' and role = 'general'
    and can_manage_externals() and (email is null or is_manager())
  );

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

-- 3. the external person himself (matched by the verified email of the signed-in user)
create or replace function public.my_external_row()
returns setof team_members language sql stable security definer set search_path = public as $$
  select * from public.team_members
  where auth.uid() is not null
    and member_type = 'external'
    and email is not null
    and lower(btrim(email)) = lower(btrim(coalesce(auth.jwt() ->> 'email', '')))
  limit 1
$$;

create or replace function public.external_home()
returns jsonb language plpgsql stable security definer set search_path = public, pg_temp as $$
declare
  me public.team_members;
  org_name text;
  nm text;
  items jsonb;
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

  return jsonb_build_object(
    'state', 'ok',
    'org_name', org_name,
    'person', jsonb_build_object('id', me.id, 'full_name', me.full_name, 'nickname', me.nickname,
                                 'avatar_url', me.avatar_url, 'designation', me.designation, 'email', me.email),
    'items', items
  );
end;
$$;

create or replace function public.external_script(p_content_id bigint)
returns jsonb language plpgsql stable security definer set search_path = public, pg_temp as $$
declare
  me public.team_members;
  c public.contents;
  nm text;
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  select * into me from public.my_external_row();
  if me.id is null or me.active is not true then raise exception 'Not allowed'; end if;
  select * into c from public.contents where id = p_content_id and organization_id = me.organization_id;
  if c.id is null then raise exception 'Content not found'; end if;
  nm := lower(btrim(me.full_name));
  if not (nm = lower(btrim(coalesce(c.presenter_name, ''))) or nm = lower(btrim(coalesce(c.voice_over_artist, '')))) then
    raise exception 'The script is shared only with the presenter and the voice-over artist';
  end if;
  return jsonb_build_object('content_uid', c.content_uid, 'slug_name', c.slug_name, 'script', coalesce(c.script, ''));
end;
$$;

create or replace function public.answer_my_booking(p_booking_id uuid, p_answer text)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  me public.team_members;
  b public.bookings;
  c public.contents;
  role_label text;
  msg text;
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  if p_answer is null or p_answer not in ('confirmed', 'declined') then raise exception 'Invalid answer'; end if;
  select * into me from public.my_external_row();
  if me.id is null or me.active is not true then raise exception 'Not allowed'; end if;
  select * into b from public.bookings where id = p_booking_id and member_id = me.id for update;
  if b.id is null then return jsonb_build_object('state', 'invalid'); end if;
  if b.status = 'revoked' then return jsonb_build_object('state', 'revoked'); end if;
  if b.status = 'superseded' then return jsonb_build_object('state', 'replaced'); end if;
  if b.expires_at <= now() then return jsonb_build_object('state', 'expired'); end if;
  if b.status = p_answer then return jsonb_build_object('state', 'ok', 'status', b.status); end if;

  update public.bookings set status = p_answer, answered_at = now(), updated_at = now() where id = b.id;
  select * into c from public.contents where id = b.content_id;
  role_label := case b.role_field
    when 'presenter_name' then 'Presenter'
    when 'writer' then 'Research & Script Writer'
    else initcap(replace(b.role_field, '_', ' '))
  end;
  msg := coalesce(nullif(me.nickname, ''), me.full_name)
         || case when p_answer = 'confirmed' then ' can come' else ' cannot come' end
         || ' as ' || role_label
         || ' on ' || coalesce(c.slug_name, 'a booking')
         || ' (' || to_char(b.starts_at at time zone 'Asia/Dhaka', 'DD Mon HH12:MI AM') || ')';
  insert into public.notifications (organization_id, member_id, content_id, message)
  values (b.organization_id, b.invited_by, b.content_id::text, msg);
  return jsonb_build_object('state', 'ok', 'status', p_answer);
end;
$$;

revoke all on function public.my_external_row() from public, anon;
revoke all on function public.external_home() from public, anon;
revoke all on function public.external_script(bigint) from public, anon;
revoke all on function public.answer_my_booking(uuid, text) from public, anon;
grant execute on function public.external_home() to authenticated;
grant execute on function public.external_script(bigint) to authenticated;
grant execute on function public.answer_my_booking(uuid, text) to authenticated;

commit;
