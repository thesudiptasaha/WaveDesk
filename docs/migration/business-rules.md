# WaveDesk business rules (the rules a new backend must reproduce)

Written 22 Dec 2026 from the code at main (`lib/core.js`, `lib/*.js`, `utils/*.js`) and the SQL records in `sql/`.
Audience: the developer who will rebuild the backend in Django and/or Rust. The React frontend keeps working if the new API returns the same data and enforces the same rules.

**Where a rule lives today.** Many rules exist TWICE: once in JavaScript (so the screen can hide or disable a button) and once in a Postgres trigger or function (so nobody can bypass the screen). In a new backend the database/API layer is the only place that must enforce them; the JavaScript copy is only for the screen. Each section below says which files hold the rule today.

Contents
1. Organisation, members, authority, access ticks, roles
2. Content types and their pipelines
3. Status transitions (the action table)
4. Who may change which field (FIELD_PERM) and the audit trail
5. Identifiers, slug, script rules
6. Production rules (shoot, files)
7. Post-production rules
8. Publish rules (publisher, cover, "Did it go out?", scheduling)
9. Photo Card pipeline
10. Podcasts and crew notices
11. Notifications
12. External crew bookings (public link)
13. Sponsors / advertisers
14. Setup page rules
15. Reports (Production Report, Work Report)
16. Realtime and conflict rules
17. Fixed numbers and time zone

---

## 1. Organisation, members, authority, access ticks, roles

* Multi-tenant: every business row has `organization_id`. A user sees only his own organisation (RLS). A few legacy rows have `organization_id = null` and the app reads `organization_id = X OR organization_id IS NULL`; a one-time claim step assigns them (`app/page.js` first-run).
* `team_members` holds both staff with a login (`auth_user_id` set) and **external people with no login** (`member_type = 'external'`). The first sign-in links `auth_user_id` to the member row with the same email.
* **Authority** (`team_members.role`): `owner` | `manager` | `general`. `isManager(m)` = active AND (owner OR manager). Owner and Manager pass almost every check.
* An inactive member (`active = false`) passes no check at all.
* **Access ticks** (12 booleans, what a person may DO) — `ACCESS_LIST` in `lib/core.js`:
  `can_write_edit_scripts`, `can_approve_scripts`, `can_edit_content_details`, `can_change_channel`, `can_reschedule_content`, `can_manage_sponsors`, `can_assign_video_editor`, `can_assign_presenter`, `can_review_videos`, `can_request_photo_cards`, `can_approve_photo_cards`, `can_manage_photo_templates`.
  `can(m, key)` = active AND (manager OR m[key] === true).
* **Role ticks** (22 booleans `role_*`, which credit list a person appears in — NOT a permission by itself) — `ROLE_LIST`. Each role maps to one `contents` column that holds the person's **full name**:

| role tick | contents column | drawer group |
|---|---|---|
| role_concept_creator | concept_creator | idea |
| role_research_script_writer | writer | idea |
| role_multimedia_journalist | multimedia_journalist | idea |
| role_production_manager | production_manager | crew |
| role_producer | producer | crew |
| role_presenter | presenter_name | crew |
| role_set_designer | set_designer | crew |
| role_camera_operator | camera_operator | crew |
| role_teleprompter_operator | teleprompter_operator | crew |
| role_light_designer | light_designer | crew |
| role_sound_recordist | sound_recordist | crew |
| role_data_wrangler | data_wrangler | crew |
| role_makeup_artist | makeup_artist | crew |
| role_voice_over_artist | voice_over_artist | crew |
| role_video_editor | video_editor | post |
| role_motion_graphics_designer | motion_graphics_designer | post |
| role_graphic_designer | graphic_designer | post |
| role_colorist | colorist | post |
| role_audio_mixer | audio_mixer | post |
| role_publisher | publisher | publish |
| role_live_video_switcher | live_video_switcher | live |
| role_live_audio_mixer | live_audio_mixer | live |

  (That is 22 role ticks; the older docs say 21 because Multimedia Journalist was added later.)
* **Important design weakness for the migration:** credits are stored as **names** (text), not member ids. Renaming a member runs `cascade_member_rename` (DB function) which rewrites the name in every credit column. The planned fix (`docs/notes/people-by-id-plan.md`) is to store member ids; do that in the new backend from day one and expose names only for display.
* Owner and Manager appear in a role list only when they also have that role tick (backfilled once, `sql/2026-11-08_backfill_owner_manager_role_ticks.sql`).
* `guard_team_members` (DB trigger): nobody may tick their own access ticks / authority; only Owner/Manager change them; external people can never hold the photo-card and sponsor ticks (`team_members_external_rules`).
* Groups that may do special things (used below):
  * `canAssignPublisher(m)` = manager OR role_producer OR role_production_manager.
  * `canAssignProductionCrew(m,row)` = canAssignPublisher OR (UNCUT content AND the person is a Multimedia Journalist).
  * `canRunShoot(m,row)` = canAssignProductionCrew OR role_camera_operator OR the content's own camera_operator.
  * `canEditShootTimes(m,row)` = canAssignProductionCrew OR role_camera_operator.
  * `canTickFilesDelivered(m,row)` = canAssignProductionCrew OR role_camera_operator OR role_data_wrangler.
  * `canMarkFilesReceived(m,row)` = manager OR the content's own video_editor.
  * `canFixFilesProblem(m,row)` = canTickFilesDelivered OR the person who ticked Files delivered.
  * `canPublish(m,row)` = manager OR role_publisher OR the content's assigned publisher.

## 2. Content types and their pipelines

Single source: `CONTENT_TYPE_CONFIG` in `lib/core.js`. Allowed values of `contents.content_type` (DB check constraint): `EXPLAINER, LIVE, RECORDED LIVE, SOT, PACKAGE, SHOW, PODCAST, UNCUT, VOX POP, PHOTO CARD`. (STORY = PACKAGE; "Breaking" was removed.) Unknown values are shown as PACKAGE.

| type | first step after Draft | after script approval | shoot | post stage | script | notes |
|---|---|---|---|---|---|---|
| EXPLAINER | Submit Script | Ready for Shoot | yes | yes | yes | full pipeline |
| RECORDED LIVE, SOT, SHOW | same as EXPLAINER | Ready for Shoot | yes | yes | yes | full pipeline |
| LIVE | Submit Script | **Published** | no | no | yes | live credits (live video switcher, live audio mixer); video editor hidden |
| PACKAGE | Submit Script | **Ready for Shoot** (N219; before that: Assign Editor) | yes (shown as Recording, N220) | yes | yes | voice artist records the audio (Start/Finish Recording by Voice Over Artist, Sound Recordist, Producer, Production Manager, Manager), then the editor; optional presenter video shoot not built yet |
| PODCAST | "Ready for Shoot" button from Draft (writers) | — (no script approval) | yes | yes | script box holds the discussion topics | guest podcast, series/season/episode |
| UNCUT | "Footage Ready" button from Draft (multimedia journalist or manager) → Assign Editor | — | no | yes | no script | reporter footage; many credits hidden; slug name and title optional (N228) |
| VOX POP | same as UNCUT (N228) | — | no | yes | no script | vox pop clips from the field; works exactly like UNCUT; speakers list; slug name and title optional |
| PHOTO CARD | own pipeline, see section 9 | — | no | no | no | made by a graphic designer from a channel template |

Per-type hidden credits (`hiddenCredits`) decide which role fields are not shown/required in the drawer (for example UNCUT hides concept creator, writer, presenter, producer, production manager, set designer, teleprompter operator, light designer, data wrangler, makeup artist, voice over artist, audio mixer; LIVE hides video_editor and multimedia_journalist).

## 3. Status transitions (the action table)

All statuses: `Draft, Requested, Designing, In Review, Script Submitted, Ready for Shoot, Shooting, Assign Editor, Editing, Video Review, Ready to Publish, Scheduled, Published, On Hold, Dropped, Re-Shoot`, plus `Ready for Live` and `On Air` (N217, Live and Recorded Live only). (`Requested, Designing, In Review` are used by Photo Cards only.)

The function `getActions(row, member, ctx)` in `lib/core.js` returns the buttons. Each action = `{id, label, to (new status), allowed, why, blocked, needsReason}`. `allowed` = permission, `blocked` = a data precondition (message shown). The backend must accept a status change only if the same rule passes. Video pipeline (non-card):

| from | action id | to | who (allowed) | precondition (blocked if) | reason required |
|---|---|---|---|---|---|
| Draft | submit | Script Submitted | can_write_edit_scripts | script empty | no |
| Draft (PODCAST, SOT, SHOW, RECORDED LIVE) | ready_for_shoot | Ready for Shoot | manager or can_write_edit_scripts | — | no (N217: no script approval for these types; the script can still be written) |
| Draft (LIVE) | ready_for_live | Ready for Live | manager, can_write_edit_scripts, Producer or Production Manager | — | no |
| Ready for Live (LIVE, RECORDED LIVE) | start_live | On Air | canRunLive (manager, Producer, Production Manager, Live Video Switcher) | — | no (sets `live_started_at`) |
| On Air | finish_live | Published | canRunLive | — | no (sets `live_finished_at`, `published_at`, `went_live_at` = live start) |
| On Air | undo_live | Ready for Live | canRunLive | — | no |
| Draft (UNCUT) | footage_ready | Assign Editor | manager or multimedia journalist | no Multimedia Journalist picked on the row | no |
| Script Submitted | approve_script | per type (`afterScript`) | can_approve_scripts | — | no |
| Script Submitted | return_script | Draft | can_approve_scripts | — | **yes** |
| Ready for Shoot | start_shoot | Shooting | canRunShoot | no camera operator assigned and actor is not a camera operator | no |
| Shooting | finish_shoot | Assign Editor | canRunShoot | — | no |
| Assign Editor | start_edit | Editing | can_assign_video_editor (or UNCUT journalist who is the assigned editor) | no video editor chosen | no |
| Editing | submit_video | Video Review | manager or the assigned video editor | — | no |
| Video Review | approve_video | Ready to Publish (RECORDED LIVE: Ready for Live) | can_review_videos | — | no |
| Video Review | revise | Editing | can_review_videos | — | **yes** (reason is stored in `revisions`) |
| Ready to Publish | schedule | Scheduled | canPublish | no publisher assigned and actor is not a role_publisher | no |
| Ready to Publish | publish | Published | canPublish | same | no |
| Scheduled | publish | Published | canPublish | same | no |
| Scheduled | unschedule | Ready to Publish | canPublish | — | no |
| Re-Shoot | back_to_shoot | Ready for Shoot | anyone active | — | no |
| Editing / Video Review (not UNCUT) | reshoot | Re-Shoot | manager | — | **yes** |
| any open status except Published/Dropped/On Hold/On Air | hold | On Hold | manager | — | **yes** |
| any open status except Published/Dropped/On Hold/On Air | drop | Dropped | manager | — | **yes** |
| Published | drop | Dropped ("Published, later removed") | manager | — | **yes** |
| On Hold | resume | `previous_status` (or Draft) | manager | — | no |
| Dropped | restore | Published if it had been published, else Draft | manager | — | no |
| Ready for Shoot (types with script) | copy_script | (no status change; copies the text) | anyone | — | no |

`afterScript(type)`: see the table in section 2. `afterShoot()` is always `Assign Editor`.
Every status change writes an `audit_log` entry (section 4) and may create notifications (section 11). On Hold stores the old status in `previous_status`.

Step progress (the green ticks on the drawer tab bar) = `stepProgress(row)`: editorial reached when status passed script approval; production when shoot finished (or the type skips shoot and status is past shoot); post when the status reached Ready to Publish and the type has a post stage; publish when Published (or `published_at`/`went_live_at` set). On Hold / Dropped keep the ticks of steps really completed (looked up in the status history).

## 4. Who may change which field (FIELD_PERM) and the audit trail

Field → access tick needed (non-managers) — `FIELD_PERM`:
`script`→can_write_edit_scripts; `title, slug_name, thumbnail_text, writer, archive_shelf_id, target_platforms, post_caption, seo_keywords, hashtags, uploader, collaborator, connected_uids`→can_edit_content_details; `channel`→can_change_channel; `scheduled_publish_time`→can_reschedule_content; `presenter_name`→can_assign_presenter; `video_editor`→can_assign_video_editor.
Crew fields (`production_manager … data_wrangler, makeup_artist, voice_over_artist, etc.`) and `publisher` follow the **crew rule**: Owner/Manager/Producer/Production Manager may change them; a person with the matching role tick may only put himself into an EMPTY slot or remove himself.

**Audit trail.** `contents.audit_log` is a jsonb array. Two entry kinds:
* status: `{kind:'status', actor, role, from, to, time, note}` (creation is `from:'' to:'Draft' note:'Created'`)
* change: `{kind:'change', field:<label>, from, to, actor, role, time, note}` for every field in `TRACKED_FIELDS` (script, lock, title, thumbnail text, writer, journalist, presenter, video editor, camera operator, channel, scheduled time, planned shoot start/finish, shoot started/finished/location, files delivered, production notes, shelf id, platforms, caption, SEO, hashtags, template, card source, designer instructions, card folder, linked content, uploader, collaborator, publisher note, connected contents).
`revisions` (jsonb array) holds revision requests `{note, actor, time}`. `history` is a legacy array.

## 5. Identifiers, slug, script rules

* `contents.id` is an integer identity (internal). `content_uid` is the human ID, assigned by the DB (`assign_content_uid` trigger): videos `WAVECON-YYYYMMDD_NNNN`, Photo Cards `WAVECARD-YYYYMMDD_NNNN`; the date is the **creation day in Asia/Dhaka**, NNNN is a per-day counter starting at 0001. Notices have `notice_uid` (`notices_assign_uid`, daily counter table `notice_uid_counters`). Demo mode builds the same format in JS (`makeContentUid`).
* **Slug name** (`slug_name`): upper case, only `A-Z 0-9 space -`, no leading space, no double spaces, max **24** characters (`normalizeSlugInput`, `SLUG_MAX`). For PODCAST the slug starts from the podcast name (max 24 chars; show name max 17 in other places, see constants).
* Script is stored as **HTML** written by the TipTap editor (allowed tags `p br strong b u mark`; italic is switched off). `script_saved_at` is set by a DB trigger on every script change (`set_script_saved_at`); the editor uses it to detect that someone else saved meanwhile (conflict notice).
* Script duration estimate = words ÷ **130** per minute (`SCRIPT_WORDS_PER_MINUTE`); words = whitespace-separated tokens of the plain text. There is **no** stored final video length.
* `is_script_locked` boolean: locked after approval; unlocked by Send Back.

## 6. Production rules (shoot, files)

Columns: `camera_operator`, `shoot_planned_at`, `shoot_planned_end_at`, `shoot_started_at`, `shoot_finished_at`, `shoot_location`, `production_notes`, `files_delivered_at/by`, `files_problem_at/by/note`.
* Start Shoot / Finish Shoot buttons stamp `shoot_started_at` / `shoot_finished_at` (DB trigger `contents_production_rules` also stamps names/times and blocks illegal edits). Times can be edited afterwards by `canEditShootTimes`.
* **Planned vs actual** (N188): `shoot_planned_at` / `shoot_planned_end_at` are set BEFORE the shoot, only by Owner/Manager/Producer/Production Manager (`contents_crew_plan_guard`). They never change the status. Actual times come only from the buttons.
* Files delivered: ticked once by `canTickFilesDelivered`; undo only by Manager/Owner with a reason. Allowed only in statuses Shooting, Assign Editor, Editing, Video Review, Ready to Publish, Scheduled, Published, Re-Shoot (`FILES_DELIVERED_STATUSES`). Problem → "Problem fixed" by `canFixFilesProblem`.
* Crew assignment fields are guarded by the crew rule (section 4).

## 7. Post-production rules

* Editing crew columns: video_editor, motion_graphics_designer, graphic_designer, colorist, audio_mixer. Default fill: when the content reaches the post stage the editing crew is pre-filled with the defaults of the previous content of the same channel (not for LIVE) — see `sql/2026-11-07_post_production.sql`.
* Files received: `files_received_at/by`, set by the assigned video editor or a Manager, only AFTER Files delivered was ticked. It does NOT change the status; the editor changes the status himself.
* Revision: `revise` action returns Video Review → Editing and appends the reason to `revisions`.
* The Post-Production page lists statuses `Assign Editor, Editing, Video Review` ordered by `scheduled_publish_time` (no time last).

## 8. Publish rules

* Publisher column `publisher` (name). Crew rule applies.
* **Publisher cover** (`sql/2026-12-12_publisher_cover.sql`): any holder of role_publisher may move Ready to Publish → Scheduled/Published and Scheduled → Published/Ready to Publish ("publish on behalf"); the database stamps `published_by` = the person who pressed when the new status is Published. "Take over": a non-admin role_publisher can take a non-empty publisher slot of another person (not on Published/Dropped), using compare-and-set (`takeOverPublisher` in `services/contentService.js` updates only when `publisher` still equals the expected old name).
* **"Did it go out?"** (N134): for status Scheduled / Ready to Publish, when `now >= scheduled_publish_time + 10 minutes (PUBLISH_CHECK_GRACE_MS)` the assigned publisher must answer; "ask for help" sets `publish_help_at/by/note` and a Manager decides. `PUBLISH_COVER_ACTION_IDS = publish, schedule, unschedule`. The assigned Publisher may reschedule his own content. Photo cards are exempt.
* `published_at` = when the button was pressed; `went_live_at` = real time it went live (default in the Publish dialog = scheduled time if already passed, else now: `wentLiveDefault`). `published_links` jsonb = list of URLs per platform (`getPublishedLinks`, only http/https accepted: `safeHttpUrl`).
* Publish tab fields (N186): `uploader`, `collaborator`, `publisher_note`, `connected_uids` (jsonb array of other contents' `content_uid`), plus `post_caption` (description), `hashtags`, `seo_keywords`, `thumbnail_text`, `target_platforms`.
* Publish page "next 2 hours" window = 2 h (`PUBLISH_NEXT_WINDOW_MS`).

## 9. Photo Card pipeline

Statuses: Draft → Requested → Designing → In Review → Ready to Publish (= approved) → Scheduled → Published (+ On Hold, Dropped). Actions (`getActions` card branch): `submit_card` (needs can_request_photo_cards and all template fields filled: `photoCardMissing`), `take_card` (graphic designer or manager; "I'm taking it"), `withdraw_card` (requester or manager), `made_card` / `give_back_card` (assigned designer or manager), `approve_card` / `correct_card` (manager, or approver tick, or the requester — but **never the designer of that card**; correction needs a reason and increments `correction_count`, text in `correction_note`), then schedule/publish as in section 8. Own DB guards: `guard_contents_insert` (a PHOTO CARD can be created only with the Request tick) and a card branch inside `guard_contents_update`.
Tables: `photo_card_templates` (per channel + number; `fields` jsonb list of field definitions, `sample_url`, tracking columns `source_package, source_file_name, current_file_name, designed_by, archive_location, version_no`, unique `(organization_id, lower(btrim(current_file_name)))`) with history table `photo_card_template_history` filled by trigger `photo_card_template_track`. Card values live in `contents.card_fields` jsonb; other card columns: `template_id, card_source, designer_instructions, card_folder, linked_content_uid, requested_by/at, designer_taken_at, made_at, approved_by/at, review_skipped, is_emergency, correction_count, correction_note`. Card slug is built from the template (`photoCardSlugFrom`). Open cards (Draft..Scheduled) are carried over to the next day in the rundown; published cards use `went_live_at`.

## 10. Podcasts and crew notices

* Table `podcasts` (name ≤ 24 chars, unique per org case-insensitively, `default_channel`, `active`). Everyone active in the org reads; Owner/Manager/Producer write.
* `contents.podcast_id`, `season`, `episode`: only on PODCAST contents of the same org; the same (podcast, season, episode) cannot repeat (Dropped ones ignored: partial unique index `contents_podcast_episode_uq`). `podcast_next_number(podcast_id)` returns last season/episode + 1 (1/1 when none) — trigger `contents_podcast_guard`.
* **Crew notice rules** (`lib/crewNotice.js` + trigger `contents_crew_notice` in `sql/2026-12-22_podcast_crew_notice.sql`): when a PODCAST has `shoot_planned_at` and a crew person is set (or person/time changes) that person gets an in-app notification: Set Designer 48 h ahead, Light Designer 24 h, Makeup Artist 0 h, Graphic Designer 168 h and only for episode 1. If the shoot is closer than the lead time the message says LATE NOTICE and `crew_notices.late = true`. Nothing is blocked. People who are not team members get no message ("tell by phone"). Table `crew_notices(content_id, role_key, person_name, shoot_planned_at, late, source auto|manual, created_by)`.

## 11. Notifications

Table `notifications` (member_id, content_id, message, read, created_at). Created ONLY by DB triggers `notify_content_insert` / `notify_content_update` (and `contents_crew_notice`), never by the browser. Rules: only people **connected to the content** (named in one of its credit columns, plus the requester/approver roles for cards) are notified (`sql/2026-10-29_notify_connected_only.sql`); the message uses the person's nickname; status messages follow the status name; assignment messages say "Research & Script" for the writer role. The browser subscribes to realtime `notifications-<memberId>`, plays a sound (user switch) and marks rows `read`.

## 12. External crew bookings (public link)

External people (no login) are invited with `create_booking(content_id, member_id, role_field, starts_at, place, note)` → returns a secret code; only its **sha256 hash** is stored. The public page `/b/<token>` calls `get_booking_by_token` and `answer_booking(token, 'confirm'|'decline')` as an anonymous user; the link is valid until 23:59 Asia/Dhaka of the booking date; the script is returned only for presenter and voice-over bookings. `revoke_booking(id)`. Create/revoke only for `can_manage_externals` (Owner, Manager, Producer, Production Manager). No direct table writes from the browser (RLS read-only for org members).

### 12b. External login and own home page (N202)

* **Where they are entered:** Setup > Team & permissions > "Add a team member" has a toggle **External staff**. On = the external form (full name, one-word nickname, phone, designation, photo link, note, optional login email, skills; no access ticks). The toggle exists only when adding; a staff member can never be turned into an external person or back (add a new person). External staff are listed under the staff in an "External staff" section with Edit. There is no separate External people tab since N202. Only the Owner and Managers add or edit external staff in the app (the database rules still also allow Producers and Production Managers, who keep inviting them by booking link).

* An external person may have a login email (`team_members.email`, still never `auth_user_id`, never access ticks). Only the Owner or a Manager sets or changes it (`guard_team_members` + insert policy `team_members_insert_external`). The login itself is made in the auth system (Supabase Authentication) like for staff.
* `my_member_row()` returns **staff only** (`member_type = 'staff'`). Therefore `my_org_id()`, `my_member_id()`, `i_am_active()`, `is_manager()` are empty/false for an external login and every row rule stays closed: he cannot read contents, team, notices, channels, notifications.
* The external person is matched by the verified email of his login (`my_external_row()`), never by a stored link.
* `external_home()` returns: the person, the organisation name and the contents of his organisation where his full name (case/space-insensitive) is in any of the 22 crew slots: id, uid, slug, title, channel, status, type, planned shoot start/end, place, publish time, his roles, `show_script`, his latest open booking (status sent/confirmed/declined, can_answer = not expired). `is_past` = status Published or Dropped. Max 300 items.
* `external_script(content_id)`: the script only if he is the presenter or the voice-over artist on that content (same rule as the public booking page).
* `answer_my_booking(booking_id, 'confirmed'|'declined')`: only his own booking, not revoked/superseded/expired; sets status, notifies the inviter (same text as `answer_booking`).
* Inactive external -> "access switched off". Unknown email -> the normal "not on the team" message.

## 13. Sponsors / advertisers

`advertisers` (org-level list) and `content_ads` (placements on a content: ad type, status, etc.). Ad types: spoken, intro_clip, outro_clip, logo_dog, l_shape, caption, other. Ad statuses start at agreed → added … (`AD_STATUSES`). Writes need `i_can_manage_sponsors()` (Owner/Manager or the can_manage_sponsors tick) — helper `i_am_producer`, trigger `content_ads_touch`. Sponsor and Sponsor type shown on the Publish tab are read from `content_ads`. `content_ads` is in the realtime publication.

## 14. Setup page rules (N192)

Tabs and who sees them (`lib/setup.js setupTabsFor`): Channels, Templates, Shows, Platforms, Sponsors, Team & permissions. Owner/Manager see all (Shows only when feature `podcast_series` is on). Others: Shows if they can manage podcasts, Templates if `can_manage_photo_templates`. The Setup button is hidden when no tab is allowed. Channels: unique name per org (case-insensitive). Platforms: `platforms(name, code)`. Channel logos: see `docs/notes/channel-logos-notes.md`.

## 15. Reports

* **Work Report** (`work_report(p_from, p_to)`, Manager/Owner only, runs as function owner after `is_manager()` check): per writer — scripts by submit time with approval time and approver and `script_words`; per video editor — work by the editing steps (sent to editing, submitted, approved) per content type; the app turns words into duration (÷130) and groups by content type. Version 3 is current.
* **Production Report** (`production_report(p_from, p_to)`): events `shot` (first time a content left Shooting for a later step; fallback `shoot_finished_at`), `audio` (content with a Voice Over Artist reached Editing the first time), `script` (first time Script Submitted).
* Rundown Export = Excel file built in the browser (`services/exportService.js`). Database backup = nightly GitHub Action (`.github/workflows/db-backup.yml`) plus a manual backup dialog.

## 16. Realtime and conflict rules

* One realtime channel per organisation `newsroom-<orgId>` listens to Postgres changes on `contents`, `team_members`, `notices`, `content_ads` (and per-content `bookings-<contentId>`; per-member `notifications-<memberId>`). Changed rows are re-fetched in batches (`contents.updated_at`, trigger `touch_contents_updated_at`), with a catch-up query after reconnect. Typing protection: a row the user is editing is not overwritten.
* Script conflict: the editor remembers `script_saved_at` when editing starts; if the server value changed before saving the user is warned.
* Compare-and-set is used for Publisher take-over.

## 17. Fixed numbers and time zone

`SLUG_MAX 24`, `SCRIPT_WORDS_PER_MINUTE 130`, `PUBLISH_NEXT_WINDOW_MS 2 h`, `PUBLISH_CHECK_GRACE_MS 10 min`, `PRODUCTION_LOOKBACK_DAYS 14`, crew notice leads 48/24/0/168 h. **All business days and IDs use Asia/Dhaka (UTC+6, "BST" in the app)**; the browser shows times in Dhaka time regardless of the computer's zone. Friday is the weekly closed day for production and editing (contents are still published on Friday) in the planning notes `docs/notes/tasks-system-notes.md`; not enforced in code yet.

## Tasks given to another member (N199)
- Any active internal member can give a one-time task to ONE other active internal member (not himself, not external). Title, note, date, time and an optional content ID are as in personal tasks. Max 200 tasks per receiver.
- Visible only to the giver and the receiver (not to Managers/Owner unless they are one of the two).
- Receiver: can only mark it done or open (database trigger locks all other fields), cannot delete it; can RETURN it with a required reason (max 500). A returned task leaves his list and shows to the giver as "Returned" with the reason.
- Giver: can edit, reassign (also after a return) or cancel until it is done; a done task cannot be changed or cancelled and stays in both lists (cleaned after 30 days like other done tasks).
- Notifications (existing notifications table): receiver on new/updated/cancelled; giver on done and on return; the previous receiver when the task is reassigned.

## Notification rules (N200, replaces "everyone credited hears every status move")
Database trigger `notify_content_update` (the person who made the change is never notified):
1. Your turn, by the NEW status: Script Submitted -> script approvers and Owner/Managers; Ready for Shoot -> camera operator, producer, production manager, presenter; Assign Editor -> holders of "Assign Video Editor"; Editing -> the video editor; Video Review -> video reviewers and Owner/Managers; Ready to Publish -> the assigned publisher (all Publisher-role holders if none is assigned) and Owner/Managers; Photo Card Requested -> graphic designers; Photo Card In Review -> card approvers and the requester.
2. Work returned: Script Submitted -> Draft tells the writer; Video Review -> Editing tells the video editor (with the revision note); Photo Card In Review -> Designing tells the designer (with the correction note).
3. Problems: moves to On Hold, Dropped, Re-Shoot, and coming back from On Hold or Dropped tell every person credited on the content (with the reason when there is one).
4. Publish time changed (not Draft, Published, Dropped, not Photo Cards) tells every credited person.
5. "You were assigned as ..." is unchanged. Tasks given to you (N199) and new notices (the Notices badge) are separate.
Nobody is notified for Shooting, Scheduled, Published and the other moves.

## Production page (N203)
* Day = Dhaka calendar day. **To shoot** = contents whose shoot state is waiting (Ready for Shoot), shooting (Shooting) or re-shoot (Re-Shoot) plus shoot entries with status planned/shooting; Dropped and On Hold are left out. Order: group `today` (planned or started today, by time), `older` (earlier days, earliest first), `future` (nearest first), `notime` (last).
* **Production log** = contents with shoot state shot / files pending / file problem whose shoot start (else finish) is inside the chosen day range, plus shoot entries with status shot in the range. Sorted by shot time and numbered 1..n; a count per type (content type, or the entry kind) is shown. **Files follow-up** = files-pending / file-problem contents shot before the range start. One shoot is in one list only.
* Time range presets: Today, Yesterday, Last 7 days (today and the 6 days before), Custom (from, to).
* **Shoot entries** (table `shoot_entries`): no content type (the `kind` column is no longer used); own `content_uid` (WAVECON-..., set by the database on insert, cannot change); status planned -> shooting -> shot, or cancelled; crew by member id (presenter, camera operator, producer, production manager); `converted_content_id` is set when a content was made from it (RPC `link_content_to_shoot(entry, content)`: the new Draft content gets the entry's content_uid, shoot times, place and notes and moves to Assign Editor if shot, Shooting if shooting, Ready for Shoot if planned; only studio types EXPLAINER, RECORDED LIVE, SOT, SHOW, PODCAST; allowed for `can_manage_shoots()`; "Make content" may be used at any entry status except cancelled). Read: every active member of the organisation. Insert/update: `can_manage_shoots()` = active staff who is Owner, Manager, Producer, Production Manager or Camera Operator. Delete: Owner/Manager. "Make content" is offered to Owner, Manager, Producer, Production Manager (database rule: only they may set the planned shoot time).
* `production_report()` may be run by `is_manager()` or `can_manage_shoots()`.
* Default "Only mine": off for Owner, Manager, Producer, Production Manager; on for everybody else.

## External self-service (N204)
* An external person with a login sees, for each content he is credited on, the planned shoot start-end and place (any role). When `shoot_planned_at`, `shoot_planned_end_at` or `shoot_location` of a content changes, every active external person credited on it (matched by full name) gets a notification "Schedule changed: <name> - <time> at <place>"; staff get nothing from this trigger. Unread such messages mark the item "Time changed".
* He also sees shoot entries (status planned/shooting) where he is presenter, camera operator, producer or production manager.
* He may change only: screen name (nickname, 1-60 characters), phone (required, `+` and 8-15 digits), WhatsApp (optional, same format) and photo. Full name never changes by himself (credits are names). The RPC `update_my_external_profile` is the only way; the team_members guard lets only it through (`nw.ext_self`).
* Script print: only for a presenter / voice-over credit, same layout as the public booking page (`ScriptPrintDocument mode="public"`).

## Work report kinds (N205)
* Four kinds: writers, editors (from `work_report()`), production (`work_report_production()`), publishing (`work_report_publishing()`). All three functions allow `can_view_work_reports()`: Owner, Manager, or active staff with role Producer or Production Manager.
* Production rows: contents with `shoot_started_at` in range and status not Dropped, plus `shoot_entries` with status shot (AUDITION, OWN VIDEO, TEST SHOOT, OTHER). Day = Asia/Dhaka day of the start time; numbering restarts every day. Not grouped by person.
* Publishing rows: contents with status Published and `published_at` in range. Platforms are the planned `target_platforms` (no per-platform publish time exists). Length is estimated from script words (`SCRIPT_WORDS_PER_MINUTE`), blank without a script.
* The old `production_report()` function stays in the database unused.

## Presenter Screen Name (N207)
* Columns `team_members.screen_name_bn` and `screen_name_en` (text, up to 80 characters, one line). They hold the name written on the video graphics and are not the nickname.
* Only people with `role_presenter` use them. Staff change their own through the normal profile save (the guard locks only roles and permissions); the Owner / Manager change staff; the Owner / Manager / Producer / Production Manager change external people; an external person changes his own through `update_my_external_profile` (the database refuses screen names for a non-presenter).
* The content drawer (Post-Production tab) shows a chip per name in `presenter_name` (names separated by comma, semicolon, & or new line are split). The popup matches each name to a team member by full name and offers Copy for: Bangla screen name, English screen name, full name, nickname.
