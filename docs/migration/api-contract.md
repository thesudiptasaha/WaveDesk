# WaveDesk API contract (what the browser asks the backend today, and the proposed REST/WebSocket equivalent)

Written 22 Dec 2026. Source: every Supabase call in the code (inventory taken from `app/`, `components/`, `services/`).
Today the browser talks to Supabase directly (PostgREST + Realtime + Storage + Auth) and Postgres Row Level Security (RLS) is the security layer. A Django or Rust backend must replace each call below with an endpoint that applies the same checks (see `business-rules.md`).

## 0. Migration risk first

1. **Calls are not all in `services/`.** The project rule is "Supabase calls only in `services/`", but `app/page.js` still holds ~45 direct calls (list in section 3) and `components/ui/Modals.js` (avatar upload, password/email change) and `components/ui/BookingInvite.js` (bookings, RPC, channel) hold more. Before the backend switch, move all of them into `services/` (one file per resource). Then the switch means rewriting only `services/*.js` and one `lib/api.js` HTTP client; no screen changes.
2. **Query shape leaks into the screens.** Screens use PostgREST filters (`.or('organization_id.eq.X,organization_id.is.null')`, `.in('id', ids)`, `.gte/.lt`). The new API should offer the same few queries as named endpoints (below).
3. **Rules duplicated in DB triggers.** If the new backend writes to the same Postgres, keep the triggers (zero rewrite risk). If the database is moved/rebuilt, port the triggers listed in `data-model.md` into service code AND keep them as DB constraints where possible.
4. **Rows are wide.** `contents` returns `select('*')` (~100 columns incl. jsonb `audit_log`, `revisions`, `script` HTML). Keep a `fields=` option or the Production/Post/Publish pages' slim column list (`PRODUCTION_ROW_COLUMNS` in `services/contentService.js`).
5. **Auth**: Supabase Auth (email+password, JWT, `auth.uid()`). The new backend needs its own auth (Django: sessions/JWT; Rust: JWT) and a migration of `auth.users` (bcrypt hashes can be exported by Supabase support) — or keep Supabase Auth and only validate its JWT in the new backend (recommended first step).

## 1. Conventions proposed for the new API

* Base path `/api/v1`, JSON, `Authorization: Bearer <jwt>`. The organisation comes from the user's member row, never from the URL.
* Errors: `{ "error": "code", "message": "human text" }` with 400 (rule broken), 401, 403, 404, 409 (compare-and-set lost / script conflict), 422.
* Dates ISO-8601 UTC; "business day" is always computed in Asia/Dhaka.
* Realtime: one WebSocket `/api/v1/ws` that pushes `{table, event, id}` for the tables listed in section 5; the client re-fetches rows (current behaviour).
* Writes return the full updated row (current `.select().single()` behaviour).

## 2. Resource map (table → endpoints → who may)

"M" = Owner/Manager, "tick" = access tick (business-rules §1), "self" = own row only. All endpoints are limited to the caller's organisation.

| Resource (table) | Supabase call today | Proposed endpoint | Who |
|---|---|---|---|
| organizations | select first row; insert on first run; delete on failed setup | `GET /org`, `POST /org` (first-run setup) | any member / signup |
| team_members | select by org; update `auth_user_id` on first login; insert (staff / external); update; delete; update own profile; rename cascade (update contents col by old name) | `GET /members`, `POST /members`, `PATCH /members/{id}`, `DELETE /members/{id}`, `PATCH /me`, `POST /members/{id}/rename-cascade` | read: all; write: M (own profile: self); guard_team_members rules |
| channels | select; insert; update org on claim | `GET /channels`, `POST /channels` | read all; write M |
| platforms | select; insert | `GET /platforms`, `POST /platforms` | read all; write M |
| contents (rundown) | select by publish-time window `.gte/.lt` + carried-over open photo cards | `GET /contents?from=&to=&include_open_cards=1` | all (visibility rules below) |
| contents (lists) | on hold; no publish time; missing channel/slug; photo card queues (open, published, ...) | `GET /contents?status=On Hold` / `?unscheduled=1` / `?incomplete=1` / `?type=PHOTO CARD&status=...` | all |
| contents (by ids / diff) | `.in('id', ids)`, `updated_at >= since` for realtime catch-up | `GET /contents?ids=1,2,3`, `GET /contents/changed?since=` | all |
| contents (one) | `script, script_saved_at` for conflict check; full row by id | `GET /contents/{id}` (+ `?fields=script,script_saved_at`) | all |
| contents (create) | insert payload, return row (DB assigns `content_uid`) | `POST /contents` | tick per type (see rules); photo card needs can_request_photo_cards |
| contents (update) | `update(patch).eq(id)` for every field/status change | `PATCH /contents/{id}` body = patch; server validates field perms + status transition + writes audit_log. Better: `POST /contents/{id}/actions/{action_id}` for the status buttons (submit, approve_script, …) and `PATCH` only for plain fields | rules §3, §4 |
| contents (delete) | delete row, then delete its notifications | `DELETE /contents/{id}` | M (test/demo only) |
| contents (publisher take-over) | compare-and-set update where `publisher = expected` | `POST /contents/{id}/take-over-publisher {expected}` → 409 when lost | role_publisher |
| contents (production page) | slim select by status list + date window | `GET /production/day?date=` | crew, M |
| contents (post page) | statuses Assign Editor/Editing/Video Review | `GET /post-production` | crew, M |
| contents (publish page) | Scheduled/Ready/Published windows | `GET /publish/day?date=` | Publisher, M |
| notifications | select own (limit 30); update read; mark all read; delete by content | `GET /notifications`, `POST /notifications/{id}/read`, `POST /notifications/read-all` | self |
| notices (announcements) | select (limit), insert (2 kinds), delete | `GET /notices`, `POST /notices`, `DELETE /notices/{id}` | read all; write M |
| content_ads | select by org; insert; update; delete | `GET /ads`, `POST /ads`, `PATCH /ads/{id}`, `DELETE /ads/{id}` | write: can_manage_sponsors |
| advertisers | select; insert; update | `GET/POST/PATCH /advertisers` | write: can_manage_sponsors |
| photo_card_templates | select; insert; update; delete | `GET/POST/PATCH/DELETE /photo-templates` | write: can_manage_photo_templates; delete only when unused |
| photo_card_template_history | select by template | `GET /photo-templates/{id}/history` | all |
| podcasts | select; insert; update | `GET/POST/PATCH /podcasts` | write: M, Producer |
| field_entries | select; insert; update; delete | `GET/POST/PATCH/DELETE /field-entries` | write: Manager, Producer, Multimedia Journalist; delete: Manager (N228) |
| field_entries (N229) | update place / note / video_editor; delete | `PATCH/DELETE /field-entries/{id}` | Manager, Producer, Multimedia Journalist; delete: Manager (deleting clears `field_entry_id` on the clips) |
| contents (many at once) | insert (array) | `POST /field-entries/{id}/contents` | creates all clips of an entry (N228) |
| podcast_next_number (RPC) | rpc | `GET /podcasts/{id}/next-number` → `{season, episode}` | members |
| crew_notices | select by content ids; insert (manual) | `GET /crew-notices?content_ids=`, `POST /crew-notices` | M, Producer, Production Manager |
| link_content_to_shoot (RPC, N206) | rpc `{p_entry_id, p_content_id}` | `POST /shoot-entries/{id}/make-content {content_id}` | M, Producer, Production Manager, Camera Operator |
| shoot_entries (N203) | select (active members); insert/update (`can_manage_shoots()`); delete (Owner/Manager) | `GET/POST/PATCH/DELETE /shoot-entries` (`GET ?from=` = open ones plus those from that day) | read: members; write: M, Producer, Production Manager, Camera Operator |
| digital_assets (N214) | select (active staff, not external); insert/update/delete (Owner/Manager) | `GET/POST/PATCH/DELETE /digital-assets` | read: staff; write: M |
| studio_locations (N215) | select (active members); insert/delete (Owner/Manager) | `GET/POST/DELETE /studio-locations` | read: members; write: M |
| update_my_external_profile (RPC, N204, N207) | rpc `{p_nickname,p_phone,p_whatsapp,p_avatar_url,p_screen_name_bn,p_screen_name_en}` | `PATCH /me/external-profile` `{nickname, phone, whatsapp, avatar_url, screen_name_bn, screen_name_en}` (screen names only for a Presenter) | the external person himself |
| external_mark_updates_read (RPC, N204) | rpc | `POST /me/external-updates/read` | the external person himself |
| storage `avatars/<org>/<member>.jpg` (N204) | upload | `PUT /me/avatar` | staff (own) and external (own) |
| contents (production range, N203) | select where `shoot_started_at` in a day range | `GET /production/shot?from=&to=` | members |
| contents.script (single) | select one column | `GET /contents/{id}/script` | members |
| personal_tasks, personal_task_done | CRUD + tick + stop | `/me/tasks` (GET/POST), `/me/tasks/{id}` (PATCH/DELETE), `/me/tasks/{id}/done/{date}` (PUT/DELETE), `/me/tasks/{id}/stop` | self only (RLS owner) |
| personal_tasks (given tasks, N199) | RPC `give_task`, `update_given_task`, `cancel_given_task`, `return_given_task` | `/me/tasks/give` (POST), `/me/tasks/{id}/given` (PATCH/DELETE), `/me/tasks/{id}/return` (POST) | giver reads rows with `given_by` = me; receiver only ticks done (database trigger locks the other fields) |
| cleanup_my_task_history (RPC) | rpc | `POST /me/tasks/cleanup` | self |
| bookings | select by content (members); create/revoke via RPC | `GET /contents/{id}/bookings`, `POST /contents/{id}/bookings`, `DELETE /bookings/{id}` | can_manage_externals |
| get_booking_by_token / answer_booking (RPC, **anonymous**) | public page `/b/<token>` | `GET /public/bookings/{token}`, `POST /public/bookings/{token}/answer {answer}` | no login; rate-limit |
| external_home / external_script / answer_my_booking (RPC, N202) | rpc; external login only | `GET /me/external/home`, `GET /me/external/contents/{id}/script`, `POST /me/external/bookings/{id}/answer {answer}` | signed-in external person (matched by login email); sees only credited contents |
| work_report (RPC) | rpc `{p_from,p_to}` | `GET /reports/work?from=&to=` | M, Producer, Production Manager |
| work_report_production (RPC) | rpc `{p_from,p_to}` | `GET /reports/work/production?from=&to=` | M, Producer, Production Manager |
| work_report_publishing (RPC) | rpc `{p_from,p_to}` | `GET /reports/work/publishing?from=&to=` | M, Producer, Production Manager |
| work_report_production (RPC, N224: only EXPLAINER, PACKAGE, LIVE, RECORDED LIVE, SHOW, PODCAST + shoot entries; adds voice_artist) | rpc `{p_from,p_to}` | `GET /reports/work/production?from=&to=` | M, Producer, Production Manager |
| work_report_daily_shots (RPC, N221; N223 adds presenter, voice_artist) | rpc `{p_from,p_to}` | `GET /reports/work/daily-shots?from=&to=` | M, Producer, Production Manager |
| production_report (RPC) | rpc | `GET /reports/production?from=&to=` | M, Producer, Production Manager, Camera Operator (N203) |
| storage: avatars (public bucket) | upload / public URL of own picture | `PUT /me/avatar` → URL | self |
| storage: documents (public bucket today, insert/update/delete policies for signed-in users) | upload / public URL (services/storageService.js) | `POST /files` (multipart) , `GET /files/{id}/url` | members of the org |
| Auth | sign in/up, sign out, update password/email, session | `/auth/login`, `/auth/logout`, `/auth/password`, `/auth/email` | — |

**Visibility** (`docs/notes/visibility-need-to-know.md`): today every member of the org can read all contents (RLS is by organisation); sensitive fields (money, ads) are shown by screens only to roles with the tick. In a new backend enforce field-level hiding on the server for ad prices and similar — the current model trusts the browser for that.

## 3. The direct calls still inside screens (must move to `services/` first)

`app/page.js`: lines ≈935–955 (first load: organizations, team_members, channels, platforms, advertisers, content_ads, photo_card_templates), 979 (link auth user), 1025–1057 (contents lists), 1090–1097 (reload ads/members), 1129 (script conflict check), 1268/1298/1333 (realtime re-fetch), 1399 (realtime channel), 1532–1550 (first-run org creation + claiming legacy rows), 1751 (generic `updateContent`), 2051/2076/2081 (create/delete content), 2110/2136 (channel, platform insert), 2196/2232 (advertisers), 2327/2405/2426 (templates), 2478/2506/2525 (content ads), 2553/2581/2603/2666/2724 (team members), 3134/3142 (own profile + rename cascade), 4424–4467 (notifications).
`components/ui/Modals.js`: 999–1001 (avatar upload + `auth.updateUser`), 2415 (template history). `components/ui/BookingInvite.js`: 24, 41, 234, 514.
Line numbers are from 22 Dec 2026 and will drift; re-run: `grep -rn "supabase\.\(from\|rpc\|storage\|channel\|auth\)" app components services`.

## 4. Payload shapes

The real column list is in `data-model.md` (exact export of the live database). Row JSON is the table row. Notable non-obvious fields: `contents.audit_log`, `revisions`, `history` (arrays), `card_fields` (object), `target_platforms`, `published_links`, `connected_uids` (arrays), `script` (HTML string). The browser normalises a row with `normalizeRow` in `lib/core.js` (fills defaults, converts nulls) — the API should return nulls and let the client keep doing this, or return the normalised shape and keep `normalizeRow` as a safety net.

## 5. Realtime

Today: channel `newsroom-<orgId>` — postgres_changes `*` on `contents` (filter by org), `team_members`, `notices`, `content_ads`; channel `notifications-<memberId>` (insert on `notifications`); channel `bookings-<contentId>` (`bookings`). Tables in the Supabase realtime publication: `contents, team_members, notifications, notices, bookings, content_ads`.
Client behaviour that the server must keep supporting: events are batched and rows re-fetched with `GET /contents?ids=`; on reconnect the client asks `GET /contents/changed?since=<last seen updated_at>`; deletes arrive as `{event:'DELETE', id}`. Proposed: WebSocket messages `{table, event: 'insert'|'update'|'delete', id, org}` (no row body needed). Django: Channels + Redis (or Postgres LISTEN/NOTIFY → websocket); Rust: axum + tokio broadcast fed by LISTEN/NOTIFY.

## 6. Server jobs (not user calls)

* Nightly database backup (GitHub Action today).
* Daily counters for `content_uid` and `notice_uid` (DB functions/tables today) — in a new backend use a transaction-safe counter per (org, day).
* Crew notice creation, notification creation — currently DB triggers; in a new backend call them from the service layer inside the same transaction as the content write.

## 7. Suggested migration order (lowest risk first)

1. Move every direct Supabase call into `services/` (no behaviour change; verify with build + tests).
2. Introduce `lib/api.js` and switch read-only resources (channels, platforms, podcasts, reports) behind a flag.
3. Switch auth validation: new backend accepts the existing Supabase JWT.
4. Switch contents reads, then writes (actions endpoint with full rule set from `business-rules.md`; run both rule sets side by side for one release and log differences).
5. Switch realtime.
6. Move data to the new database, retire Supabase Auth/Storage.
