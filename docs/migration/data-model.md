# Data model (generated from the LIVE database, exported 2026-12-22)

Source: `docs/migration/live/live-schema-public.json` (made by `docs/migration/tools/export-live-schema.sql`, QUERY 1). This file is GENERATED: do not edit by hand; re-run the export after any SQL change and regenerate. Storage buckets/policies: the QUERY 2 result has not been received yet (the file sent contained the query text, not its result).

Extensions: pg_stat_statements, pgcrypto, plpgsql, supabase_vault, uuid-ossp. Enums: none. Views: none. Realtime publication tables: public.bookings, public.content_ads, public.contents, public.notices, public.notifications, public.team_members.

Helper functions used by the row rules: `my_org_id()`, `my_member_id()`, `my_role()`, `my_member_row()`, `is_manager()` (owner/manager and active), `i_am_active()`, `i_am_producer()`, `i_can_manage_sponsors()`, `i_can_manage_photo_templates()`, `can_manage_externals()`, `perm_of(member, permission)`.

## Tables (20)

| Table | Columns | RLS | Policies | Triggers |
|---|---|---|---|---|
| [advertisers](#advertisers) | 8 | on | 4 | 0 |
| [bookings](#bookings) | 15 | on | 1 | 0 |
| [channels](#channels) | 4 | on | 3 | 0 |
| [content_ads](#content_ads) | 11 | on | 4 | 1 |
| [content_counters](#content_counters) | 3 | on | 0 | 0 |
| [content_uid_counters](#content_uid_counters) | 3 | on | 0 | 0 |
| [contents](#contents) | 105 | on | 4 | 14 |
| [crew_notices](#crew_notices) | 10 | on | 2 | 0 |
| [notice_uid_counters](#notice_uid_counters) | 2 | on | 1 | 0 |
| [notices](#notices) | 10 | on | 4 | 1 |
| [notifications](#notifications) | 7 | on | 3 | 0 |
| [organizations](#organizations) | 4 | on | 1 | 0 |
| [personal_task_done](#personal_task_done) | 4 | on | 3 | 1 |
| [personal_tasks](#personal_tasks) | 17 | on | 4 | 2 |
| [photo_card_template_history](#photo_card_template_history) | 12 | on | 1 | 0 |
| [photo_card_templates](#photo_card_templates) | 19 | on | 4 | 1 |
| [platforms](#platforms) | 5 | on | 3 | 0 |
| [podcasts](#podcasts) | 6 | on | 4 | 0 |
| [team_members](#team_members) | 51 | on | 5 | 2 |
| [team_members_legacy](#team_members_legacy) | 5 | on | 0 | 0 |

### advertisers

| Column | Type | Null | Default |
|---|---|---|---|
| id | uuid | no | `gen_random_uuid()` |
| organization_id | uuid | no |  |
| name | text | no |  |
| phone | text | yes |  |
| logo_url | text | yes |  |
| note | text | yes |  |
| active | boolean | no | `true` |
| created_at | timestamp with time zone | no | `now()` |

Constraints:
- `advertisers_organization_id_fkey` (f): FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE
- `advertisers_pkey` (p): PRIMARY KEY (id)

Indexes:
- `CREATE UNIQUE INDEX advertisers_org_name_uq ON public.advertisers USING btree (organization_id, lower(name))`
- `CREATE UNIQUE INDEX advertisers_pkey ON public.advertisers USING btree (id)`

Row rules (RLS):
- **advertisers_delete** DELETE: ((organization_id = my_org_id()) AND is_manager())
- **advertisers_insert** INSERT: ((organization_id = my_org_id()) AND is_manager())
- **advertisers_select** SELECT: ((organization_id = my_org_id()) AND i_am_active())
- **advertisers_update** UPDATE: ((organization_id = my_org_id()) AND is_manager())

### bookings

| Column | Type | Null | Default |
|---|---|---|---|
| id | uuid | no | `gen_random_uuid()` |
| organization_id | uuid | no |  |
| content_id | bigint | yes |  |
| member_id | uuid | no |  |
| role_field | text | no |  |
| starts_at | timestamp with time zone | no |  |
| place | text | yes |  |
| note | text | yes |  |
| token_hash | text | no |  |
| expires_at | timestamp with time zone | no |  |
| status | text | no | `'sent'::text` |
| answered_at | timestamp with time zone | yes |  |
| invited_by | uuid | no |  |
| created_at | timestamp with time zone | no | `now()` |
| updated_at | timestamp with time zone | no | `now()` |

Constraints:
- `bookings_content_id_fkey` (f): FOREIGN KEY (content_id) REFERENCES contents(id) ON DELETE CASCADE
- `bookings_invited_by_fkey` (f): FOREIGN KEY (invited_by) REFERENCES team_members(id) ON DELETE RESTRICT
- `bookings_member_id_fkey` (f): FOREIGN KEY (member_id) REFERENCES team_members(id) ON DELETE RESTRICT
- `bookings_note_len` (c): CHECK (((note IS NULL) OR (char_length(note) <= 2000)))
- `bookings_organization_id_fkey` (f): FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE
- `bookings_pkey` (p): PRIMARY KEY (id)
- `bookings_place_len` (c): CHECK (((place IS NULL) OR (char_length(place) <= 300)))
- `bookings_role_field_check` (c): CHECK ((role_field = ANY (ARRAY['concept_creator'::text, 'writer'::text, 'production_manager'::text, 'producer'::text, 'presenter_name'::text, 'set_designer'::text, 'camera_operator'::text, 'teleprompter_operator'::text, 'light_designer'::text, 'sound_recordist'::text, 'data_wrangler'::text, 'makeup_artist'::text, 'voice_over_artist'::text, 'video_editor'::text, 'motion_graphics_designer'::text, 'graphic_designer'::text, 'colorist'::text, 'audio_mixer'::text, 'publisher'::text, 'live_video_switcher'::text, 'live_audio_mixer'::text, 'multimedia_journalist'::text])))
- `bookings_status_check` (c): CHECK ((status = ANY (ARRAY['sent'::text, 'confirmed'::text, 'declined'::text, 'revoked'::text, 'superseded'::text])))

Indexes:
- `CREATE INDEX bookings_content_idx ON public.bookings USING btree (content_id)`
- `CREATE INDEX bookings_member_idx ON public.bookings USING btree (member_id)`
- `CREATE UNIQUE INDEX bookings_pkey ON public.bookings USING btree (id)`
- `CREATE UNIQUE INDEX bookings_token_hash_key ON public.bookings USING btree (token_hash)`

Row rules (RLS):
- **bookings_select_org** SELECT: (organization_id = my_org_id())

### channels

| Column | Type | Null | Default |
|---|---|---|---|
| id | bigint | no |  |
| name | text | no |  |
| created_at | timestamp with time zone | yes | `now()` |
| organization_id | uuid | yes |  |

Constraints:
- `channels_name_key` (u): UNIQUE (name)
- `channels_organization_id_fkey` (f): FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE
- `channels_pkey` (p): PRIMARY KEY (id)

Indexes:
- `CREATE UNIQUE INDEX channels_name_key ON public.channels USING btree (name)`
- `CREATE UNIQUE INDEX channels_org_name_key ON public.channels USING btree (organization_id, lower(name))`
- `CREATE UNIQUE INDEX channels_pkey ON public.channels USING btree (id)`

Row rules (RLS):
- **nw_channels_delete** DELETE: ((organization_id = my_org_id()) AND is_manager())
- **nw_channels_insert** INSERT: ((organization_id = my_org_id()) AND is_manager())
- **nw_channels_select** SELECT: (organization_id = my_org_id())

### content_ads

| Column | Type | Null | Default |
|---|---|---|---|
| id | uuid | no | `gen_random_uuid()` |
| organization_id | uuid | no |  |
| content_id | bigint | no |  |
| advertiser_id | uuid | no |  |
| ad_type | text | no |  |
| instruction | text | yes |  |
| file_note | text | yes |  |
| status | text | no | `'agreed'::text` |
| created_by | text | yes |  |
| created_at | timestamp with time zone | no | `now()` |
| updated_at | timestamp with time zone | no | `now()` |

Constraints:
- `content_ads_ad_type_check` (c): CHECK ((ad_type = ANY (ARRAY['spoken'::text, 'intro_clip'::text, 'outro_clip'::text, 'logo_dog'::text, 'l_shape'::text, 'caption'::text, 'other'::text])))
- `content_ads_advertiser_id_fkey` (f): FOREIGN KEY (advertiser_id) REFERENCES advertisers(id) ON DELETE RESTRICT
- `content_ads_content_id_fkey` (f): FOREIGN KEY (content_id) REFERENCES contents(id) ON DELETE CASCADE
- `content_ads_organization_id_fkey` (f): FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE
- `content_ads_pkey` (p): PRIMARY KEY (id)
- `content_ads_status_check` (c): CHECK ((status = ANY (ARRAY['agreed'::text, 'added'::text, 'aired'::text])))

Indexes:
- `CREATE INDEX content_ads_advertiser_idx ON public.content_ads USING btree (advertiser_id)`
- `CREATE INDEX content_ads_org_content_idx ON public.content_ads USING btree (organization_id, content_id)`
- `CREATE UNIQUE INDEX content_ads_pkey ON public.content_ads USING btree (id)`

Row rules (RLS):
- **content_ads_delete** DELETE: ((organization_id = my_org_id()) AND i_can_manage_sponsors())
- **content_ads_insert** INSERT: ((organization_id = my_org_id()) AND i_can_manage_sponsors() AND (EXISTS ( SELECT 1    FROM contents c   WHERE ((c.id = content_ads.content_id) AND (c.organization_id = c.organization_id)))) AND (EXISTS ( SELECT 1    FROM advertisers a   WHERE ((a.id = content_ads.advertiser_id) AND (a.organization_id = a.organization_id)))))
- **content_ads_select** SELECT: ((organization_id = my_org_id()) AND i_am_active())
- **content_ads_update** UPDATE: ((organization_id = my_org_id()) AND i_can_manage_sponsors())

Triggers:
- `CREATE TRIGGER content_ads_touch_trg BEFORE UPDATE ON public.content_ads FOR EACH ROW EXECUTE FUNCTION content_ads_touch()`

### content_counters

| Column | Type | Null | Default |
|---|---|---|---|
| organization_id | uuid | no |  |
| day | date | no |  |
| last_number | integer | no | `0` |

Constraints:
- `content_counters_pkey` (p): PRIMARY KEY (organization_id, day)

Indexes:
- `CREATE UNIQUE INDEX content_counters_pkey ON public.content_counters USING btree (organization_id, day)`

### content_uid_counters

| Column | Type | Null | Default |
|---|---|---|---|
| org_key | text | no |  |
| day | date | no |  |
| last_n | integer | no | `0` |

Constraints:
- `content_uid_counters_pkey` (p): PRIMARY KEY (org_key, day)

Indexes:
- `CREATE UNIQUE INDEX content_uid_counters_pkey ON public.content_uid_counters USING btree (org_key, day)`

### contents

| Column | Type | Null | Default |
|---|---|---|---|
| id | bigint | no | `nextval('contents_id_seq'::regclass)` |
| content_uid | text | yes |  |
| slug_name | text | no |  |
| title | text | no |  |
| status | text | yes | `'Ready for Shoot'::text` |
| writer_name | text | yes |  |
| presenter_name | text | yes |  |
| editor_name | text | yes |  |
| script_body | text | yes |  |
| raw_footage_url | text | yes |  |
| master_export_url | text | yes |  |
| scheduled_publish_time | timestamp with time zone | yes | `now()` |
| created_at | timestamp with time zone | yes | `now()` |
| channel | text | yes |  |
| pipeline_type | text | yes | `'standard'::text` |
| previous_status | text | yes |  |
| published_at | timestamp with time zone | yes |  |
| target_platforms | jsonb | yes | `'["youtube", "facebook"]'::jsonb` |
| writer | text | yes |  |
| presenter | text | yes |  |
| camera_operator | text | yes |  |
| video_editor | text | yes |  |
| published_by | text | yes |  |
| archive_shelf_id | text | yes |  |
| script | text | yes | `''::text` |
| script_locked | boolean | yes | `false` |
| raw_footage_link | text | yes |  |
| project_file_url | text | yes |  |
| live_video_url | text | yes |  |
| shorts | jsonb | yes | `'[]'::jsonb` |
| revisions | jsonb | yes | `'[]'::jsonb` |
| audit_log | jsonb | yes | `'[]'::jsonb` |
| hold_reason | text | yes |  |
| drop_reason | text | yes |  |
| reshoot_reason | text | yes |  |
| organization_id | uuid | yes |  |
| content_type | text | yes |  |
| thumbnail_text | text | yes |  |
| is_script_locked | boolean | no | `false` |
| post_caption | text | yes |  |
| seo_keywords | text | yes |  |
| hashtags | text | yes |  |
| short_days | text[] | no | `'{}'::text[]` |
| concept_creator | text | yes |  |
| producer | text | yes |  |
| publisher | text | yes |  |
| motion_graphics_designer | text | yes |  |
| colorist | text | yes |  |
| light_designer | text | yes |  |
| sound_recordist | text | yes |  |
| audio_mixer | text | yes |  |
| live_video_switcher | text | yes |  |
| live_audio_mixer | text | yes |  |
| reference_files | jsonb | no | `'[]'::jsonb` |
| published_links | jsonb | no | `'{}'::jsonb` |
| graphic_designer | text | yes |  |
| voice_over_artist | text | yes |  |
| went_live_at | timestamp with time zone | yes |  |
| teleprompter_operator | text | yes |  |
| script_saved_at | timestamp with time zone | yes |  |
| production_manager | text | yes |  |
| set_designer | text | yes |  |
| makeup_artist | text | yes |  |
| data_wrangler | text | yes |  |
| shoot_started_at | timestamp with time zone | yes |  |
| shoot_finished_at | timestamp with time zone | yes |  |
| production_notes | text | yes |  |
| files_delivered_at | timestamp with time zone | yes |  |
| files_delivered_by | text | yes |  |
| files_received_at | timestamp with time zone | yes |  |
| files_received_by | text | yes |  |
| files_problem_at | timestamp with time zone | yes |  |
| files_problem_by | text | yes |  |
| files_problem_note | text | yes |  |
| publish_help_at | timestamp with time zone | yes |  |
| publish_help_by | text | yes |  |
| publish_help_note | text | yes |  |
| multimedia_journalist | text | yes |  |
| shoot_location | text | yes |  |
| template_id | bigint | yes |  |
| card_fields | jsonb | no | `'{}'::jsonb` |
| is_emergency | boolean | no | `false` |
| card_source | text | yes |  |
| designer_instructions | text | yes |  |
| card_folder | text | yes |  |
| linked_content_uid | text | yes |  |
| requested_by | text | yes |  |
| requested_at | timestamp with time zone | yes |  |
| designer_taken_at | timestamp with time zone | yes |  |
| made_at | timestamp with time zone | yes |  |
| approved_by | text | yes |  |
| approved_at | timestamp with time zone | yes |  |
| review_skipped | boolean | no | `false` |
| correction_count | integer | no | `0` |
| correction_note | text | yes |  |
| updated_at | timestamp with time zone | no | `now()` |
| podcast_id | uuid | yes |  |
| season | integer | yes |  |
| episode | integer | yes |  |
| shoot_planned_at | timestamp with time zone | yes |  |
| uploader | text | yes |  |
| collaborator | text | yes |  |
| publisher_note | text | yes |  |
| connected_uids | jsonb | no | `'[]'::jsonb` |
| shoot_planned_end_at | timestamp with time zone | yes |  |

Constraints:
- `contents_content_type_valid` (c): CHECK ((content_type = ANY (ARRAY['EXPLAINER'::text, 'LIVE'::text, 'RECORDED LIVE'::text, 'SOT'::text, 'PACKAGE'::text, 'SHOW'::text, 'UNCUT'::text, 'PHOTO CARD'::text, 'PODCAST'::text])))
- `contents_content_uid_key` (u): UNIQUE (content_uid)
- `contents_episode_check` (c): CHECK (((episode IS NULL) OR (episode >= 1)))
- `contents_organization_id_fkey` (f): FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE SET NULL
- `contents_pkey` (p): PRIMARY KEY (id)
- `contents_podcast_id_fkey` (f): FOREIGN KEY (podcast_id) REFERENCES podcasts(id) ON DELETE RESTRICT
- `contents_season_check` (c): CHECK (((season IS NULL) OR (season >= 1)))
- `contents_template_id_fkey` (f): FOREIGN KEY (template_id) REFERENCES photo_card_templates(id) ON DELETE RESTRICT

Indexes:
- `CREATE UNIQUE INDEX contents_content_uid_key ON public.contents USING btree (content_uid)`
- `CREATE INDEX contents_org_time_idx ON public.contents USING btree (organization_id, scheduled_publish_time)`
- `CREATE INDEX contents_org_updated_at_idx ON public.contents USING btree (organization_id, updated_at)`
- `CREATE UNIQUE INDEX contents_pkey ON public.contents USING btree (id)`
- `CREATE UNIQUE INDEX contents_podcast_episode_uq ON public.contents USING btree (podcast_id, season, episode) WHERE ((podcast_id IS NOT NULL) AND (status <> 'Dropped'::text))`
- `CREATE INDEX contents_uid_idx ON public.contents USING btree (content_uid)`
- `CREATE UNIQUE INDEX contents_uid_unique ON public.contents USING btree (content_uid) WHERE (content_uid ~~ 'CON-%'::text)`

Row rules (RLS):
- **nw_contents_delete** DELETE: ((organization_id = my_org_id()) AND is_manager())
- **nw_contents_insert** INSERT: ((organization_id = my_org_id()) AND i_am_active())
- **nw_contents_select** SELECT: ((organization_id = my_org_id()) AND i_am_active())
- **nw_contents_update** UPDATE: ((organization_id = my_org_id()) AND i_am_active())

Triggers:
- `CREATE TRIGGER contents_assign_uid BEFORE INSERT OR UPDATE ON public.contents FOR EACH ROW EXECUTE FUNCTION assign_content_uid()`
- `CREATE TRIGGER contents_crew_notice_trg AFTER INSERT OR UPDATE OF shoot_planned_at, set_designer, light_designer, makeup_artist, graphic_designer ON public.contents FOR EACH ROW EXECUTE FUNCTION contents_crew_notice()`
- `CREATE TRIGGER contents_crew_plan_guard_trg BEFORE INSERT OR UPDATE ON public.contents FOR EACH ROW EXECUTE FUNCTION contents_crew_plan_guard()`
- `CREATE TRIGGER contents_guard_insert BEFORE INSERT ON public.contents FOR EACH ROW EXECUTE FUNCTION guard_contents_insert()`
- `CREATE TRIGGER contents_guard_update BEFORE UPDATE ON public.contents FOR EACH ROW EXECUTE FUNCTION guard_contents_update()`
- `CREATE TRIGGER contents_guard_update_production BEFORE UPDATE ON public.contents FOR EACH ROW EXECUTE FUNCTION contents_production_rules()`
- `CREATE TRIGGER contents_notify_insert AFTER INSERT ON public.contents FOR EACH ROW EXECUTE FUNCTION notify_content_insert()`
- `CREATE TRIGGER contents_notify_update AFTER UPDATE ON public.contents FOR EACH ROW EXECUTE FUNCTION notify_content_update()`
- `CREATE TRIGGER contents_podcast_guard_trg BEFORE INSERT OR UPDATE ON public.contents FOR EACH ROW EXECUTE FUNCTION contents_podcast_guard()`
- `CREATE TRIGGER contents_post_production BEFORE UPDATE ON public.contents FOR EACH ROW EXECUTE FUNCTION contents_post_production_rules()`
- `CREATE TRIGGER contents_publish_check BEFORE UPDATE ON public.contents FOR EACH ROW EXECUTE FUNCTION contents_publish_check_rules()`
- `CREATE TRIGGER contents_set_short_days BEFORE INSERT OR UPDATE ON public.contents FOR EACH ROW EXECUTE FUNCTION set_short_days()`
- `CREATE TRIGGER trg_contents_script_saved_at BEFORE INSERT OR UPDATE ON public.contents FOR EACH ROW EXECUTE FUNCTION set_script_saved_at()`
- `CREATE TRIGGER zz_contents_touch_updated_at BEFORE UPDATE ON public.contents FOR EACH ROW EXECUTE FUNCTION touch_contents_updated_at()`

### crew_notices

| Column | Type | Null | Default |
|---|---|---|---|
| id | uuid | no | `gen_random_uuid()` |
| organization_id | uuid | no |  |
| content_id | text | no |  |
| role_key | text | no |  |
| person_name | text | no |  |
| shoot_planned_at | timestamp with time zone | yes |  |
| late | boolean | no | `false` |
| source | text | no | `'auto'::text` |
| created_by | text | yes |  |
| created_at | timestamp with time zone | no | `now()` |

Constraints:
- `crew_notices_organization_id_fkey` (f): FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE
- `crew_notices_pkey` (p): PRIMARY KEY (id)
- `crew_notices_role_key_check` (c): CHECK ((role_key = ANY (ARRAY['set_designer'::text, 'light_designer'::text, 'makeup_artist'::text, 'graphic_designer'::text])))
- `crew_notices_source_check` (c): CHECK ((source = ANY (ARRAY['auto'::text, 'manual'::text])))

Indexes:
- `CREATE INDEX crew_notices_content_idx ON public.crew_notices USING btree (content_id, role_key)`
- `CREATE UNIQUE INDEX crew_notices_pkey ON public.crew_notices USING btree (id)`

Row rules (RLS):
- **crew_notices_insert** INSERT: ((organization_id = my_org_id()) AND (source = 'manual'::text) AND (is_manager() OR i_am_producer()))
- **crew_notices_select** SELECT: ((organization_id = my_org_id()) AND i_am_active())

### notice_uid_counters

| Column | Type | Null | Default |
|---|---|---|---|
| day | text | no |  |
| last_seq | integer | no | `0` |

Constraints:
- `notice_uid_counters_pkey` (p): PRIMARY KEY (day)

Indexes:
- `CREATE UNIQUE INDEX notice_uid_counters_pkey ON public.notice_uid_counters USING btree (day)`

Row rules (RLS):
- **Authenticated read notice_uid_counters** SELECT: true

### notices

| Column | Type | Null | Default |
|---|---|---|---|
| id | uuid | no | `gen_random_uuid()` |
| organization_id | uuid | no |  |
| title | text | no |  |
| body | text | no |  |
| author_id | uuid | yes |  |
| author_name | text | no |  |
| priority | text | no | `'normal'::text` |
| created_at | timestamp with time zone | no | `now()` |
| updated_at | timestamp with time zone | no | `now()` |
| notice_uid | text | yes |  |

Constraints:
- `notices_author_id_fkey` (f): FOREIGN KEY (author_id) REFERENCES team_members(id) ON DELETE SET NULL
- `notices_notice_uid_key` (u): UNIQUE (notice_uid)
- `notices_organization_id_fkey` (f): FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE
- `notices_pkey` (p): PRIMARY KEY (id)
- `notices_priority_check` (c): CHECK ((priority = ANY (ARRAY['normal'::text, 'urgent'::text, 'info'::text])))

Indexes:
- `CREATE INDEX idx_notices_org_created ON public.notices USING btree (organization_id, created_at DESC)`
- `CREATE UNIQUE INDEX notices_notice_uid_key ON public.notices USING btree (notice_uid)`
- `CREATE UNIQUE INDEX notices_pkey ON public.notices USING btree (id)`

Row rules (RLS):
- **Active team members can read notices** SELECT: ((organization_id = my_org_id()) AND i_am_active())
- **Managers can create notices** INSERT: ((organization_id = my_org_id()) AND is_manager())
- **Managers can delete notices** DELETE: ((organization_id = my_org_id()) AND is_manager())
- **Managers can update notices** UPDATE: ((organization_id = my_org_id()) AND is_manager())

Triggers:
- `CREATE TRIGGER trg_notices_assign_uid BEFORE INSERT ON public.notices FOR EACH ROW EXECUTE FUNCTION notices_assign_uid()`

### notifications

| Column | Type | Null | Default |
|---|---|---|---|
| id | bigint | no |  |
| organization_id | uuid | yes |  |
| member_id | uuid | no |  |
| content_id | text | yes |  |
| message | text | no |  |
| read | boolean | no | `false` |
| created_at | timestamp with time zone | no | `now()` |

Constraints:
- `notifications_member_id_fkey` (f): FOREIGN KEY (member_id) REFERENCES team_members(id) ON DELETE CASCADE
- `notifications_organization_id_fkey` (f): FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE
- `notifications_pkey` (p): PRIMARY KEY (id)

Indexes:
- `CREATE INDEX notifications_member_idx ON public.notifications USING btree (member_id, created_at DESC)`
- `CREATE UNIQUE INDEX notifications_pkey ON public.notifications USING btree (id)`

Row rules (RLS):
- **nw_notif_delete** DELETE: ((member_id = my_member_id()) OR ((organization_id = my_org_id()) AND is_manager()))
- **nw_notif_select** SELECT: (member_id = my_member_id())
- **nw_notif_update** UPDATE: (member_id = my_member_id())

### organizations

| Column | Type | Null | Default |
|---|---|---|---|
| id | uuid | no | `gen_random_uuid()` |
| name | text | no |  |
| owner_id | uuid | yes |  |
| created_at | timestamp with time zone | no | `now()` |

Constraints:
- `organizations_pkey` (p): PRIMARY KEY (id)

Indexes:
- `CREATE UNIQUE INDEX organizations_pkey ON public.organizations USING btree (id)`

Row rules (RLS):
- **nw_org_select** SELECT: (id = my_org_id())

### personal_task_done

| Column | Type | Null | Default |
|---|---|---|---|
| task_id | uuid | no |  |
| done_on | date | no |  |
| member_id | uuid | no |  |
| created_at | timestamp with time zone | no | `now()` |

Constraints:
- `personal_task_done_pkey` (p): PRIMARY KEY (task_id, done_on)
- `personal_task_done_task_id_fkey` (f): FOREIGN KEY (task_id) REFERENCES personal_tasks(id) ON DELETE CASCADE

Indexes:
- `CREATE INDEX personal_task_done_member_idx ON public.personal_task_done USING btree (member_id, done_on)`
- `CREATE UNIQUE INDEX personal_task_done_pkey ON public.personal_task_done USING btree (task_id, done_on)`

Row rules (RLS):
- **ptd_delete** DELETE: (member_id = my_member_id())
- **ptd_insert** INSERT: ((member_id = my_member_id()) AND (EXISTS ( SELECT 1    FROM personal_tasks t   WHERE ((t.id = personal_task_done.task_id) AND (t.member_id = my_member_id())))))
- **ptd_select** SELECT: (member_id = my_member_id())

Triggers:
- `CREATE TRIGGER personal_task_done_bi BEFORE INSERT ON public.personal_task_done FOR EACH ROW EXECUTE FUNCTION personal_task_done_before_insert()`

### personal_tasks

| Column | Type | Null | Default |
|---|---|---|---|
| id | uuid | no | `gen_random_uuid()` |
| organization_id | uuid | no |  |
| member_id | uuid | no |  |
| title | text | no |  |
| note | text | yes |  |
| due_date | date | yes |  |
| due_time | time without time zone | yes |  |
| content_id | text | yes |  |
| status | text | no | `'open'::text` |
| done_at | timestamp with time zone | yes |  |
| repeat_kind | text | no | `'none'::text` |
| repeat_weekdays | smallint[] | yes |  |
| repeat_month_day | smallint | yes |  |
| skip_friday | boolean | no | `false` |
| stopped | boolean | no | `false` |
| created_at | timestamp with time zone | no | `now()` |
| updated_at | timestamp with time zone | no | `now()` |

Constraints:
- `personal_tasks_member_id_fkey` (f): FOREIGN KEY (member_id) REFERENCES team_members(id) ON DELETE CASCADE
- `personal_tasks_pkey` (p): PRIMARY KEY (id)
- `pt_content_len` (c): CHECK (((content_id IS NULL) OR (char_length(content_id) <= 60)))
- `pt_month_day` (c): CHECK (((repeat_month_day IS NULL) OR ((repeat_month_day >= 1) AND (repeat_month_day <= 31))))
- `pt_note_len` (c): CHECK (((note IS NULL) OR (char_length(note) <= 1000)))
- `pt_repeat_kind` (c): CHECK ((repeat_kind = ANY (ARRAY['none'::text, 'daily'::text, 'weekly'::text, 'monthly'::text])))
- `pt_repeat_needs_start` (c): CHECK (((repeat_kind = 'none'::text) OR (due_date IS NOT NULL)))
- `pt_repeat_shape` (c): CHECK ((((repeat_kind = 'none'::text) AND (repeat_weekdays IS NULL) AND (repeat_month_day IS NULL) AND (skip_friday = false)) OR ((repeat_kind = 'daily'::text) AND (repeat_weekdays IS NULL) AND (repeat_month_day IS NULL)) OR ((repeat_kind = 'weekly'::text) AND (repeat_weekdays IS NOT NULL) AND (cardinality(repeat_weekdays) >= 1) AND (repeat_month_day IS NULL)) OR ((repeat_kind = 'monthly'::text) AND (repeat_month_day IS NOT NULL) AND (repeat_weekdays IS NULL))))
- `pt_repeat_stays_open` (c): CHECK (((repeat_kind = 'none'::text) OR (status = 'open'::text)))
- `pt_status` (c): CHECK ((status = ANY (ARRAY['open'::text, 'done'::text])))
- `pt_time_needs_date` (c): CHECK (((due_time IS NULL) OR (due_date IS NOT NULL)))
- `pt_title_len` (c): CHECK (((char_length(btrim(title)) >= 1) AND (char_length(btrim(title)) <= 200)))
- `pt_weekdays` (c): CHECK (((repeat_weekdays IS NULL) OR (repeat_weekdays <@ ARRAY[(0)::smallint, (1)::smallint, (2)::smallint, (3)::smallint, (4)::smallint, (5)::smallint, (6)::smallint])))

Indexes:
- `CREATE INDEX personal_tasks_member_idx ON public.personal_tasks USING btree (member_id, status)`
- `CREATE UNIQUE INDEX personal_tasks_pkey ON public.personal_tasks USING btree (id)`

Row rules (RLS):
- **pt_delete** DELETE: (member_id = my_member_id())
- **pt_insert** INSERT: ((member_id = my_member_id()) AND (organization_id = my_org_id()))
- **pt_select** SELECT: (member_id = my_member_id())
- **pt_update** UPDATE: (member_id = my_member_id())

Triggers:
- `CREATE TRIGGER personal_tasks_bi BEFORE INSERT ON public.personal_tasks FOR EACH ROW EXECUTE FUNCTION personal_tasks_before_insert()`
- `CREATE TRIGGER personal_tasks_bu BEFORE UPDATE ON public.personal_tasks FOR EACH ROW EXECUTE FUNCTION personal_tasks_before_update()`

### photo_card_template_history

| Column | Type | Null | Default |
|---|---|---|---|
| id | bigint | no |  |
| organization_id | uuid | no |  |
| template_id | bigint | no |  |
| action | text | no |  |
| version_no | integer | yes |  |
| changed_by | text | yes |  |
| changed_at | timestamp with time zone | no | `now()` |
| note | text | yes |  |
| template_channel | text | yes |  |
| template_number | integer | yes |  |
| template_name | text | yes |  |
| changes | jsonb | no | `'{}'::jsonb` |

Constraints:
- `photo_card_template_history_action_check` (c): CHECK ((action = ANY (ARRAY['created'::text, 'updated'::text, 'deleted'::text])))
- `photo_card_template_history_pkey` (p): PRIMARY KEY (id)

Indexes:
- `CREATE UNIQUE INDEX photo_card_template_history_pkey ON public.photo_card_template_history USING btree (id)`
- `CREATE INDEX photo_card_template_history_tpl_idx ON public.photo_card_template_history USING btree (organization_id, template_id, changed_at DESC)`

Row rules (RLS):
- **photo_card_template_history_select** SELECT: ((organization_id = my_org_id()) AND i_can_manage_photo_templates())

### photo_card_templates

| Column | Type | Null | Default |
|---|---|---|---|
| id | bigint | no |  |
| organization_id | uuid | no |  |
| channel | text | no |  |
| number | integer | no |  |
| name | text | no |  |
| fields | jsonb | no | `'[]'::jsonb` |
| sample_url | text | yes |  |
| active | boolean | no | `true` |
| created_at | timestamp with time zone | no | `now()` |
| created_by | text | yes |  |
| source_package | text | yes |  |
| source_file_name | text | yes |  |
| current_file_name | text | yes |  |
| designed_by | text | yes |  |
| archive_location | text | yes |  |
| version_no | integer | no | `1` |
| updated_by | text | yes |  |
| updated_at | timestamp with time zone | yes |  |
| last_change_note | text | yes |  |

Constraints:
- `photo_card_templates_fields_check` (c): CHECK ((jsonb_typeof(fields) = 'array'::text))
- `photo_card_templates_number_check` (c): CHECK ((number > 0))
- `photo_card_templates_organization_id_channel_number_key` (u): UNIQUE (organization_id, channel, number)
- `photo_card_templates_pkey` (p): PRIMARY KEY (id)

Indexes:
- `CREATE UNIQUE INDEX photo_card_templates_current_file_name_uq ON public.photo_card_templates USING btree (organization_id, lower(btrim(current_file_name))) WHERE ((current_file_name IS NOT NULL) AND (btrim(current_file_name) <> ''::text))`
- `CREATE UNIQUE INDEX photo_card_templates_organization_id_channel_number_key ON public.photo_card_templates USING btree (organization_id, channel, number)`
- `CREATE UNIQUE INDEX photo_card_templates_pkey ON public.photo_card_templates USING btree (id)`

Row rules (RLS):
- **photo_card_templates_delete** DELETE: ((organization_id = my_org_id()) AND i_can_manage_photo_templates())
- **photo_card_templates_insert** INSERT: ((organization_id = my_org_id()) AND i_can_manage_photo_templates())
- **photo_card_templates_select** SELECT: ((organization_id = my_org_id()) AND i_am_active())
- **photo_card_templates_update** UPDATE: ((organization_id = my_org_id()) AND i_can_manage_photo_templates())

Triggers:
- `CREATE TRIGGER photo_card_template_track_trg BEFORE INSERT OR DELETE OR UPDATE ON public.photo_card_templates FOR EACH ROW EXECUTE FUNCTION photo_card_template_track()`

### platforms

| Column | Type | Null | Default |
|---|---|---|---|
| id | bigint | no |  |
| organization_id | uuid | yes |  |
| name | text | no |  |
| code | text | no |  |
| created_at | timestamp with time zone | yes | `now()` |

Constraints:
- `platforms_organization_id_fkey` (f): FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE
- `platforms_pkey` (p): PRIMARY KEY (id)

Indexes:
- `CREATE INDEX idx_platforms_org ON public.platforms USING btree (organization_id)`
- `CREATE UNIQUE INDEX platforms_pkey ON public.platforms USING btree (id)`

Row rules (RLS):
- **platforms_delete** DELETE: (organization_id IN ( SELECT tm.organization_id    FROM team_members tm   WHERE ((tm.auth_user_id = auth.uid()) AND tm.active AND (tm.role = ANY (ARRAY['owner'::text, 'manager'::text])))))
- **platforms_insert** INSERT: (organization_id IN ( SELECT tm.organization_id    FROM team_members tm   WHERE ((tm.auth_user_id = auth.uid()) AND tm.active AND (tm.role = ANY (ARRAY['owner'::text, 'manager'::text])))))
- **platforms_select** SELECT: ((organization_id IS NULL) OR (organization_id IN ( SELECT tm.organization_id    FROM team_members tm   WHERE ((tm.auth_user_id = auth.uid()) AND tm.active))))

### field_entries
(N228, `sql/2026-12-31_uncut_voxpop_entries.sql`) One Multimedia Journalist's collection at one place or event on one day; it holds many UNCUT / VOX POP contents.
- `id` uuid pk; `organization_id` uuid (fk organizations, cascade); `entry_date` date (default today, Asia/Dhaka); `place` text (1 to 150 characters); `channel` text; `multimedia_journalist` text; `video_editor` text (default editor of the entry); `note` text; `created_by` text; `created_at` timestamptz.
- RLS: select = active members of the organization; insert / update = Manager, Producer or Multimedia Journalist; delete = Manager.
- `contents.field_entry_id` uuid (fk field_entries, on delete set null); check `contents_field_entry_type_ok`: only UNCUT and VOX POP contents may have an entry.

### podcasts

| Column | Type | Null | Default |
|---|---|---|---|
| id | uuid | no | `gen_random_uuid()` |
| organization_id | uuid | no |  |
| name | text | no |  |
| default_channel | text | yes |  |
| active | boolean | no | `true` |
| created_at | timestamp with time zone | no | `now()` |

Constraints:
- `podcasts_name_check` (c): CHECK (((char_length(btrim(name)) >= 1) AND (char_length(btrim(name)) <= 24)))
- `podcasts_organization_id_fkey` (f): FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE
- `podcasts_pkey` (p): PRIMARY KEY (id)

Indexes:
- `CREATE UNIQUE INDEX podcasts_org_name_uq ON public.podcasts USING btree (organization_id, lower(name))`
- `CREATE UNIQUE INDEX podcasts_pkey ON public.podcasts USING btree (id)`

Row rules (RLS):
- **podcasts_delete** DELETE: ((organization_id = my_org_id()) AND is_manager())
- **podcasts_insert** INSERT: ((organization_id = my_org_id()) AND (is_manager() OR i_am_producer()))
- **podcasts_select** SELECT: ((organization_id = my_org_id()) AND i_am_active())
- **podcasts_update** UPDATE: ((organization_id = my_org_id()) AND (is_manager() OR i_am_producer()))

### team_members

| Column | Type | Null | Default |
|---|---|---|---|
| id | uuid | no | `gen_random_uuid()` |
| user_id | uuid | no | `gen_random_uuid()` |
| organization_id | uuid | no |  |
| full_name | text | no |  |
| email | text | yes |  |
| role | text | no | `'general'::text` |
| active | boolean | no | `true` |
| can_write_edit_scripts | boolean | no | `false` |
| can_edit_content_details | boolean | no | `false` |
| can_assign_video_editor | boolean | no | `false` |
| can_reschedule_content | boolean | no | `false` |
| can_assign_presenter | boolean | no | `false` |
| can_change_channel | boolean | no | `false` |
| created_at | timestamp with time zone | no | `now()` |
| designation | text | yes |  |
| avatar_url | text | yes |  |
| auth_user_id | uuid | yes |  |
| can_approve_scripts | boolean | no | `false` |
| can_review_videos | boolean | no | `false` |
| role_research_script_writer | boolean | yes | `false` |
| role_video_editor | boolean | yes | `false` |
| role_producer | boolean | yes | `false` |
| role_camera_operator | boolean | yes | `false` |
| role_presenter | boolean | yes | `false` |
| role_light_designer | boolean | yes | `false` |
| role_motion_graphics_designer | boolean | yes | `false` |
| role_colorist | boolean | yes | `false` |
| role_sound_recordist | boolean | yes | `false` |
| role_audio_mixer | boolean | yes | `false` |
| role_live_video_switcher | boolean | yes | `false` |
| role_live_audio_mixer | boolean | yes | `false` |
| role_concept_creator | boolean | no | `false` |
| role_publisher | boolean | no | `false` |
| employee_id | text | yes |  |
| phone | text | yes |  |
| whatsapp | text | yes |  |
| nickname | text | yes |  |
| role_graphic_designer | boolean | no | `false` |
| role_voice_over_artist | boolean | no | `false` |
| role_teleprompter_operator | boolean | no | `false` |
| role_production_manager | boolean | no | `false` |
| role_set_designer | boolean | no | `false` |
| role_makeup_artist | boolean | no | `false` |
| role_data_wrangler | boolean | no | `false` |
| member_type | text | no | `'staff'::text` |
| external_note | text | yes |  |
| role_multimedia_journalist | boolean | no | `false` |
| can_manage_sponsors | boolean | no | `false` |
| can_request_photo_cards | boolean | no | `false` |
| can_approve_photo_cards | boolean | no | `false` |
| can_manage_photo_templates | boolean | no | `false` |

Constraints:
- `team_members_external_rules` (c): CHECK (((member_type <> 'external'::text) OR ((auth_user_id IS NULL) AND (email IS NULL) AND (role = 'general'::text) AND (nickname IS NOT NULL) AND (phone ~ '^\+[1-9][0-9]{7,14}$'::text) AND (NOT (can_write_edit_scripts OR can_approve_scripts OR can_edit_content_details OR can_change_channel OR can_reschedule_content OR can_assign_video_editor OR can_assign_presenter OR can_review_videos OR can_manage_sponsors OR can_request_photo_cards OR can_approve_photo_cards OR can_manage_photo_templates)))))
- `team_members_member_type_check` (c): CHECK ((member_type = ANY (ARRAY['staff'::text, 'external'::text])))
- `team_members_nickname_one_word` (c): CHECK (((nickname IS NULL) OR (nickname ~ '^[A-Za-z]{1,20}$'::text)))
- `team_members_org_user_key` (u): UNIQUE (organization_id, user_id)
- `team_members_organization_id_fkey` (f): FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE
- `team_members_pk` (p): PRIMARY KEY (id)
- `team_members_role_valid` (c): CHECK ((role = ANY (ARRAY['owner'::text, 'manager'::text, 'general'::text])))

Indexes:
- `CREATE UNIQUE INDEX team_members_auth_user_key ON public.team_members USING btree (auth_user_id) WHERE (auth_user_id IS NOT NULL)`
- `CREATE UNIQUE INDEX team_members_name_unique ON public.team_members USING btree (organization_id, lower(btrim(full_name)))`
- `CREATE UNIQUE INDEX team_members_nickname_unique ON public.team_members USING btree (organization_id, lower(nickname)) WHERE (nickname IS NOT NULL)`
- `CREATE UNIQUE INDEX team_members_one_owner_per_org ON public.team_members USING btree (organization_id) WHERE (role = 'owner'::text)`
- `CREATE UNIQUE INDEX team_members_org_email_key ON public.team_members USING btree (organization_id, lower(email)) WHERE (email IS NOT NULL)`
- `CREATE INDEX team_members_org_idx ON public.team_members USING btree (organization_id)`
- `CREATE UNIQUE INDEX team_members_org_user_key ON public.team_members USING btree (organization_id, user_id)`
- `CREATE UNIQUE INDEX team_members_pk ON public.team_members USING btree (id)`

Row rules (RLS):
- **nw_team_delete** DELETE: ((organization_id = my_org_id()) AND is_manager() AND (role <> 'owner'::text) AND ((my_role() = 'owner'::text) OR (role = 'general'::text)))
- **nw_team_insert** INSERT: ((organization_id = my_org_id()) AND is_manager() AND ((role = 'general'::text) OR ((role = 'manager'::text) AND (my_role() = 'owner'::text))))
- **nw_team_select** SELECT: (organization_id = my_org_id())
- **nw_team_update** UPDATE: (organization_id = my_org_id())
- **team_members_insert_external** INSERT: ((organization_id = my_org_id()) AND (member_type = 'external'::text) AND (role = 'general'::text) AND can_manage_externals())

Triggers:
- `CREATE TRIGGER team_members_guard BEFORE UPDATE ON public.team_members FOR EACH ROW EXECUTE FUNCTION guard_team_members()`
- `CREATE TRIGGER team_members_rename AFTER UPDATE OF full_name ON public.team_members FOR EACH ROW EXECUTE FUNCTION cascade_member_rename()`

### team_members_legacy

| Column | Type | Null | Default |
|---|---|---|---|
| id | bigint | no |  |
| name | text | no |  |
| role | text | no |  |
| active | boolean | no | `true` |
| created_at | timestamp with time zone | yes | `now()` |

Constraints:
- `team_members_pkey` (p): PRIMARY KEY (id)
- `team_members_role_check` (c): CHECK ((role = ANY (ARRAY['admin'::text, 'writer'::text, 'camera'::text, 'editor'::text, 'publisher'::text, 'presenter'::text])))

Indexes:
- `CREATE UNIQUE INDEX team_members_pkey ON public.team_members_legacy USING btree (id)`

## Functions (41)

Full source text is in `docs/migration/live/live-schema-public.json` (key `functions[].source`).

| Function | Arguments | Returns | Security definer |
|---|---|---|---|
| answer_booking | p_token text, p_answer text | jsonb | yes |
| assign_content_uid |  | trigger | yes |
| can_manage_externals |  | boolean | yes |
| cascade_member_rename |  | trigger | yes |
| cleanup_my_task_history |  | void | yes |
| content_ads_touch |  | trigger | no |
| contents_crew_notice |  | trigger | yes |
| contents_crew_plan_guard |  | trigger | yes |
| contents_podcast_guard |  | trigger | yes |
| contents_post_production_rules |  | trigger | yes |
| contents_production_rules |  | trigger | yes |
| contents_publish_check_rules |  | trigger | yes |
| create_booking | p_content_id bigint, p_member_id uuid, p_role_field text, p_starts_at timestamp with time zone, p_place text, p_note text | text | yes |
| get_booking_by_token | p_token text | jsonb | yes |
| guard_contents_insert |  | trigger | yes |
| guard_contents_update |  | trigger | yes |
| guard_team_members |  | trigger | yes |
| i_am_active |  | boolean | yes |
| i_am_producer |  | boolean | yes |
| i_can_manage_photo_templates |  | boolean | yes |
| i_can_manage_sponsors |  | boolean | yes |
| is_manager |  | boolean | yes |
| my_member_id |  | uuid | yes |
| my_member_row |  | SETOF team_members | yes |
| my_org_id |  | uuid | yes |
| my_role |  | text | yes |
| notices_assign_uid |  | trigger | yes |
| notify_content_insert |  | trigger | yes |
| notify_content_update |  | trigger | yes |
| perm_of | m team_members, p text | boolean | no |
| personal_task_done_before_insert |  | trigger | yes |
| personal_tasks_before_insert |  | trigger | yes |
| personal_tasks_before_update |  | trigger | yes |
| photo_card_template_track |  | trigger | yes |
| podcast_next_number | p_podcast_id uuid | TABLE(season integer, episode integer) | yes |
| production_report | p_from timestamp with time zone, p_to timestamp with time zone | TABLE(kind text, person text, content_id text, content_uid text, slug_name text, channel text, content_type text, event_at timestamp with time zone) | yes |
| revoke_booking | p_booking_id uuid | void | yes |
| set_script_saved_at |  | trigger | no |
| set_short_days |  | trigger | no |
| touch_contents_updated_at |  | trigger | no |
| work_report | p_from timestamp with time zone, p_to timestamp with time zone | TABLE(kind text, person text, content_id text, content_uid text, slug_name text, channel text, content_type text, event_at timestamp with time zone, event_by text, approved_at timestamp with time zone, approved_by text, shorts_count integer, script_words integer) | yes |

Sequences: channels_id_seq, contents_id_seq, notifications_id_seq, photo_card_template_history_id_seq, photo_card_templates_id_seq, platforms_id_seq, team_members_id_seq

## Storage (from `live/live-schema-storage.json`)

| Bucket | Public | Size limit | Allowed types |
|---|---|---|---|
| avatars | True | 1048576 | image/jpeg, image/png, image/webp |
| documents | True | 52428800 | any |

Policies on `storage.objects`:
- **Anyone can read reference documents** SELECT (public): (bucket_id = 'documents'::text)
- **nw_avatar_delete** DELETE (authenticated): ((bucket_id = 'avatars'::text) AND (name = ((((my_org_id())::text || '/'::text) || (my_member_id())::text) || '.jpg'::text)))
- **nw_avatar_insert** INSERT (authenticated): ((bucket_id = 'avatars'::text) AND (name = ((((my_org_id())::text || '/'::text) || (my_member_id())::text) || '.jpg'::text)))
- **nw_avatar_select** SELECT (authenticated): (bucket_id = 'avatars'::text)
- **nw_avatar_update** UPDATE (authenticated): ((bucket_id = 'avatars'::text) AND (name = ((((my_org_id())::text || '/'::text) || (my_member_id())::text) || '.jpg'::text)))
- **nw_documents_insert_active** INSERT (authenticated): ((bucket_id = 'documents'::text) AND i_am_active())
