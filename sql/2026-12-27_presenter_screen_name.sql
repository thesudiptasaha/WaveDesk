-- already run live (confirmed by the owner on 27 Dec 2026)
-- N207: Presenter "Screen Name" (the name shown on the video graphics), in Bangla and in English. Separate from the nickname (nickname = name inside the app).
-- Run once in the Supabase SQL Editor (one transaction).
-- 1. team_members.screen_name_bn and screen_name_en (text, up to 80 characters). Staff presenters change their own through the normal profile save
--    (the guard only locks roles and permissions); Owner / Managers change staff through the Team screen; Owner, Managers, Producers and
--    Production Managers change external people (existing guard rules, no change).
-- 2. update_my_external_profile(...) gets two more parameters (screen names); only a person with the Presenter role may set them.
-- 3. external_home() also returns role_presenter, screen_name_bn and screen_name_en of the person.
-- Rollback: alter table public.team_members drop column screen_name_bn, drop column screen_name_en;
--   then put back update_my_external_profile (4 parameters) and external_home from sql/2026-12-26_external_self_service.sql.

begin;

alter table public.team_members add column if not exists screen_name_bn text;
alter table public.team_members add column if not exists screen_name_en text;
alter table public.team_members drop constraint if exists team_members_screen_name_len;
alter table public.team_members add constraint team_members_screen_name_len
  check (char_length(coalesce(screen_name_bn, '')) <= 80 and char_length(coalesce(screen_name_en, '')) <= 80
         and coalesce(screen_name_bn, '') !~ E'[\n\r]' and coalesce(screen_name_en, '') !~ E'[\n\r]');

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
                                 'phone', me.phone, 'whatsapp', me.whatsapp,
                                 'role_presenter', coalesce(me.role_presenter, false),
                                 'screen_name_bn', me.screen_name_bn, 'screen_name_en', me.screen_name_en),
    'items', items,
    'entries', entries,
    'updates', updates
  );
end;
$$;

drop function if exists public.update_my_external_profile(text, text, text, text);
create or replace function public.update_my_external_profile(p_nickname text, p_phone text, p_whatsapp text, p_avatar_url text,
                                                             p_screen_name_bn text default null, p_screen_name_en text default null)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  me public.team_members;
  nick text := btrim(coalesce(p_nickname, ''));
  ph text := btrim(coalesce(p_phone, ''));
  wa text := nullif(btrim(coalesce(p_whatsapp, '')), '');
  av text := nullif(btrim(coalesce(p_avatar_url, '')), '');
  sbn text := nullif(btrim(coalesce(p_screen_name_bn, '')), '');
  sen text := nullif(btrim(coalesce(p_screen_name_en, '')), '');
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  select * into me from public.my_external_row();
  if me.id is null or me.active is not true then raise exception 'Not allowed'; end if;
  if char_length(nick) < 1 or char_length(nick) > 60 then raise exception 'Nickname must be 1 to 60 characters'; end if;
  if ph !~ '^\+[1-9][0-9]{7,14}$' then raise exception 'Phone must be in international format, like +8801712345678'; end if;
  if wa is not null and wa !~ '^\+[1-9][0-9]{7,14}$' then raise exception 'WhatsApp must be in international format, like +8801712345678'; end if;
  if av is not null and (char_length(av) > 600 or av !~ ('/avatars/' || me.organization_id::text || '/' || me.id::text || '\.jpg')) then
    raise exception 'Photo is not valid';
  end if;
  if (sbn is not null or sen is not null) and coalesce(me.role_presenter, false) is not true then
    raise exception 'Screen names are for presenters';
  end if;
  if char_length(coalesce(sbn, '')) > 80 or char_length(coalesce(sen, '')) > 80 or coalesce(sbn, '') ~ E'[\n\r]' or coalesce(sen, '') ~ E'[\n\r]' then
    raise exception 'A screen name can be up to 80 characters on one line';
  end if;
  perform set_config('nw.ext_self', '1', true);
  if coalesce(me.role_presenter, false) then
    update public.team_members set nickname = nick, phone = ph, whatsapp = wa, avatar_url = av, screen_name_bn = sbn, screen_name_en = sen where id = me.id;
  else
    update public.team_members set nickname = nick, phone = ph, whatsapp = wa, avatar_url = av where id = me.id;
  end if;
  perform set_config('nw.ext_self', '', true);
  return jsonb_build_object('nickname', nick, 'phone', ph, 'whatsapp', wa, 'avatar_url', av, 'screen_name_bn', sbn, 'screen_name_en', sen);
end;
$$;
revoke all on function public.update_my_external_profile(text, text, text, text, text, text) from public, anon;
grant execute on function public.update_my_external_profile(text, text, text, text, text, text) to authenticated;

commit;
