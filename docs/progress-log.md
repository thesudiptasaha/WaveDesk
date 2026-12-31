# WaveDesk — অগ্রগতির লগ (৭–১১ অক্টোবর ২০২৬)

Master documents live in docs/ in this repo. The Claude Project holds only a pointer.

মূল ডকুমেন্টসমূহ: `docs/RULES.md` · `docs/blueprint-en.md` · `docs/blueprint-bn.md` · `docs/business-and-operations.md` · `docs/architecture-django-transition.md` · `docs/developer-guide-learning.md` · `docs/open-tasks.md` · `docs/progress-log.md` (ঐতিহাসিক পরিকল্পনার খসড়া: antigravity-tasks, schema-snapshot, file-management-plan)
প্রতিটা কমিট আমি GitHub থেকে নিয়ে যাচাই করেছি (undefined-name চেক ০ এরর + `npm run build` সফল)।

## 31 Dec 2026 - N229 Field entries: list, change editor, edit, delete
- The Field entry window has two tabs: "New entry" and "Entries". Entries lists the last 100 entries (newest day first) with the place, channel, journalist, editor and the counts (clips, drafts, in editing, published).
- Change editor: sets the Video Editor of the entry and of every clip that is not editing yet and still has the old editor; clips with their own editor, or already editing, are not touched. Edit place and note: the clips that still show the old place as Location get the new place. Delete entry: Owner and Managers only; the clips stay as normal contents (only the link is removed).
- The content drawer of a clip shows "Field entry: place, day, number of clips".
- No SQL (the N228 table rules already allow update and delete). To check live: deleting an entry makes the database clear the link on its clips.

## 31 Dec 2026 - N228 Vox Pop and field entries (Uncut / Vox Pop with many contents)
- New content type VOX POP, same steps as Uncut (Draft -> Footage Ready -> Assign Editor -> Editing -> Video Review -> Ready to Publish -> Published; no script, no shoot, no Re-Shoot). Every rule that said UNCUT now says "Uncut or Vox Pop" (`isUncutLike` in `lib/fieldEntries.js`; database: `contents_production_rules`, `guard_contents_update`, `contents_speakers_guard`). Vox Pop has the speakers list too.
- Field entry: a new button "Field entry" (Owner, Manager, Producer, Multimedia Journalist). One place or event, channel, Multimedia Journalist (the creator, if he is one), optional default Video Editor and many clips (Uncut or Vox Pop, each with an optional title and person). Saved together; "Footage is shot" sends every clip straight to editing. Each clip then has its own review and its own publish time. Rundown shows only the clips.
- Slug name and title are optional for Uncut and Vox Pop (also in the New Content form): slug = first line of the title, else "Uncut" / "Vox Pop" with the person, place or event. The New Content form has a new optional field "Event, location or person" (saved as the content's Location).
- Reports: Uncut and Vox Pop edits are NOT counted in the Daily Summary or the Daily Content Summary Videos Edited table (owner's correction, 31 Dec); they are counted only in the Video Editors work report. Production log, Production report and Published are unchanged.
- SQL: `sql/2026-12-31_uncut_voxpop_entries.sql` (type rule, table `field_entries` + RLS, `contents.field_entry_id`, three function patches). Test `tests/n228-field-entries.mjs`.
- Not built yet: changing the editor of a whole entry in one go, an entry note in the drawer, a list of entries.

## 29 Dec 2026 - N227 Daily Content Summary (one page, for management)
- New report button "Daily Content Summary" on the Reports page, for management. It is for ONE day only (chips Today, Yesterday, or a date; default today; no range). One A4 page: four big number tiles (scripts submitted, productions, videos edited, published on the previous day), then tables: scripts by writer, productions, presenters and voice artists, published on the PREVIOUS day (one row per channel, columns Explainer, Package, Live, Recorded Live, Total), videos edited by editor. The chosen day's own published data is not shown or read.
- The existing Daily Summary is unchanged (still 3 printed pages). No SQL: the previous day is read with the existing `work_report_publishing` RPC. `lib/dailySummary.js` `buildContentSummary`; test `tests/n227-content-summary.mjs`.
- Limit: one page holds about 20 people per table; more rows than that would run onto a second page.

## 29 Dec 2026 - N226 Show and Podcast in the Daily Summary Productions table and the Production report (one commit with N224 to N226, pushed straight to main)
- The Daily Summary "Productions" table now has Show and Podcast rows (Explainer, Package, Live + Recorded Live, Show, Podcast). The Production report (SQL work_report_production) also counts Show and Podcast, so the log, the report and the Daily Summary use the same six types. SOT is still not counted. SQL `sql/2026-12-29_production_and_summary_types.sql`.

## 29 Dec 2026 - N225 Show and Podcast in the Production log and the presenter count (one commit with N224 to N226, pushed straight to main)
- The Production page log now also counts Show and Podcast (so: Explainer, Package, Live, Recorded Live, Show, Podcast; SOT is still not in the log). The Production report still counts the four types of N224.
- Daily Summary: a presenter's work now counts Explainer, Live, Recorded Live, Show and Podcast; a voice artist's work counts Package. The Productions table is unchanged. SQL `sql/2026-12-29_production_and_summary_types.sql`.

## 29 Dec 2026 - N224 Production log and report: Explainer, Package, Live, Recorded Live (one commit with N224 to N226, pushed straight to main)
- The Production page log (what was shot in the chosen days) and the Production report now count only Explainer, Package, Live and Recorded Live. SOT, Show and Podcast are no longer in the log; if their files are pending they still show in the files follow-up. A Live is in the log from the moment it goes on air (start = On Air, end = Finish Live); it has no shoot times.
- Log table: the Type column is gone (the type badge stays in the title block), the Time column shows Start and End (and the day), the Credit column shows Writer, Presenter and Voice artist.
- Production report: same four types (Live by live times, Package = the voice recording) and a new Voice artist column. SQL `sql/2026-12-29_production_and_summary_types.sql`.
- Daily Summary (N223) already did: presenters counted on Explainer, Live and Recorded Live; voice artists counted on Package.

## 28 Dec 2026 - N223 Daily Summary: presenters and voice artists table, fewer columns (branch daily-summary-v3)
- New table of presenters (Explainer, Live, Recorded Live) and voice artists (Package) with counts, under Productions. Scripts, Productions and Videos edited lose some columns (the hidden type names are written in brackets above Total). Five tables, two per printed page, so the paper is 3 pages. SQL `sql/2026-12-28_daily_summary_people.sql`.

## 28 Dec 2026 - N222 Daily Summary changes (branch daily-summary-v2)
- Owner changes after the first test: scripts table = Explainer and Package only; table 2 renamed Productions (Explainer, Package audio, Live + Recorded Live together, one table); Videos Edited leaves out Recorded Live and Uncut; Published = one row per page with Explainer + Package + Live + Recorded Live added together; at most 2 tables per printed page (tables 1-2 on page 1, tables 3-4 on page 2).

## 28 Dec 2026 - N221 Daily Summary report (branch daily-summary)
- A fifth report on the Reports page, "Daily Summary": one A4 paper with four tables for today or any date range (print / save as PDF like the other reports). 1) scripts submitted, by writer and content type; 2) shot and recorded: Explainer, Live, Recorded Live (video) and Package (audio); 3) videos edited, by editor and content type; 4) published, by content type.
- Counted days: script = first Submit Script; shot = Finish Shoot (Live: Finish Live, Package: Finish Recording); edited = Submit Video; published = publish day. The content-type picker is not shown for this report (its types are fixed).
- SQL `sql/2026-12-28_daily_summary.sql` adds the read-only function work_report_daily_shots. Tests: `tests/n221-daily-summary.mjs`.

## 28 Dec 2026 - N220 Package is recorded, not shot (branch package-production)
- The owner clarified: a Package is not shot; a voice artist records the audio. So the N219 Package "shoot" step became a Voice Recording step: statuses are unchanged in the database, but people see Ready for Recording / Recording and the buttons Start Recording / Finish Recording. The Voice Over Artist and the Sound Recordist may press them (plus Producer, Production Manager, Manager). No Camera Operator is needed.
- SQL `sql/2026-12-28_package_recording.sql` patches contents_production_rules (exact-once anchor, idempotent). Production page and report still count it by the start/finish times.
- Not built yet: the optional video shoot of a presenter part inside a Package (owner agreed it should exist after the recording; to be designed as the next step).

## 28 Dec 2026 - N219 Package shoot step and content-type picker in reports (branch package-production)
- Package no longer skips the shoot: an approved Package script goes to Ready for Shoot, then Start Shoot / Finish Shoot like Explainer and Show. It now appears on the Production page and in the Production report. Packages already past the shoot stage carry on unchanged.
- Every work report (Writers, Video Editors, Production, Publishing) has a content-type picker: the types found in the loaded period appear as chips (All types by default); the report and the printed paper use only the picked types, and the paper shows a "Types" line when not all are included.
- SQL `sql/2026-12-28_package_shoot.sql` patches guard_contents_update (one exact-once anchor, idempotent). Tests: `tests/n219-*.mjs`. Decisions: `docs/notes/package-production-decisions-2026-12-28.md`.

## 28 Dec 2026 - MASTER CORRECTION steps 1 to 9 merged to main (N209 to N218, main = 3f2c907)
- The branch master-correction was merged into main as it was (fast-forward). Left for a new branch: Unscheduled section on the Rundown, picking several presenters or voice artists in the dropdown, and the pipelines of the other content types.

## 28 Dec 2026 - N218 MASTER CORRECTION step 9: speakers of Uncut and SOT (branch master-correction)
- Uncut and SOT get a speakers list (name, identity, designation, political designation) on the Production tab, with a copy view for editors on the Post-Production tab.
- SQL: `sql/2026-12-28_speakers.sql` (new column and a guard trigger). Already run live (2026-12-28).
- Details: `docs/notes/speakers-decisions-2026-12-28.md`.

## 28 Dec 2026 - N217 MASTER CORRECTION step 8: Live / Recorded Live pipeline and script rule (branch master-correction)
- Live: Ready for Live, Start Live (On Air), Finish Live (Published). Recorded Live: after video review it goes to Ready for Live, then the same live buttons.
- Script Submitted / Approve Script remain only for Explainer and Package; SOT, SHOW, Recorded Live and Live skip them.
- SQL: `sql/2026-12-28_live_pipeline.sql` (two new columns, guard and notify functions patched). Already run live (2026-12-28).
- Details: `docs/notes/live-pipeline-decisions-2026-12-28.md`.

## 28 Dec 2026 - N216 MASTER CORRECTION step 7: shorts move to Post-Production (branch master-correction)
- Editors add shorts (title, description, text on the video) in the Post-Production tab.
- The Publish tab shows them; the publisher pastes one link per platform and sets time and Published.
- Rundown shows the short's title once a link is set. No SQL.
- Details: `docs/notes/shorts-move-decisions-2026-12-28.md`.

## 28 Dec 2026 - N215 MASTER CORRECTION step 6: studio locations list (branch master-correction)
- Setup > Locations: the Owner and Managers keep the list of shoot places.
- The shoot Location field in the side drawer becomes a picker: the list plus "Other..." (free text). Old free-text places keep working.
- SQL: `sql/2026-12-28_studio_locations.sql` (new table `studio_locations`). Already run live (2026-12-28).
- Details: `docs/notes/studio-locations-decisions-2026-12-28.md`.

## 28 Dec 2026 - N214 MASTER CORRECTION step 5: Notice and Directory pages, Digital Asset Directory (branch master-correction)
- Notices and Directory are pages now, not floating windows.
- Directory > Digital Assets: the Owner and Managers write where graphics assets, archive footage, software repositories and other shared files are kept (folder path or link). Everybody on the staff reads and copies it.
- SQL: `sql/2026-12-28_digital_assets.sql` (new table `digital_assets`). Already run live (2026-12-28).
- Details: `docs/notes/notice-directory-pages-decisions-2026-12-28.md`.

## 28 Dec 2026 - N213 MASTER CORRECTION step 4: script editor (branch master-correction)
- Writing a script: the small header and the toolbar stay fixed on top, only the text scrolls. Words and on-air time change while typing.
- New "Focus mode" button: full screen writing paper with the needed info (channel, title, slug, writer, date, ID, words, time). Esc to leave.
- Post-Production tab: new "View script" button (read only).
- No SQL. Details: `docs/notes/script-editor-decisions-2026-12-28.md`.

## 28 Dec 2026 - N212 MASTER CORRECTION step 3: Credit column and Rundown photos (branch master-correction)
- Production, Writers and Post-Production tables now have ONE "Credit" column. Each person's photo appears once (it used to appear twice).
- Rundown: several names in one slot show up to 3 photos side by side and "+N". For a Package the Rundown shows the Voice Artist instead of the Presenter.
- No SQL. Details: `docs/notes/credit-column-decisions-2026-12-28.md`.

## 28 Dec 2026 - N211 MASTER CORRECTION step 2: reports in English (branch master-correction)
- All four work reports (writers, video editors, production, publishing) are now fully English: title, headings, columns, notes, dates, times, digits and the print footer.
- Dates read "13 December 2026", times "5:35 PM" (Dhaka time). Counts read "3 shoots", "1 content".
- The printed script paper is not a report and stays as it is.
- Files: `lib/workReport.js`, `components/ui/WorkReportPage.js`, `app/layout.js`, `tests/n180-work-report.mjs`.

## 28 Dec 2026 - N210 MASTER CORRECTION step 1: small clean-ups (branch master-correction)
- Publish tab: the "File links" section is gone (the data columns stay in the database). The Script writer card is replaced by the Video Editor card (cards now: Video Editor, Uploader, Publisher).
- Post-Production tab: the "Files from Production" heading is removed; the Received / Problem buttons and stamps stay.
- Profile: the "My Work" button and its window are removed.
- New content: Publish date & time starts empty. Contents without a time stay in the On hold & unscheduled list until someone sets a time.
- Files: `components/ui/Drawer.js`, `components/ui/Modals.js`, `app/page.js`.

## 27 Dec 2026 - N209 MASTER CORRECTION list agreed (branch master-correction)
- The owner gave a long list of corrections. All items were discussed and agreed; they are written in `docs/notes/master-correction-list-2026-12-27.md` with the build order. Nothing is built yet; each step will have its own commit.

## 27 Dec 2026 - N208 Work report layout (branch report-layout)
- All four work reports: the first page has only the summary table. The details start on page 2 (page break in print; a dashed line on screen).
- The summary no longer shows the estimated duration (column and total removed from the writers, video editors and publishing summaries). The duration of each content is still in the details.
- The note about how the estimated length is calculated moved to the top of the details.
- Files: `components/ui/WorkReportPage.js`, `app/layout.js`.

## 27 Dec 2026 - N207 Presenter Screen Name (branch screen-name)
- New: every presenter (Presenter role ticked, staff or external) has a Screen Name in Bangla and in English. It is the name written on the video graphics and is separate from the nickname.
- Who edits: the presenter himself (My profile for staff, his own page for external), the Owner / Manager for staff (Setup > Team & permissions), the Owner / Manager / Producer / Production Manager for external people.
- Content drawer, Post-Production tab: a chip for each presenter. A click opens a popup with Bangla screen name, English screen name, full name and nickname, each with a Copy button. An empty name shows "Screen name not given". A presenter name that is not in the team list shows a short note.
- The Team page cards also show the screen names.
- The external profile label that was called "Screen name" is now "Nickname" (so the two are not mixed up).
- Files: `sql/2026-12-27_presenter_screen_name.sql`, `lib/screenName.js`, `components/ui/PresenterChips.js`, `components/ui/Drawer.js`, `components/ui/Modals.js`, `components/ui/ExternalHome.js`, `services/externalService.js`, `app/page.js`, `utils/constants.js`, `tests/n207-screen-name.mjs`.

## 26 Dec 2026 - N206 Shoot entries get their own content ID (branch shoot-contents)
- A shoot entry added on the Production page gets a content ID (WAVECON-...) at once, from the same daily counter as contents. It has no content type and no pipeline steps; Start shoot and Finish shoot are always there, with or without a script, and the times are saved.
- "Make content" can be used at any time (not only after the shoot). It asks for the type (Explainer, Recorded Live, SOT, Show, Podcast). The new content keeps the entry's ID, shoot times, place and notes and starts at: Assign Editor (already shot), Shooting (shooting now) or Ready for Shoot (planned). The entry then disappears from the list; the content stands in for it.
- The "Kind" field (audition / own video / test shoot) is removed. Old entries keep their data and received IDs in the order they were created.
- Work report, Production kind: entries show their ID and "No type yet"; an entry that was made into a content is counted once.
- Limit: the Draft that "Make content" creates uses up one number of the daily counter before it takes over the entry's ID, so one number is skipped each time.
- Files: `sql/2026-12-26_shoot_entry_id.sql`, `lib/productionBoard.js`, `components/ui/ProductionPage.js`, `components/ui/ShootEntryForm.js`, `components/ui/Modals.js` (`allowedTypes`), `services/shootEntryService.js`, `utils/constants.js`, `tests/n206-shoot-entry-id.mjs`.

## 26 Dec 2026 - N205 Work report in four kinds (branch reports)
- The work report now has four kinds: Writers, Video Editors, Production and Publishing. All use the same paper and range presets (Today, Yesterday, Last 7 days, This month, Last month, Pick dates) and print on Bangla A4.
- Production: every shoot of the range, day by day, numbered 1, 2, 3 inside each day, with a summary table (shoots per day and per type). Audition, test shoot and own video entries count too. No grouping by person.
- Publishing: what went out, day by day, in time order, with platforms (planned target platforms), type, name, slug, ID and an estimated length (from script word count; "-" when there is no script).
- Reports page: tabs Work Report and Export & Backup. The old Production Report tab and its code are removed. The Production, Writers, Post-Production and Publish pages each show the report of their own kind in a closed box ("Show report").
- Who: Owner, Manager, Producer, Production Manager view and print (database function `can_view_work_reports()` and `canAssignPublisher`); Export & Backup stays Manager only. Sidebar shows Reports to the same people.
- Files: `sql/2026-12-26_work_report_v4.sql`, `lib/workReport.js`, `components/ui/WorkReportPage.js`, `components/ui/PageReportBox.js`, `components/ui/ReportsPage.js`, `services/reportService.js`, `tests/n205-work-report-kinds.mjs`.

## 26 Dec 2026 - N204 External people look after themselves (branch external-home)
- An external person with a login no longer needs an invite: his home page shows every content he is credited on with the shoot start-end time and place (all roles, e.g. a Light Designer), a "Time changed" mark and a message list. When the planned shoot time, end or place of a content changes, every active external person credited on it gets a message "Schedule changed: ..." (trigger `notify_shoot_schedule_change`; staff are not touched).
- He also sees shoot entries (audition, test shoot) where he is named, and can print his script (presenter / voice-over) in the same paper layout as the public booking page.
- "My profile": he changes his screen name, phone, WhatsApp and photo himself (RPC `update_my_external_profile`; his full name stays, credits are saved under it). His photo goes to `avatars/<org>/<member id>.jpg`; a storage rule lets an external person write only that path.
- The old invite link (`/b/<token>`) stays for external people who have no login.
- Files: `sql/2026-12-26_external_self_service.sql`, `lib/externalHome.js`, `services/externalService.js`, `components/ui/ExternalHome.js`, `utils/constants.js`, `tests/n204-external-self.mjs`.

## 26 Dec 2026 - N203 Production page redesign (branch production)
- From now on every page has its own git branch; this work lives on branch `production` and is merged after the owner's test.
- The page now has three lists. "To shoot": every content that is waiting, shooting or in re-shoot, plus planned shoot entries; today first (by time), then earlier days (earliest first), then future days (nearest first), then the ones with no time. Each row has the same 5 buttons as the Drawer's Production tab (Production ready?, Start shoot, Play script, Finish shoot, Files delivered). "Today's production": everything shot in the chosen time range (Today, Yesterday, Last 7 days or custom from-to), numbered 1, 2, 3 ..., with a count per type above it and the columns Production Manager, Producer, Writer, Presenter. "Files follow-up": shot before the range, files still pending or with a problem. A shoot is in one list only.
- Shoot entries: shoots that have no content (audition, own video, test shoot, other) are kept in a light list (table `shoot_entries`, crew by member id). Start / Finish / Cancel / Edit; "Make content" opens New Content with the title, presenter, place, planned time and crew filled in, and the entry remembers the content it became. Who may add and run entries: Owner, Manager, Producer, Production Manager, Camera Operator (`can_manage_shoots()`); only Owner/Manager delete; "Make content" only for Owner, Manager, Producer, Production Manager (they may set the planned shoot time).
- The Daily Production Report is shown inside the page (button) and stays in Reports; `production_report()` now also runs for the people who run shoots. Producer, Production Manager and Managers see all shoots by default ("Only mine" is on by default for the others).
- Files: `sql/2026-12-26_shoot_entries.sql`, `lib/productionBoard.js`, `services/shootEntryService.js`, `services/contentService.js` (`fetchProductionRange` replaces `fetchProductionDay`, `fetchContentScript`), `components/ui/ProductionPage.js`, `components/ui/ShootEntryForm.js`, `components/ui/TabSteps.js` (`compact`), `components/ui/Modals.js` and `app/page.js` (New Content pre-fill), `tests/n203-production-board.mjs`.

## 25 Dec 2026 - N202 External login and own home page
- External people (member_type external) may now have a login email. The Owner or a Manager sets it in Setup > External people (edit form, "Login email"); the login itself (email + password) is created in Supabase Authentication as for staff. After signing in, such a person sees only his own page: the contents where his full name is in a crew slot (current and upcoming first, finished in "Finished"), his role, shoot time, place, who invited him, and the script only for presenter / voice-over credits. He can answer "I can come" / "I cannot come" (same effect as the WhatsApp link; the inviter gets a bell message). Nothing else is readable or writable.
- Database: `my_member_row()` now ignores external people, so every existing row rule (my_org_id, i_am_active, is_manager) stays closed for an external login. New functions `my_external_row`, `external_home`, `external_script`, `answer_my_booking`. Only Owner/Manager may set an external email (trigger + insert policy). The public `/b/<token>` link works as before. After the SQL is run, re-run the live schema export (`docs/migration/tools/export-live-schema.sql`) to refresh `data-model.md`.
- Same day (N202 part 2): external staff are entered in Setup > Team & permissions with an "External staff" toggle in the add form (only when adding; no conversion later) and listed in an "External staff" section there. The separate External people tab is removed. Only the Owner and Managers add or edit them in the app.
- Files: `sql/2026-12-25_external_login.sql`, `services/externalService.js`, `lib/externalHome.js`, `components/ui/ExternalHome.js`, `app/page.js` (boot phase `external`), `components/ui/Modals.js` (email field), `tests/n202-external-home.mjs`.

## 23 Dec 2026 - N200 Notification rules
- Database only: `notify_content_update` now tells only the person whose turn it is, the person work came back to, the crew on problems (On Hold, Dropped, Re-Shoot) and the crew when the publish time changes. Rules are in `docs/migration/business-rules.md`. SQL `sql/2026-12-23_notification_rules.sql` tested on a local PostgreSQL stub; the owner must run it in Supabase. No app code change.

## 23 Dec 2026 - N199 Tasks given to another member
- Today's work panel: a new task can be given to one active team member ("Give to"). Both people see it; the receiver ticks it done (giver gets a bell message) or returns it with a reason; the giver edits, reassigns or cancels it until it is done. New section "Given to others". Code: `lib/givenTasks.js`, `services/personalTaskService.js` (4 RPC calls), `components/ui/TodayPanel.js`, `tests/n199-given-tasks.mjs`. SQL: `sql/2026-12-23_given_tasks.sql` (tested on a local PostgreSQL stub; the owner must run it in Supabase before using the feature).

## 22 Dec 2026 - N198 Notices in the sidebar
- The Notices button is now a sidebar item under Rundown with a red unread count (also on the slim rail); the header button shows only when the sidebar is off. Code: `components/ui/Sidebar.js` (badge), `app/page.js` (openNotices). No SQL.

## 22 Dec 2026 - N197b Documentation consolidation
- Every decision note that lived only in the Claude Project is now in `docs/notes/` (Photo Cards, Today's work panel, publisher cover, sidebar and team pages, UI style, Work Report, Podcast, N185-N196), plus `WORKING-METHOD-AND-CONTEXT.md` (rules, flow, environment, current state) and `plan-2026-12-22-next-steps.md` (type tabs, notice in sidebar, task assign, notification rules, Android APK). HANDOVER.md has a new top box and first message for any AI; START-HERE and `docs/notes/README.md` have the index. Private business and security notes stay out of the public repo. No code, no SQL.

## 22 Dec 2026 — N197 Rundown type tabs
- The Videos | Photo Cards | All switch above the rundown is replaced by type tabs: All, Explainer, Live (Live + Recorded Live), Package, Short (UNCUT + SOT, and any content that has a short clip due on the chosen days), Show / Podcast (Show + Podcast), Photo Card. Each tab shows how many contents the chosen days have (channel, status and search filters apply to the numbers). The choice is saved per user in the browser (`wavedesk.typeTab.<id>`; old saved values videos/cards/all are mapped).
- A row that is on the rundown only because of short clips (its main video is on another day) shows the clips' On Video Text instead of the slug.
- Code: `lib/rundownTabs.js`, `tests/n197-rundown-tabs.mjs`, `app/page.js` (state, filters, tab bar), `components/ui/RundownCards.js` (headline). No SQL.

## 22 Dec 2026 — N196 Writers page
- New sidebar page "Writers", visible only to active members with the Research & Script Writer role tick (Owner and Managers too only with the tick). Tabs: My scripts (writer = me) and All writers' scripts. Stages: Returned (sent back by an approver, with reason), Draft, Waiting for approval, Approved (last 14 days). Table: stage + publish time, Slug Name + ID, script (words, estimated length, last save, writer, return reason or approver), action buttons (Submit Script, Ready for Shoot for podcasts, and Approve/Send Back for people who may approve). A New Content button opens the New Content drawer. UNCUT and PHOTO CARD are left out (no script).
- Code: `lib/writers.js`, `components/ui/WritersPage.js`, `fetchWriterRows` in `services/contentService.js`, `WRITERS_LABELS` and status lists in `utils/constants.js`, wiring in `app/page.js` (state, sync, delete, lookups, sidebar), `tests/n196-writers.mjs`. `scriptWordCount` in `lib/post.js` now ignores HTML tags (scripts are stored as HTML).
- No SQL, no new package.

## 22 Dec 2026 — N195 Documentation pack for the Rust/Django conversion
- New folder `docs/migration/`: `README.md` (index), `business-rules.md` (statuses, action table, permissions, roles, field rules, audit, production/post/publish/photo card/podcast/crew notice/booking rules, reports, realtime, fixed numbers), `api-contract.md` (every Supabase call mapped to proposed endpoints, migration risks and order, direct calls still in app/page.js), `feature-catalog.md`, `decisions-log.md`, `tools/export-live-schema.sql` (read-only export of the live structure; the owner runs it and returns two JSON files so `data-model.md` can be generated exactly).
- `docs/schema-reference.md` and `schema-snapshot.md`: 22 Dec update (platforms, podcasts, crew_notices, new contents columns, new functions).
- 16 SQL files without a mark now start with "already run live (confirmed by the owner on 2026-12-22; run date not recorded)"; work_report v1/v2 marked as superseded by v3.
- `docs/open-tasks.md` status note, `docs/notes/START-HERE-docs-on-github.md` refreshed, `docs/architecture-django-transition.md` addendum for Rust.
- No application code or database change.

## 22 Dec 2026 — New Content as a side drawer, Rundown clock (N193, N194, branch richform)

- The New Content form now opens as a side drawer from the right, with the same look and width as the content drawer (ModalShell has a `drawer` option).
- Its script area is the same script paper and editor as the Editorial tab (header, page breaks, page summary). The script is saved as the editor's text with its formatting, exactly as when it is edited in the drawer. When the rich editor feature is off, a plain box is shown as before.
- Pasting from Word, Google Docs or a web page keeps bold, underline and highlights. A pasted text with a background colour becomes a highlight (white and transparent are ignored). This also applies to the drawer editor. Italic is not part of the script editor (it was switched off earlier), so pasted italic becomes normal text.
- Rundown page: under the RUNDOWN heading the page shows today's date and the live time with seconds, in Bangladesh Standard Time (BST, Asia/Dhaka), whatever the time zone of the computer. Only the small clock part redraws each second.
- No SQL.

## 22 Dec 2026 — Slim Post-Production table, Export & Backup in Reports, Setup page (N191, N192, branch postpage2)

- Post-Production table now has four columns: Publish time with Status and Duration (the duration is the estimate from the script), Slug Name with the channel, type and ID like the Rundown, Credits (Writer, Presenter, Voice Artist, Video Editor), and Action. The files, notes, revision reason, title and thumbnail text are in the drawer (click the row).
- Rundown Export and Database Backup are no longer in the sidebar. They are in the Reports page, tab "Export & Backup" (Owner/Manager).
- New Setup page, one button in the sidebar. Tabs: Channels, Templates, Shows (only when the podcast feature is on), Platforms, Sponsors, Team & permissions, External people. Each tab shows the list and the add/edit forms inside the page. The old pop-up forms are drawn as normal panels (ModalInlineContext in Shared.js); a Cancel button clears the form. The Podcasts page is now the Shows tab.
- Who sees which tab: Owner/Manager all; others only what they could open before (Shows: podcast managers, Templates: photo template permission, External people: producers and production managers). The Setup button is hidden when a member has no tab.
- The platform pop-up inside the drawer (add a platform while publishing) still works as before.
- No SQL.

## 22 Dec 2026 — Post-Production page (N190, branch postpage)

- New page "Post-Production" in the sidebar (under Production). It lists every content that waits for an editor (Assign Editor), is being edited (Editing) or waits for review (Video Review), any date and any type, in the order of the publish time (earliest first, no time last). A passed publish time is shown in red.
- Columns: Publish, Slug Name (channel, type, ID), Data Wrangler, Video Editor, Files (files state: Not delivered yet / Delivered, not received / Received / File problem, and the raw footage link), Script & notes (estimated script length and the production notes), Revision (the latest revision request, only while the content is in editing after a revision), Title & Thumbnail text, Status (Assign editor, Editing, Revision, Video review) and Action (Files received, Send to Editing, Submit Video, Approve Video, Request Revision).
- Stat cards, channel chips and Only mine (on by default for people who are not Owner/Manager) as on the Production page. On a phone the rows are shown as cards.
- Who sees the page: Owner, Managers, and active members with a post-production role or the permission to assign or review videos.
- The list is loaded when the page is opened and kept in step after each action.
- No SQL.

## 22 Dec 2026 — Production page as a day table (N189, branch prodpage)

- The Production page is now one table, like the Publish page. At the top a day picker (previous/next day, a date box, a Today button) chooses the day; the page shows the shoots planned (or shot) on that day, in the order of the planned start time.
- Columns: Time (planned start - finish; the actual start/finish and duration under it), Slug Name (channel, type, ID, episode tag, location), then the credits Presenter, Camera, Makeup, Producer, then Status (Waiting, Shooting, Shot, Files pending, File problem, Re-shoot, Not ready) and the action (Start Shoot, Finish Shoot, Files delivered, Mark fixed, Back to shoot queue).
- Bands (collapsible): "No time set" (waiting shoots without a planned time; always on top, every day), "Planned earlier, not shot yet" and "Still open from earlier days" (shooting, files pending, file problems, re-shoots; only when the chosen day is today), and "Shoots on <date>".
- Stat cards, channel chips, Only mine and the podcast "Crew to tell" box stay. On a phone the bands are shown as cards.
- The rows of another day are loaded from the database when the day is chosen (planned start or actual start on that day, not Dropped); the live rows of the page are laid over them. After an action the day is loaded again a moment later.
- The old six-section layout and its grouping function are no longer used on the page.
- No SQL.

## 22 Dec 2026 — Planned shoot time for every content type (N188, branch planned-shoot)

- Shoot box (Drawer > Production): new "Planned" part with Planned start and Planned finish, then the "Actual" part (Started, Finished) as before. The planned times are set before the shoot, do not start it, and are never changed by the Start / Finish buttons; the buttons fill the actual times only. Only an Owner, Manager, Producer or Production Manager can set the planned times.
- The planned times were only for PODCAST before (field shoot_planned_at). Now every content type has them. The podcast crew notice messages work as before (podcast only, triggered by the planned start); the Crew notice card now shows the planned time and points to the Shoot box.
- Production page: a shoot that is waiting shows "Planned shoot: date, time – time", and planned shoots are listed first, earliest first.
- SQL `sql/2026-12-22_planned_shoot.sql`: new column shoot_planned_end_at; the guard function no longer limits the planned time to PODCAST.

## 22 Dec 2026 — Drawer tab rule: steps first, credits last (N187, branch tabs-principle)

- Rule for every Drawer tab (video types): (1) the tab's main action buttons in one row at the top, green when done, blue when it is the viewer's turn and they may press it, grey otherwise (hover shows why), with "x of y done"; (2) the information the person needs for the work; (3) the credits of the people who belong to this tab.
- Production tab: Production ready? (done once the script is approved / the content is Ready for Shoot), Start shoot, Play script (helper, opens the teleprompter, not counted), Finish shoot, Files delivered. Then "Main credits": Writer, Presenter, Voice Over Artist, Producer / Camera Operator, Sound Recordist, Teleprompter Operator, Live Video Switcher, Live Audio Mixer, Data Wrangler / Set Designer, Light Designer, Makeup Artist, Production Manager (a role the content type hides is left out; the live roles show only for live content). Then Shoot, Crew notice (podcast) and Files.
- Post-production tab: Editor assigned, Files received, Send to editing, Submit video, Video approved (and a small "Request Revision" link when it applies); files status first, editing crew last.
- Editorial tab: Script submitted / Script approved (one "Ready for Shoot" step for podcast types, "Footage ready" for Uncut), then the script, then the Idea & Script credits. Publish tab: Ready to publish / Scheduled / Published above the form. QC & Audit and Credits tabs unchanged. Photo-card tabs unchanged.
- The buttons run the same workflow actions as the buttons in the Drawer header (which stay). Files delivered and Files received use the same permission rules as the cards below them.
- No SQL.

## 22 Dec 2026 — Drawer Publish tab form and crew box fit (N186, branch drawer-tabs)

- Publish tab: the top is now one form in upload order: Writer, Uploader, Publisher (tiles); Content type, Slug, Content ID; Channel, Time, Platform, Content connections; Title, Thumbnail text; Description (the post caption); Hashtags, SEO keywords; Collaborator, Sponsor, Sponsor type; Published links in one row (one box per platform); Note for Publisher. Below it, as before: File links and Short Content.
- Slug, channel, time and platform are shown there as facts and are still changed in the Details column on the left (no second place to edit them). Sponsor and Sponsor type are read from the Sponsors section on the left.
- New fields: Uploader (a team member), Collaborator (free text), Note for Publisher (free text), Content connections (a list of other Content IDs; typed, refused if blank, itself or duplicate). SQL `sql/2026-12-22_publish_fields.sql` adds the four columns. The database update guard does not check these four fields (the screen allows them only with Edit Content Details).
- Crew box: a single crew group (Production tab, Post-production tab) is now full width instead of half a column, so it is no longer a tall narrow box next to short cards. Production tab: crew box on top, Crew notice, Shoot and Files delivered below it in two columns.
- Not changed yet: the Editorial, QC & Audit and Credits tabs' inner layout.

## 22 Dec 2026 — Clean-up and Work Report types/duration (N185, branch cleanup-reports)

- Sidebar: one button "Reports" (Manager/Owner) opens the Reports page; its tabs are Production Report and Work Report. Rundown Export and Database Backup stay where they were.
- Removed: Bulk schedule entry, KPI, Employee Report (pop-ups, page tabs and code) and the "How it works" guide (sidebar entry, header-menu entry, first-login pop-up and its file).
- Work Report (writers and editors): the summary table on the first page now has one column per content type that appears in the range (most used first), then Reel (editors), the estimated duration and (writers) working days. The per-person tables also show the type and the duration of each content.
- Duration is an estimate from the script word count (130 words a minute, the same rule as the script badge). It is empty when the content has no script. There is no separate final-video length field.
- SQL `sql/2026-12-22_work_report_v3.sql`: the work_report function now also returns script_words (the old function is dropped and created again; read-only, Manager/Owner only). Until it is run, the report still works but durations are empty.

## 22 Dec 2026 — Reports page and Production Report (N184, branch reports-page)

- One Reports page with tabs: Production Report, KPI, Employee Report, Work Report (the last three used to be pop-ups or a separate page). The sidebar Reports group opens the page on the chosen tab. Managers/Owner see all four tabs; other members see only Employee Report, as before. KPI still uses the date range chosen on the Rundown page (the page says so); Employee Report and Work Report have their own date pickers.
- New Production Report (Manager/Owner): range presets like the Work Report, three big numbers (Shot, Audio recorded, Scripts submitted), then day by day (every day of the range, newest first), by channel, by content type.
- Meaning: Shot = the content left Shooting for a later step the first time (the shoot_finished_at time is used when the status log has no such step). Audio recorded = a Voice Over Artist is set and the content reached Editing the first time (an estimate: there is no separate audio step). Scripts submitted = first Script Submitted.
- SQL `sql/2026-12-22_production_report.sql`: read-only function production_report(from, to), same design as work_report v2 (Manager/Owner only, runs without per-row security, only the needed log steps are opened, 400 days at most). Tested on a local PostgreSQL stub.
- Not built: printing the Production Report, per-person breakdown, a list of the contents behind each number.

## 22 Dec 2026 — Podcast crew notice (N183, branch crew-notice)

- New field "Planned shoot" (date and time) for PODCAST, in Drawer > Production (card "Crew notice"). Only Owner/Managers, Producers and Production Managers can set it (the database enforces this). Only for PODCAST.
- When the planned time is set, or a crew person is set or changed, or the time changes, that person gets an in-app notification at once: Set Designer (lead 2 days), Light Designer (1 day), Makeup Artist (no lead time), Graphic Designer (7 days, only for episode 1 = a new podcast or a new season). If the shoot is closer than the lead time the message says LATE NOTICE and the record is marked late. Nothing is blocked.
- Table crew_notices keeps who was told what. People who are not team members (outside crew) get no message; they show as "Tell by phone", and a Manager/Producer can press "Mark as told" (a manual record).
- Production page: box "Crew to tell" lists open notices of PODCAST contents that are on the page (Ready for Shoot onward); a Draft podcast is not on that page, its card in the Drawer shows the same status.
- SQL `sql/2026-12-22_podcast_crew_notice.sql` (new column, table with row security, guard trigger, notice trigger). Does not touch notify_content_update. Tested on a local PostgreSQL stub.
- Limits: the message goes at the moment of the save; there is no automatic second reminder a day before the shoot (that needs a scheduled job, not chosen). Changing the time again sends new messages to everyone set.

## 21 Dec 2026 — Podcast series list, season and episode (N182, branch podcast-series)

- New page Setup > Podcasts (Owner, Managers, Producers can add, rename, set a default channel, stop a podcast; everyone can read the list in the New content form). Names follow the Slug rule (English, upper case, max 24) because the name becomes the Slug name.
- New content with type PODCAST: the Slug name box becomes a drop-down of active podcasts; choosing one fills the default channel and the Season and Episode (last season/episode + 1 from the database function podcast_next_number; 1 and 1 for a new podcast). Both numbers can be changed. Tag "S2 · E5" shows on the Rundown cards, the Production page and the Drawer title.
- SQL `sql/2026-12-21_podcast_series.sql`: table podcasts with row security (read: active members; write: Manager/Owner/Producer), columns contents.podcast_id/season/episode, unique (podcast, season, episode) ignoring Dropped contents, guard trigger (only PODCAST contents; later change needs Edit Content Details), function podcast_next_number. Tested on a local PostgreSQL stub.
- Limits: renaming a podcast does not change the Slug name of old contents; two people creating the next episode at the same moment get the same number and the second save is refused (change the number and save again).
- Not built yet: guest data, crew reminders (set, Light Designer, Makeup Artist, graphic designer 7 days before a new podcast), editing season/episode in the Drawer.

## 21 Dec 2026 — PODCAST content type, step 1 (N181, branch podcast-type)

- New type PODCAST (video podcast). Owner decisions: no script approval and no "Skip script" button; the script box is the place for discussion topics (label "Discussion topics"). The content goes Draft -> Ready for Shoot with one button "Ready for Shoot" (Managers/Owner and people with the Write & Edit Scripts permission), then Shooting, Assign Editor, Editing, Video Review, Ready to Publish, Published like an Explainer.
- Colour indigo. Added to the Production page types. Work Report editor table now has a "Show/Podcast" column (SHOW and PODCAST together).
- SQL `sql/2026-12-21_podcast_type.sql`: content type rule allows PODCAST; one branch added inside the live guard_contents_update (checked for an exact single anchor, skipped if already patched).
- Later steps (not built): podcast series list with season/episode (slug name becomes a drop-down), guest data (name, phone...), crew reminders (set install and Light Designer 1-2 days before, Makeup Artist, graphic designer 7 days before a new podcast). Also: reports and KPI as pages, Production Report.

## 21 Dec 2026 — Work Report (N180, branch work-report)

- New page "Work Report" in the sidebar Reports group (Manager/Owner only; feature flag `work_report`). Writer report and Video Editor report, quick ranges (Today, Yesterday, Last 7 days, This month, Last month) or own dates (Dhaka days), person chips (none picked = everybody), live paper preview and a Print button (A4, same look as the script print).
- Source of the numbers: the status log (`audit_log`) of every content. Script submitted = first "Script Submitted" step; approval = first step after it that leaves Script Submitted for a real status; editor work = first "Editing -> Video Review" step. Writer / editor name = the content's Writer / Video Editor field (falls back to who pressed the button).
- Reel = number of short clips on the content, credited to the content's editor (short clips have no editor of their own). Other types go in "Other".
- SQL `sql/2026-12-21_work_report.sql`: one read-only function `work_report(p_from, p_to)`, Manager/Owner only (is_manager()), row security still applies. Read-only check before: 661 of 661 script contents have a submit entry; 582 of 601 contents at/after Video Review have an Editing -> Video Review entry (the 19 others never show in the editor report).
- Code: `lib/workReport.js` (pure, tests/n180-work-report.mjs), `services/reportService.js`, `components/ui/WorkReportPage.js`, print CSS `.wr-*` in app/layout.js.

## 20 Dec 2026 — Publish page v1 (N179, branch publish-page)

Layout changed after the owner's feedback: the Publish page is now one table like the Rundown (columns Time, Slug Name, Platforms, Publisher, Action) with a collapsible band per section; phones still get cards.

- New sidebar page **Publish** (Home group, after Production) for Publishers, Managers and Owner (`canSeePublishPage` in `lib/core.js`). Everyone with access sees all work; **Only mine** (assigned to me, or unassigned and I am a Publisher) is on by default for non-Managers.
- Sections (first match wins): Did it go out? (publish check waiting or asked a Manager), Photo Cards ready, Published today, Next 2 hours (due within 2 hours or just late), Ready to Publish not scheduled, Scheduled. Rows show publish time with "in 35 min" / "12 min late", the Publisher (red "No Publisher" when empty), platforms, and for published rows the went-live time, who pressed it and the links.
- Buttons reuse the rundown logic: `runAction` (Mark as Scheduled, Publish, Cancel Schedule, with the on-behalf confirmation), `handleTakeOverPublisher`, and the existing Did it go out? answer dialog. No database change.
- Data: `services/contentService.js` `fetchPublishRows` (all Ready to Publish and Scheduled rows plus rows published today, Asia/Dhaka); `lib/publish.js` (pure logic, tests in `tests/n179-publish.mjs`); the page list follows Realtime, edits and deletes like the Production page. `components/ui/ProductionPage.js` now exports its small layout pieces (PageHeader, StatCard, FilterChip, SectionHeader) for reuse.
  - **Files touched**: `components/ui/PublishPage.js` (new), `lib/publish.js` (new), `tests/n179-publish.mjs` (new), `app/page.js`, `lib/core.js`, `utils/constants.js`, `utils/features.js`, `services/contentService.js`, `components/ui/ProductionPage.js` (exports only), `components/ui/Icons.js` (send icon), docs.
  - **No new packages**.

## 20 Dec 2026 — Sidebar bottom fix (N178, branch theme-tokens)

- The fixed footer bar (`fixed inset-x-0`) was drawn over the bottom of the sidebar, hiding the user card. The footer now uses `left-[var(--sbw)]` on desktop so it starts after the sidebar; the sidebar card clips its content and its top, footer and user-card parts do not shrink.
  - **Files touched**: `app/page.js`, `components/ui/Sidebar.js`, docs.
  - **No new packages**.

## 20 Dec 2026 — Sidebar grouping (N177, branch theme-tokens)

- Fewer buttons on the left: Rundown, Production, then expandable groups **Photo Cards** (Desk, Templates), **People** (Directory, Team & permissions, External people), **Setup** (Add channel, Add publish platform, Advertisers, Bulk schedule entry), **Reports** (KPI, Employee Report, Rundown Export, Database Backup). Bottom: **Appearance** (theme, design style), How it works, user card. Order rule: daily work, then people, then setup, then reports. A group that has only one visible item (for example when a role sees just the Photo Card Desk) is a plain button. Open sidebar and phone drawer expand in place; the icon rail opens a flyout beside the button.
- Logic: `lib/sidebar.js` (`buildSidebarEntries`, group map in `SIDEBAR_GROUP_OF_LABEL`; new menu labels go to Setup until mapped), tests in `tests/n176-sidebar.mjs`.
  - **Files touched**: `components/ui/Sidebar.js`, `lib/sidebar.js`, `tests/n176-sidebar.mjs`, `app/page.js`, `components/ui/Icons.js` (camera), docs.
  - **No new packages**.

## 20 Dec 2026 — Left sidebar v1 (N176, branch theme-tokens)

- New `components/ui/Sidebar.js` (presentation only) and `lib/sidebar.js` (pure logic: groups, open/rail choice, reserved width; tests in `tests/n176-sidebar.mjs`). `app/page.js` builds the groups from the existing menu sections, so every old menu item and its handler is unchanged; the header menu button is replaced by the sidebar on desktop and by a Menu button (slide-in drawer) on smaller screens. Switch off with `sidebar: false` in `utils/features.js`.
- Groups: Home (Rundown, Production), Manage, Reports & data (as before, by role), People (Directory). Bottom: theme, design style, How it works, user card (opens My profile). Production no longer repeats under Manage.
- Not in v1: the Publish page, Post-production page, breadcrumb and search pill, bell/notices stay in the header.
  - **Files touched**: `components/ui/Sidebar.js` (new), `lib/sidebar.js` (new), `tests/n176-sidebar.mjs` (new), `app/page.js`, `components/ui/Icons.js` (home icon), `utils/features.js`, docs.
  - **No new packages**.

## 20 Dec 2026 — Design style switch (N175, branch theme-tokens)

- The original look is kept as **DESIGN STYLE 1** (`utils/themeStyle1.js`) and the new palette is **DESIGN STYLE 2** (default). The header menu switches between them; the choice is saved per browser (`nw-style`). Dark and light modes work in both. See `docs/notes/design-styles.md`.
  - **Files touched**: `utils/themeStyle1.js` (new), `utils/theme.js`, `app/layout.js`, `app/page.js`, `components/ui/Icons.js`, docs.
  - **No new packages**.

## 20 Dec 2026 — Theme colour tokens (N174, branch theme-tokens)

- **Why**: the dark theme used pure black with bright white text (glare), and the light theme was about 500 lines of per-class patches, so any class not on the list stayed in dark colours.
- **What**: `utils/theme.js` holds one warm palette (neutral scale, surfaces `panel`/`panel2`/`deep`, muted accent hues) for both themes. `app/layout.js` feeds it to the Tailwind config as CSS variables, so every existing colour class (`text-zinc-400`, `bg-sky-500/15`, `bg-white/[0.04]`) follows the active theme with no change in components. The light theme is the mirror of the dark one (shade N in light = shade 1000-N in dark). Solid colour buttons keep light text in both themes. The teleprompter re-declares the dark variables locally. `bg-[#121215]`-style hex classes became `bg-panel`, `bg-panel2`, `bg-deep`. UI text uses Noto Sans Bengali (the serif Bengali stays for the script paper).
  - **Files touched**: `utils/theme.js` (new), `app/layout.js`, `app/page.js`, `app/b/[token]/page.js`, `components/ui/{Drawer,Modals,PersonPicker,PhotoCardDesk,ProductionPage,RundownCards,Shared,TodayPanel}.js`, docs.
  - **No new packages**.

## 20 Dec 2026 — Person picker finds anyone (N173)

- **PersonPicker** (`components/ui/PersonPicker.js`): the list still shows only people who hold the role tick, but when the user types a name, active members outside the list (for example Owner and Managers who have no role tick) also appear, marked "Not in this role", and can be selected (Enter picks the first match). A small hint under the search box says so. No database change: the guard triggers check who assigns, not who is assigned.
  - **Files touched**: `components/ui/PersonPicker.js`, docs.
  - **No new packages** (`package.json` untouched).

## 19 Dec 2026 — Production page (N172, N172b)

- **Production page v1**: a full-screen page opened from the header menu "Production" (Owner, Manager, or any active member with a production crew role; `canSeeProductionPage` in `lib/core.js`). It lists video contents that have a shoot step (EXPLAINER, RECORDED LIVE, SOT, SHOW) grouped by status, because the app has no shoot-day column.
  - Four number cards: Waiting for shoot, Shot today, Files delivered pending, Problem marks.
  - Six sections: Waiting for shoot (Start Shoot), Shooting now (Finish Shoot), Shot today, Files delivered pending ("Files delivered"), Problem marks ("Mark fixed"), Re-shoot / corrections ("Back to Shoot Queue").
  - Filters: channel chips with counts and an "Only mine" toggle (on by default for non-managers). N172b: "Only mine" also includes unassigned Ready for Shoot rows for camera operators and Files-pending rows for data wranglers.
  - The page has its own list and fetch (`fetchProductionRows`, lookback `PRODUCTION_LOOKBACK_DAYS` = 14), kept fresh by Realtime and local writes through `upsertProductionRow`; the rundown rows and `applyIncomingRows` are unchanged. The Drawer finds a row in `rows`, then `drawerExtraRow`, then `productionRows`.
  - **Files touched**: `app/page.js`, `lib/core.js`, `services/contentService.js`, `utils/constants.js`, new `components/ui/ProductionPage.js`, `lib/production.js`, `tests/n172-production.mjs`.
  - **No new packages** (`package.json` untouched), no SQL.

## 12 Dec 2026 — Publisher cover (N171)

- **Publisher cover**:
  - Added pure helper `canPublish` (and `canAssignPublisher`, `canTakeOverPublisher`, `isPublishOnBehalf`, `needsPublishOnBehalfConfirm`, `getPublishOnBehalfDialog`, `buildPublishAuditNote`, `appendAuditEntry`) in `lib/core.js`: Managers/Owners, assigned Publishers, and active `role_publisher` holders can press Publish / Mark as Scheduled / Cancel Schedule on videos and Photo Cards alike (videos retain the `"Publisher must be assigned first"` block only when `role_publisher` is not ticked).
  - Routed all publish/schedule/unschedule triggers (Rundown row & card buttons, Drawer footer, Photo Card Desk, and `"Yes, it went out"` in `PublishCheckModal`) through the shared `runAction` wrapper in `app/page.js`, showing the `"Publish on behalf"` / `"Mark as scheduled on behalf"` / `"Un-schedule on behalf"` confirmation dialog for non-manager covering Publishers, recording `"On behalf of <Publisher name>"` in the status audit entry (Managers included), and syncing local state (`published_by`, plus empty-slot `publisher` fill).
  - Added `"Take over"` on the Publisher `StaffTile` (`components/ui/Drawer.js`) for non-admin active `role_publisher` holders on non-Published/non-Dropped content, backed by compare-and-set `takeOverPublisher` and `fetchContentById` in `services/contentService.js` with conflict reload (`"Already changed by someone else. Reloading."`) and `"Took over"` audit entry.
  - Extended `"Did it go out?"` (`canAnswerPublishCheck`) to active covering `role_publisher` holders when a Publisher is assigned (without flashing pill) and hid `"No, new time"` in `PublishCheckModal` (`components/ui/Modals.js`) unless `canRescheduleRow` allows it.
  - Added database migration record `sql/2026-12-12_publisher_cover.sql` (already run live on 2026-12-12; DB stamps `published_by`, fills empty `publisher` for `role_publisher`, allows take-over and cover publish-check).
  - **Files touched**: `app/page.js`, `components/ui/Drawer.js`, `components/ui/Modals.js`, `components/ui/PhotoCardDesk.js`, `lib/core.js`, new service `services/contentService.js`, `sql/2026-12-12_publisher_cover.sql`.
  - **No new packages** (`package.json` untouched).

## 26 Nov 2026 — Drawer layout (N170)

- **Drawer layout**:
  - Tab bar moved above the right part: left group contains Editorial, Production, Post-production, Publish; right group contains QC & Audit and Credits right-aligned (`ml-auto`).
  - Sticky tab bar placed at the top of the right column without background color or blur (`border-b border-white/[0.06] px-6 shrink-0 z-20`), while tab content below scrolls independently.
  - Folder ID chip (folder icon + WAVECON/WAVECARD UID + Copy ID button) moved to the very top of the Details (left) column above Channel.
  - Header is about 40px shorter on wide screens (tabs and folder ID removed from header at >= 1024px).
  - Published links chips on wide screens (>= 1024px) sit right-aligned at the end of the title/slug row; on small screens (< 1024px) they remain directly below the title row.
  - Layout below 1024px remains completely unchanged.
  - Layout-only move: **Files touched**: `components/ui/Drawer.js`.
  - **No database changes**, **no new packages** (`package.json` untouched).

## 26 Nov 2026 — Rundown list density (N169)

- **Rundown list density**:
  - Time column width increased to 140px (`w-[140px] px-2 py-1`), table minimum width to 1070px (`min-w-[1070px]`).
  - Added optional `compact` prop to `StatusBadge` in `components/ui/Badges.js` (`text-[10.5px] px-2 py-0.5 leading-tight whitespace-normal max-w-full`) so pills wrap without overflowing the column.
  - Added optional `dense` prop to `StaffCell` in `components/ui/StaffAssignSelect.js` (avatars `h-8 w-8` down to `h-7 w-7`, smaller text and margins), keeping click targets accessible.
  - Reduced row padding to `py-1` on all list cells, slug text reduced to `text-[15px]` (`text-[14px]` under 1440px); row height drop is an estimate from the classes (about 95px before, about 65 to 73px after); owner's visual test on 1920x1080 and 1366x768 is pending.
  - Extra density below 1440px via `max-[1439px]:` variants on slug text, channel bands, staff avatars, and action button wrapper.
  - **Files touched**: `app/page.js`, `components/ui/Badges.js`, `components/ui/StaffAssignSelect.js`.
  - **No database changes**, **no new packages** (`package.json` untouched).

## 25 Nov 2026 — Rundown layout tidy (N168)

- **Rundown layout tidy**:
  - One common page width 1500px (`max-w-[1500px]`) for header, filter bar, rundown, and the Today's work panel; right panel widened to 340px at >= 1536px.
  - Fixed list-view column widths (Time 110px, Staff 290px, Action 320px) with table-fixed; Slug Name takes the rest with a sensible min width and 2-line wrap (`line-clamp-2 break-words`).
  - Header logo is now the website icon (`app/icon.svg` with `shrink-0`), replacing the old hardcoded letter tile.

## 25 Nov 2026 — Website favicon (N167)

- **Website favicon**:
  - New icon file at `app/icon.svg` (Next.js picks it up automatically as `/icon.svg`).
  - Old placeholder replaced, source file removed from `public/logos/`.

## 25 Nov 2026 — Revert N165, Today's work panel is personal tasks only (N166)

- **Revert of N165**:
  - Today's work phase 2 ("From contents") withdrawn by the owner: the panel filled up with content lines and must remain strictly personal tasks (phase 1, N164).
  - Reverted `app/page.js`, `components/ui/TodayPanel.js`, `lib/core.js`, `utils/constants.js`, and removed `tests/n165-content-work.mjs`. All code back to pre-N165 state.

## 25 Nov 2026 — Home "Today's work" panel, phase 2: automatic content work (N165)

- **Automatic content work ("From contents") (phase 2)**:
  - **New section**: "From contents" inside "Pending now" under personal tasks, displaying up to 30 actionable content items waiting for the signed-in member, with "+N more" text if more. Lines are not tickable; clicking a line (or Enter) opens the content in the drawer via `onOpenContentId`.
  - **Item details**: Content ID chip, title, action label, Dhaka publish time, red "Late" / amber "Soon" urgency chips, grey blockedNote when an action is blocked or has a correction note.
  - **Stage rules**: Non-managers see lines where they are assigned or in approval/pick-up queues (Draft writer/Uncut MMJ, Script Submitted, Ready for Shoot camera/producer/pm or pick-up, Shooting, Assign Editor, Editing, Video Review, Ready to Publish/Scheduled publisher, Re-Shoot, Photo Card Draft/Requested/Designing/In Review/Publish). Managers see only assigned slots, the three approval queues (Script Submitted, Video Review, card In Review), and Late/Soon items.
  - **Done today**: Content status transitions made by the member today extracted from audit_log and shown in "Done today" as read-only items ("Moved to <status>").
  - **Independent data loading**: Added queries for `PANEL_OPEN_STATUSES` and `PANEL_DONE_LOOKBACK_HOURS` (36h) in `fetchRows`; extended `rowBelongsInView` so realtime and 30s catch-up retain open rows. All existing consumers of `rows` confirmed unaffected or range-filtered.
  - Withdrawn by the owner on 25 Nov 2026, reverted in N166.

## 22 Nov 2026 — Home "Today's work" panel, phase 1 (N164)

- **Personal & repeating tasks panel (phase 1)**:
  - **Who sees it**: Active internal members only (not external); private to the owner (Owner and Managers do NOT see other people's tasks).
  - **Fields**: Title, note, date, time, content ID (chip opens content drawer if loaded in rundown), repeat settings.
  - **Repeating tasks**: Daily (optional skip Fridays; missed daily task not shown next day), weekly (Sat-Fri; missed day stays red until the week ends), monthly (day 31 falls on last day of shorter months; missed stays red until the month ends). Ticking a missed occurrence records its own date.
  - **Sections**: Pending now (overdue first, in red), Later (next 7 days, one-time only, "+N more later"), Done today.
  - **Limits & cleanup**: 200 tasks per person limit; completed one-time tasks and stopped repeating tasks kept 30 days; repeat occurrence completion ticks kept 45 days (automatic cleanup RPC `cleanup_my_task_history` on panel load); no realtime (refreshes on open, tab visibility change, every 5 min, and midnight Asia/Dhaka).
  - **Honest limit**: Reminders from outside need notifications or a Telegram bot (phase 3).
  - **Database & layout**: New tables `personal_tasks` and `personal_task_done` with owner-only RLS policies; SQL executed live on 22 Nov 2026 and recorded in `sql/2026-11-22_personal_tasks.sql`. Rendered as a persistent right column next to the Rundown on wide screens (>= 1536px) and as a collapsible bar above the Rundown on smaller screens.

## 22 Nov 2026 — Next.js 16.4.6 security release update (N163)

- **Next.js updated to 16.4.6**:
  - Next.js updated from 16.4.2 to 16.4.6 in `package.json` and `package-lock.json` for the November 2026 security release.
  - Dependency bump only; no application code changes.
  - First production build (`npm run build`) now passes cleanly without the security reminder prompt.

## 22 Nov 2026 — Photo Card content ID WAVECARD-YYYYMMDD_0001 (N162)

- **Dedicated content ID prefix for Photo Cards**:
  - Photo Cards now have their own distinct content ID format: `WAVECARD-YYYYMMDD_0001` (assigned on creation based on Asia/Dhaka day, with its own daily atomic counter shared across all channels under key `card:<org>`).
  - Videos and other content types keep the existing `WAVECON-YYYYMMDD_0001` format.
  - Database trigger `assign_content_uid()` automatically chooses the prefix by `content_type` (`WAVECARD-` for `PHOTO CARD`, `WAVECON-` otherwise).
  - Database trigger `guard_contents_update` protects both `WAVECON-` and `WAVECARD-` prefixes from modification once assigned.
  - SQL executed live on Supabase on 22 Nov 2026 and recorded in `sql/2026-11-22_photocard_content_id.sql`.
- **App changes**:
  - The live app required no changes in real mode because it already treats content IDs as opaque strings.
  - Demo mode (`lib/core.js` `makeContentUid` and `app/page.js` demo seed / create paths) updated to support the optional `type` argument, using the `WAVECARD-` prefix and a separate card counter for demo Photo Cards.
  - The exported card file name for the upcoming in-app editor will use this exact content ID (e.g. `WAVECARD-20261122_0001.jpg`).

## 21 Nov 2026 — Photo Card drawer tidy (N161)

- **Production tab hidden for Photo Cards**:
  - The Production tab is excluded from the drawer tabs list for Photo Cards (it will return as the "Design" tab when the in-app canvas exists).
  - Production notes and History & Workflow are no longer rendered for cards (QC & Audit maintains the full activity and audit trail); the underlying `production_notes` database column and data remain intact.
- **Side Details field "Published at" & upload strip cleanup**:
  - Removed the "Real upload time" strip from the card Publish tab.
  - The left Details panel field is renamed "Published at" for cards ("Set when it is published" before publishing, and real publish time once published); videos keep "Scheduled publish" unchanged.
- **Card folder relocated to Publish tab**:
  - Moved the "Card folder" field to `PhotoCardPublishTab` directly above "Linked content".
  - Configured with `canEditCardFolder` permission: editable by Graphic Designer, Publisher, and Managers/Owner.
  - Displays an "Open ↗" link when the value is a valid http(s) URL.
- **Compact caption, hashtags & combined copy button**:
  - Made social copy compact: caption textarea set to 3 rows (was 5), hashtags textarea set to 2 rows (was 3).
  - Added "Copy caption + hashtags" button in the section header that copies caption, a blank line, and hashtags (or just one if only one is present; disabled if both are empty), with short "Copied!" feedback. The two individual copy buttons remain.
- **Dedicated read-only Credits tab for cards**:
  - Added compact `CardCreditsTab` for cards displaying five read-only rows: Requested by, Designed by, Approved by, Published by, and Template by (resolved from the template's designer via `photoTemplates`).
  - Displays timestamps where known (Requested at, Approved at, and real publish time).
  - Includes a "Credit line" textarea and "Copy credits" button joining non-empty roles with " · " (shows "No one is credited yet." when empty).
  - Excluded video-specific Production Crew notes. Video `CreditsTab` remains completely unchanged.
- **Known limits**:
  - Template by shows the template's current designer from `photo_card_templates`.
  - Copy buttons copy the saved value (click outside an active input field first to commit).

## 21 Nov 2026 — Templates page upgrade: Photo Card template file tracking & history (N160)

- **Template editor 5 new required fields**:
  - Added 5 required file-tracking fields under Name / Sample link: Source package name (`source_package`), Source file name (`source_file_name`), Current file name (`current_file_name`), Designed by (`designed_by`), and Archive location (`archive_location` with an inline "Open ↗" link when http/https). Shown only to users with template management permission.
- **Change note requirement ("What changed?")**:
  - When editing a template, if `source_package`, `source_file_name`, `current_file_name`, or `designed_by` changes from its original trimmed value, a non-empty "What changed? *" note is strictly required to save.
  - For new templates, a "Note (optional)" field is shown.
  - Helper text reads "Saved in the template history." Archive location changes do not require a note and do not bump the version.
- **Version badge and list details**:
  - Each template card in the list displays `v{version_no}`, the current file name in monospace, `Package: {source_package}`, `Designed by {designed_by}`, `Archive: {archive_location}` (clickable link if http/https), and `Updated by {updated_by} · {time}`.
  - Old templates with missing metadata show a subtle "Details missing" tag until the owner fills them. Version number bumps (+1) automatically only when package, source file, or current file name changes.
- **Unique current file name check**:
  - `current_file_name` must be unique across the organization (case-insensitive and trimmed). Checked client-side against loaded templates and enforced by PostgreSQL unique index `photo_card_templates_current_file_name_uq` (mapped to a clear error message).
- **In-modal History view**:
  - "History" button on each template row (visible to permission holders only) opens an in-modal audit log view querying `photo_card_template_history` with "← Back to templates".
  - Shows action tag (`Created`, `Updated`, `Deleted`), `v{version_no}`, actor name, formatted timestamp, change note, and readable diffs of changed values (`from → to`, with friendly labels and `(empty)` for empty values).
- **Permission tick label renamed**:
  - Renamed the visible tick label in `lib/core.js` (`ACCESS_LIST`) from "Manage Photo Card Templates" to "Graphic Template Management". Database column (`can_manage_photo_templates`) and internal keys remain unchanged.
- **Known limits**:
  - PSD files are not stored in the app or database (file names and an archive path/link only).
  - Current file name pattern is shown as a suggestion/hint, not strictly enforced by regex.
  - The 9 existing templates have empty new fields until the owner fills them.

## 19 Nov 2026 — Real-time auto-refresh for all users (N159)

- **Stable realtime channel engine**:
  - Replaced per-state channel re-creation with one stable channel `newsroom-<org.id>` that stays alive across date range changes and UI interactions. Handlers invoke fresh state via refs (`fetchRowsRef`, `reloadTeamRef`, `reloadAdsRef`, `loadNoticesRef`).
  - Connection status handling with exponential backoff (3s, 6s, 12s, 30s), online/offline listeners, and tab visibility change handlers (`document.visibilityState === 'visible'`). If the channel was lost while hidden, it resets backoff and reconnects immediately; if already healthy, it triggers catch-up.
  - Periodic 30-second catch-up query using server-derived `updated_at` timestamps, plus a 10-minute full `fetchRows` backstop.
  - Header connection indicator showing `Live` (green) / `Reconnecting` (amber) / `Offline` (zinc) / `Connecting` (amber) with a "Last sync" tooltip showing formatted server time; internal logs prefixed with `[wavedesk-realtime]`.
- **Targeted row updates and batching**:
  - Realtime `INSERT`/`UPDATE` events queue changed IDs and re-fetch full rows in batches of 250ms (or fallback to full reload if > 200 IDs are queued).
  - State updates merge rows functionally by ID (`setRows(prev => ...)`): replaces when incoming `updated_at` is newer or equal, inserts when `rowBelongsInView` matches, or removes if the row no longer belongs in view.
  - `DELETE` events remove the deleted row from state and automatically close any open drawer or dialog referencing that row with an informative notification ("This item was deleted by another user").
  - `catchUp` checks missing or newer IDs by querying `id, updated_at` since `lastSync - 1000ms`, fetching full rows only when differences exist.
- **Rundown and Photo Card loading fix (N157 gap)**:
  - `fetchRows` and `rowBelongsInView` now explicitly load open Photo Cards (Draft..Scheduled) across any date range and Published cards by real publish time (`went_live_at`, fallback `published_at`), ensuring open cards carry over accurately.
- **Typing protection and conflict handling**:
  - `BlurInput` and `ShootDateTimeInput` use a dirty flag (`dirtyRef`): they do not overwrite user draft input with remote changes while focused, and only commit on blur if the user actively modified the input.
  - Script editing in `Drawer.js` (`ScriptTab`) is protected from remote overwrite. Saving checks for newer server versions; on conflict, it offers "Save mine anyway", "Take theirs (my text stays as a saved draft)", or "Cancel". Script saved timestamp is set strictly from the database trigger, eliminating client clock drift.
  - `PublishTimeModal` merges only the platform link fields that the user explicitly edited.
- **Database changes (already run live)**:
  - Added `updated_at timestamptz not null default now()` to `public.contents`, indexed on `(organization_id, updated_at)` with trigger `zz_contents_touch_updated_at` executing `touch_contents_updated_at()`. Trigger name starts with `zz_` to ensure it fires last alphabetically.
  - Added `content_ads` to `supabase_realtime` publication (now includes `contents`, `team_members`, `notifications`, `notices`, `bookings`, `content_ads`).
  - Recorded in `sql/2026-11-19_contents_updated_at.sql` and `sql/2026-11-19_realtime_content_ads.sql`.
- **Known limits**:
  - Deletes that occurred while a client was offline are picked up by the 10-minute backstop full reload, not by the 30-second `updated_at` catch-up (since deleted rows do not exist in the table).

## 19 Nov 2026 — Photo Card template tracking SQL recorded (N158)

- **SQL executed by the owner on 19 Nov 2026**:
  - Recorded in `sql/2026-11-19_photocard_template_tracking.sql`.
  - Added 9 new optional columns on `photo_card_templates`: `source_package`, `source_file_name`, `current_file_name`, `designed_by`, `archive_location`, `version_no` (int not null default 1), `updated_by`, `updated_at`, `last_change_note`.
  - Created unique partial index `photo_card_templates_current_file_name_uq` on `(organization_id, lower(btrim(current_file_name)))` ensuring current file names are globally unique per organization (case- and whitespace-insensitive).
  - Created history table `photo_card_template_history` with RLS (`photo_card_template_history_select`), allowing read access only to users who can manage templates (`i_can_manage_photo_templates()`).
  - Added trigger function `photo_card_template_track()` and trigger `photo_card_template_track_trg` executing `BEFORE INSERT OR UPDATE OR DELETE` on `photo_card_templates`.
- **Database rules enforced by trigger**:
  - File information changes (`source_package`, `source_file_name`, `current_file_name`, `designed_by`) strictly require a note (`last_change_note`), raising a check violation exception if omitted.
  - Version number bumps (`version_no + 1`) only when file names change (`source_package`, `source_file_name`, or `current_file_name`).
  - History is written automatically for every insert, update, or delete, recording actor, timestamp, note, version, and structured JSON change diffs (`changes`).
  - History is visible only to template managers.
  - The app and database store names and file paths only, not raw PSD files.
  - `current_file_name` must be unique per organization, while `source_file_name` may repeat across different source packages.

## 19 Nov 2026 — Photo Card request form without date/time, open cards pinned at top of channel, real publish time (N157)

- **Photo Card request form without date/time**:
  - The new Photo Card request form (`NewContentModal`) has no date/time input field (`Publish date & time` input removed for cards; non-cards retain it).
  - A card's `scheduled_publish_time` is set to the creation moment (`new Date().toISOString()`) for both "Save as draft" and "Submit to design".
  - The app never changes `scheduled_publish_time` of a card after creation.
  - In `components/ui/Drawer.js`, the "Scheduled publish" field for photo cards is displayed read-only: "Set when it is published" for open cards, or the actual publish timestamp once Published.
- **Real publish time shown from `went_live_at`**:
  - The real publish time of a card is `went_live_at` (fallback `published_at`).
  - In rundown views, a Published card is placed at that real time.
- **Open cards carried over and pinned at the top of their channel**:
  - Open cards (statuses `Draft`, `Requested`, `Designing`, `In Review`, `Ready to Publish`, `Scheduled`) are carried over on every day from the card's request day through today.
  - Pinned at the top of their channel in the "Photo Cards" and "All" views (never in "Videos" view, and not for future-only date ranges).
  - Within each channel, open pinned cards are sorted by creation moment (`scheduled_publish_time || created_at`).
  - Each pinned open card displays creation time, the date flag, and a neutral grey pill badge (`OpenTag`): "Open" if less than 1 day old, or "Open · 2d" style (`cardOpenDays(row, nowMs)`).
- **Pure time helpers in `lib/core.js`**:
  - `isOpenCard(row)`: checks if content type is a card and status is an open status (`Draft`, `Requested`, `Designing`, `In Review`, `Ready to Publish`, `Scheduled`).
  - `cardOpenDays(row, nowMs)`: calculates the number of full 24-hour days since creation (`scheduled_publish_time || created_at`).
  - `cardEffectiveTime(row)`: returns real publish time (`went_live_at || published_at`) for Published cards, or `scheduled_publish_time` otherwise.
  - `openCardInRange(row, rangeStart, rangeEndExclusive, nowMs)`: pure function determining whether an open card should appear pinned in the given date range.
  - `rowTimeIn` uses `cardEffectiveTime(r)`.
  - Removed `'publish time'` requirement from `photoCardMissing`.
- **No database change**: No new tables, columns, or SQL required; all logic implemented in client-side helpers and UI components.

## 18 Nov 2026 — Removal of Breaking, Photo Card Desk "Ready to publish" & publish check off for photo cards (N156)

- **Complete removal of Breaking / emergency concept**:
  - The Breaking idea for Photo Cards has been cancelled and completely removed across app UI and code. Urgency is decided by people outside the app.
  - Review always stays: the Photo Card workflow is strictly `Draft -> Requested -> Designing -> In Review -> Ready to Publish -> (optional Scheduled) -> Published` (+ Manager-only `On Hold` and `Dropped`).
  - Removed Breaking toggle from `NewContentModal` and `Drawer` (Editorial tab). Removed Breaking badges, pulse animations (`breakingPulse`), and red left borders.
  - In `lib/core.js`, removed `skip_review` action (Designing now only transitions to `made_card` and `give_back_card`), removed `isBreakingActive`, and removed `is_emergency` from `normalizeRow`, `photoCardMissing`, and `TRACKED_FIELDS`.
  - Removed `Breaking` and `Review Skipped` columns from Excel export.
- **Publish check turned off for all Photo Cards**:
  - `publishCheckState` in `lib/core.js` now immediately returns `null` for any `typeIsCard(row.content_type)`. Photo cards never trigger the "Did it go out?" publish check (videos keep their publish check unchanged).
  - Channel header count badge restored to `{item.pinnedCount} to answer` for video publish checks.
- **Photo Card Desk "Ready to publish" section**:
  - Added new "Ready to publish" section in `components/ui/PhotoCardDesk.js` right after "Waiting for my review" (or at top if no review work), displaying open cards in `Ready to Publish` or `Scheduled`.
  - Visible only to users with publishing permission: managers/owner and members with `role_publisher` (`isManager(actor) || !!actor?.role_publisher`).
  - Rows show content ID, title, channel, status, and allowed action buttons (`schedule`, `publish`, `unschedule`). Clicking "Publish" opens `PublishTimeModal`.
  - Summary chips at the top include "Ready to publish: N" when visible to the user.

## 17 Nov 2026 — Photo Card Desk (N155 / N155b)

- **Menu item visibility (`canSeePhotoCardDesk`)**:
  - Implemented and exported `canSeePhotoCardDesk(m)` in `lib/core.js`.
  - Returns `true` for active Owner/Managers or members with any of: `can_request_photo_cards`, `can_approve_photo_cards`, `role_graphic_designer`, `role_publisher`.
  - Added to the "Manage" section of the main menu: for Owner/Managers alongside existing manage items; for non-managers matching `canSeePhotoCardDesk` so photo card team members can open the Desk.
- **Photo Card Desk page (`components/ui/PhotoCardDesk.js`)**:
  - Full-screen modal (`PhotoCardDeskModal`) providing a dedicated workspace for the photo card team.
  - Header displays title "Photo Card Desk", active count chips, and "+ New Photo Card" button (accessible to requesters and managers, sets `initialType = 'PHOTO CARD'` and opens `NewContentModal`).
  - Five curated sections displayed in a 2-column desktop grid / stacked mobile layout:
    1. **Waiting for a designer**: all open `Requested` cards across channels. Shown to Graphic Designers and Managers. Sorted oldest waiting first. Action: "I'm taking it" (`take_card`).
    2. **My work**: open cards in `Designing` where `graphic_designer === actor.full_name`. Shown to Graphic Designers (or if user has active work). Shows red correction note when `correction_count > 0`. Actions: "Made, send for review" (`made_card`) and "Give back" (`give_back_card`).
    3. **Waiting for my review**: cards in `In Review` where current user is permitted to approve (`approve_card` action enabled in `getActions`). Assigned designers are prevented from approving their own cards; managers see all review cards. Actions: "Approve" (`approve_card`) and "Request correction" (`correct_card`).
    4. **Ready to publish**: cards in `Ready to Publish` or `Scheduled`. Shown to users with publishing permission (`role_publisher` or Manager). Actions: Schedule, Publish, Cancel Schedule.
    5. **My requests & drafts**: open cards where `requested_by === actor.full_name` or `isCardCreatedBy(row, actor.full_name)` (detects user's drafts via audit log). Action: "Submit to Design" (`submit_card`) for Draft cards. Section visible if user can request or has open requests/drafts.
- **Section: All cards**:
  - Searchable, filterable card directory at the bottom with Channel dropdown, Status dropdown (default "Open cards", with options for All statuses, Draft, Requested, Designing, In Review, Ready to Publish, Scheduled, Published, On Hold, Dropped), and text search.
  - Sorted newest first (`created_at` or `when`).
  - Displays up to 100 cards at a time with "Show more" pagination.
- **Layering & Escape key order**:
  - Desk modal rendered at `z-[45]`. Clicking any card opens `Drawer` (`z-50`) directly on top while keeping the Desk mounted underneath.
  - `NewContentModal` and action modals (`PublishCheckModal`, `PublishTimeModal`, `ReasonModal`) open above Drawer (`z-[60]`), and `ConfirmDialog` at `z-[70]`.
  - Global `Escape` handler in `app/page.js` closes dialogs first, then `selectedId` (Drawer, returning to Desk), then `showNew` (`NewContentModal`), then `showCardDesk` (Desk), then other modals.
- **Audit log creator helper (`isCardCreatedBy`)**:
  - Because `contents` table lacks a `created_by` column and only stamps `requested_by` on submit, `isCardCreatedBy(row, name)` checks `row.audit_log` for an entry with `kind === 'status'`, `to === 'Draft'`, `note === 'Created'`, and `actor === name`. Allows users to find and submit their own saved drafts.
- **`NewContentModal` initialType prop**:
  - Added optional `initialType` prop to `NewContentModal` to pre-select `PHOTO CARD` when triggered from "+ New Photo Card".

## 17 Nov 2026 — Photo Card step 4: rundown switch (N154)

- **Rundown switch (Videos | Photo Cards | All)**:
  - Added a segmented control pill group in the filter bar next to the channel select: "Videos", "Photo Cards", and "All".
  - Default view is `videos` (`!typeIsCard`), keeping existing video behavior identical to before (cards do not show).
  - Selected view is remembered per user in the browser under `localStorage` key `wavedesk.cardView.<actor id>`, loaded once the actor is known, with error handling (`try/catch`) and validation of stored values.
  - The switch filters the rundown (`visible`), Parking Zone (`parked`), and pinned rows (`pinnedRows`). The rundown item counter automatically reflects the filtered count.
  - Bin, Excel export, KPI modals, and My Work are unchanged.

## 17 Nov 2026 — Photo Card step 3: step buttons & transitions (N153 / N153b)

- **Step buttons for Photo Card**: Added full transition actions for `PHOTO CARD` in `lib/core.js` (`getActions`), strictly mirroring database rules:
  - **Requested**: "I'm taking it" (`take_card` → `Designing`, primary; Graphic Designer role or Manager) and "Withdraw" (`withdraw_card` → `Draft`, ghost; Requester or Manager).
  - **Designing**: "Made, send for review" (`made_card` → `In Review`, primary; assigned Graphic Designer or Manager; review always required) and "Give back" (`give_back_card` → `Requested`, ghost; assigned Graphic Designer or Manager).
  - **In Review**: "Approve" (`approve_card` → `Ready to Publish`, primary; Requester, holder of `can_approve_photo_cards`, or Manager; assigned Graphic Designer cannot approve own card unless Manager) and "Request correction" (`correct_card` → `Designing`, ghost; same people as Approve, also blocks assigned designer unless Manager; requires reason).
  - **Ready to Publish**: "Mark as Scheduled" (`schedule` → `Scheduled`, primary) and "Publish" (`publish` → `Published`, ghost; Publisher role or Manager). Does not block if publisher is unassigned (the database auto-stamps actor).
  - **Scheduled**: "Confirm Published" (`publish` → `Published`, primary; Publisher or Manager) and "Cancel Schedule" (`unschedule` → `Ready to Publish`, ghost; allowed for Publishers and Managers in the database).
  - **Hold, Drop, Resume, Restore**: standard management controls remain available for Managers across all stages.
- **Database trigger stamping**: Trigger automatically stamps `requested_by/at`, `graphic_designer`, `designer_taken_at`, `made_at`, `approved_by/at`, `correction_count`, and default `publisher`. The app only needs to send `correction_note = reason` for `correct_card`.
- **Reason dialog for corrections**: `ReasonModal` supports optional `placeholder`. For `correct_card`, displays title "Request correction", label "What needs to be fixed", placeholder "What should the designer fix?", and requires text before confirming.
- **Publish dialog for cards**: `PublishTimeModal` reuses real upload time and, for cards (`typeIsCard`), shows optional link inputs per target platform (`row.target_platforms`, labels from platforms list, e.g. Facebook). On publish confirmation, merges non-empty links into existing published links (`live_video_url` JSON and `published_links` object).
- **Deduplication of `getPublishedLinks`**: Unified `getPublishedLinks` into `lib/core.js` with `safeHttpUrl` protocol validation, removing the duplicate in `components/ui/Drawer.js`.

## 16 Nov 2026 — Photo Card step 2: Photo Card type, form & drawer tabs (N152 / N152b / N152b2)

- **PHOTO CARD content type**: Added `PHOTO CARD` to `CONTENT_TYPE_CONFIG` with pink theme, `skipsShoot: true`, `hasPostStage: false`, `usesVideoEditor: false`, `hasScript: false`, `isCard: true`, and all roles hidden in credits except `graphic_designer` and `publisher`. Exported helper `typeIsCard(type)`. Statuses added to `STATUS_META`: `Requested` (violet), `Designing` (fuchsia), `In Review` (orange).
- **New Content modal for Photo Card**: When choosing Photo Card, replaces the script and people sections with card sections:
  - Template dropdown: active templates for the selected channel (`#number · name`); switching channel or template resets fields.
  - Slug auto-generation: automatically mirrors the first `short` text field until manually edited; fallback to `<template name> #<number>`.
  - Template fields: ordered by template; supports `short` (single line), `long` (textarea), `image` (URL with "Open ↗" link), and `date`. Respects `f.max_length`.
  - Additional fields: Source (required, with "Open ↗" link when starting with http), Caption (`post_caption`), Instructions for designer (`designer_instructions`), Target platforms chips (default `facebook`).
  - Two buttons: "Save as draft" (requires channel, template, slug) and "Submit to design" (validates `photoCardMissing`: channel, template, required fields, source, publish time; creates Draft and advances to Requested; if submit fails, warns and keeps card as Draft).
- **Drawer for Photo Card**:
  - Five tabs: Editorial (initial tab), Production, Publish, QC & Audit, Credits (no Post-production tab). Uncut content type continues to open on Production.
  - Editorial tab (`PhotoCardEditorialTab`): read-only "Requested by <name> on <date>", template line with "Sample ↗" link, template fields, Source, Caption (with character counter and Copy button), and Instructions for designer. Editable before approval by Request Photo Cards tick holders or Managers.
  - Production tab (`PhotoCardProductionTab`): read-only Graphic Designer tile with "Not taken yet", Card folder input, Production notes, and workflow history block (Requested, Taken, Made, Approved, Corrections count and note). Editable by card designer, Graphic Designer tick holders, and Managers.
  - Publish tab (`PhotoCardPublishTab`): Publisher card (`StaffGroupCard`), real upload time, read-only target platform chips, published links per platform (reusing LinkRow and published links storage), Caption, Hashtags (with counter and Copy button), and Linked content (`linked_content_uid` with "Open ↗" link).
  - Left column: hides Title, Thumbnail text, and Archive shelf ID.
- **Search & Excel export**: Both rundown and parked search inspect `card_source` and template field values. Excel export adds columns after Production Notes: Template, Source, Requested By, Requested At, Designer Taken At, Made At, Approved By, Approved At, Corrections, Card Folder, Linked Content.
- **Race condition & clean-up fixes (N152b / N152b2)**: `createContent` updates `rowsRef.current` synchronously before `setRows`, allowing immediate action dispatch after card creation; field type IDs use canonical `'short'` and `'long'`; character limits use `f.max_length`; removed all accidental whitespace differences.

## 16 Nov 2026 — Photo Card DB groundwork & Photo Card Templates page (N151)

- **Photo Card database groundwork**: record `sql/2026-11-16_photocard_database.sql` (already run live on 16 Nov 2026; 3 ticks on `team_members`, `photo_card_templates` table with RLS, 16 new columns on `contents`, rules in 4 functions: `guard_contents_insert`, `guard_team_members`, `guard_contents_update`, `notify_content_update`, and external rule constraint; check query returned 9 rows matching expectations).
- **Three new ticks (N151)**: added `can_request_photo_cards` ("Request Photo Cards"), `can_approve_photo_cards` ("Approve Photo Cards"), and `can_manage_photo_templates` ("Manage Photo Card Templates") under a new "Photo Cards" group in `ACCESS_LIST`. `TeamModal` and `AddMemberModal` display the new group and allow saving ticks. New exported helpers: `canManagePhotoTemplates(m)`, `canRequestPhotoCards(m)`, `canApprovePhotoCards(m)`.
- **Menu item**: added "Photo Card Templates" (clipboard/board icon) to the `Manage` menu section for Owner/Managers (after Advertisers), and for non-managers who hold the Manage Photo Card Templates tick.
- **Photo Card Templates page (`PhotoTemplatesModal`)**: list view with channel filter (All + each channel), templates grouped by channel and sorted by number (inactive ones last with an "Inactive" tag), showing field counts and sample links. Editor supports channel selection, number prefill (highest + 1), name, optional sample picture link with "Open ↗" button, and field list with reordering (↑/↓), removal, and "+ Add field".
- **Fields**: field types from `PHOTO_FIELD_TYPES` (`short`, `long`, `image`, `date`), required toggle, optional max length (1–2000 for text). Each field gets a stable random key (`f` + 6 chars) preserved across renames and moves. Case-insensitive duplicate labels are blocked. Deactivate/Activate toggle and Delete (with confirmation dialog; blocked with friendly message if used by Photo Cards).
- The `PHOTO CARD` content type is not yet in the app (coming in N152).
- The N150 live test (shoot location) was done by the user and passed.

## 16 Nov 2026 — Shoot location field in Production tab (N150)

- **Shoot location field**: new free-text "Location" field (`contents.shoot_location`, column already added on 14 Nov 2026) in the Shoot card of the Production tab for every content type.
- **Permissions**: editable by the same people who can edit shoot times (Camera Operator, Producer, Production Manager, Manager, and the Multimedia Journalist on an Uncut).
- **Suggestions & normalization**: suggestions come from the locations of all contents currently loaded in the app (all channels), so a place is not stored in two spellings. A typed text that matches an earlier one ignoring case is saved with the earlier spelling.
- **Uncut hint**: Uncut shows a small amber "Location not set" hint that blocks nothing.
- **Search & export**: the location is searchable (rundown list and parking search) and is a column in the Excel export.
- **Components**: `BlurInput` got an optional `list` prop to bind to an HTML `<datalist>`.
- The N148 and N149 live tests (Manage Sponsors tick, sponsors section, Uncut flow, Esc closes the drawer) were done by the user and passed.

## 15 Nov 2026 — Uncut content type & Multimedia Journalist role in the app (N149 / N149b / N149b2)

The UNCUT content type is now in the app:
- **Pipeline & helpers**: `CONTENT_TYPE_CONFIG` table defines `hasScript` and `afterDraft` properties; exported `typeHasScript(type)`, `typeAfterDraft(type)`, and `isUncutReporter(m, row)`.
- **Role**: Added Multimedia Journalist (`role_multimedia_journalist`, field `multimedia_journalist`, Editorial group, drawer group `idea`) to `ROLE_LIST`, bringing the active roles count to 22.
- **Drawer & workflow**: An Uncut has no Editorial tab and opens on the Production tab by default (with automatic fallback to Production). The forward pipeline from Draft is "Footage Ready" → Assign Editor, allowed for the Multimedia Journalist or a Manager, and blocked until a Multimedia Journalist is selected; "Submit Script" is omitted.
- **Production & editing powers**: The Multimedia Journalist on an Uncut has production-admin powers: they can edit shoot times, add/remove names in Production Crew fields, edit production notes, and tick "Files delivered" (which is also available directly from Draft). In Assign Editor, the Multimedia Journalist can put themselves as Video Editor into an empty slot and advance the content with "Send to Editing".
- **Suppressed actions & UI**: Re-Shoot and Copy Script buttons are not offered on an Uncut. The script lock icon is hidden across table, rundown, and parked cards for script-less types.
- **Credit visibility & creation filtering**: The six older content types hide the empty Multimedia Journalist tile via `hiddenCredits`. Credit fields are filtered on creation (`NewContentModal`, `BulkScheduleModal`, and `createContent`): the journalist credit is stored only on script-less types, while writer, concept creator, presenter, and script fields are stored only on types with a script. `createContent` returns the saved row, ensuring the Bulk schedule success count is accurate.

## 15 Nov 2026 — Manage Sponsors tick (N148) & Uncut / Photo Card DB groundwork

- **Manage Sponsors tick (N148)**: new Access tick can_manage_sponsors ("Manage Sponsors", Content group). Only the Owner, Managers and people with the tick can add/edit/delete sponsor ads; Producers lose the automatic right; the 5 active Producers were back-filled with the tick in the database so nothing changed for them. The Sponsors section moved from under the script to the LEFT column of the drawer, directly under the content details (visible on every tab; inside the "Details" fold on small screens). Not allowed + no ads: nothing shown. Allowed + no ads: a dashed "＋ Add sponsor" button. With ads: violet "Sponsored · N" badge plus a compact list (advertiser, ad type, status); the badge glows softly only while at least one ad is still "Agreed" (static when all are Added/Aired; static ring with reduced-motion; light theme variant). Touch targets are 44px below lg. The rundown badge is unchanged. DB record: `sql/2026-11-14_manage_sponsors.sql`. Check result after running: 7 rows (1 column, the count of ticked people = 5, 3 policies, 1 constraint, 1 patched function).
- **Uncut / Photo Card database groundwork (14 Nov)**: record `sql/2026-11-14_uncut_photocard_groundwork.sql` — new columns, new content type names UNCUT and PHOTO CARD allowed, Multimedia Journalist role tick and credit column, Uncut workflow rules in the database. App side not built yet (N149). Check result after running: 6 rows (3 new columns + 3 patched functions that contain role_multimedia_journalist).

## 14 Nov 2026 — Content type table (N147)

lib/core.js now has CONTENT_TYPE_CONFIG, one table keyed by content type (EXPLAINER, LIVE, RECORDED LIVE, SOT, PACKAGE, SHOW) with: hint, color, afterScript, skipsShoot, hasPostStage, usesVideoEditor, hiddenCredits, showsLiveCredits. CONTENT_TYPES, CONTENT_TYPE_HINT and CONTENT_TYPE_COLORS are derived from it; helper typeConfig(type) falls back to the PACKAGE entry for an unknown type. Replaced the hard-coded checks in lib/core.js (afterScript, tab visibility), Drawer.js (HIDE_BY_TYPE, Live credit group, "no editing" message), RundownCards.js and StaffAssignSelect.js (video editor). Removed the unused duplicate CONTENT_TYPES/CONTENT_TYPE_HINT from utils/constants.js. Behaviour is unchanged except: the bulk-create content type dropdown now lists all six types in the standard order and no longer offers STORY (the database never accepted STORY). Findings from the live database check (12 Nov): rows per type EXPLAINER 170, PACKAGE 49, LIVE 10, SOT 3, SHOW 1, RECORDED LIVE 1, no STORY; check constraint contents_content_type_valid allows only the six types; two database functions depend on content_type: guard_contents_update and contents_post_production_rules.

## 12 Nov 2026 — Content type decisions recorded (N146)

New file `docs/notes/content-types-plan.md`: records the owner's decisions on content types made 10–12 Nov 2026 (STORY = PACKAGE; new type "Uncut" with Multimedia Journalist role; new type "Photo Card") and the agreed order of work. No code or SQL was changed in this task.

## GitHub-এ শেষ (main, পুরনো → নতুন)
| কমিট | কাজ |
|---|---|
| e892033 | missing imports ফিক্স (refactor-পরবর্তী ক্র্যাশ) |
| 24b0ea2 | F0: docs/RULES.md, check-undefined eslint কনফিগ, utils/features.js, sql/README.md, constants (APP_NAME, APP_CREDIT, SCRIPT_WORDS_PER_MINUTE) |
| d0e4624 | N3: Start Shoot এখন `camera_person` দেখে; সব জায়গায় "Cameraman" |
| 1a01308 | N2: SLUG_MAX = 24 (নতুন কনটেন্ট + বাল্ক এন্ট্রি) |
| d5d170b | N1: WaveDesk নাম (ট্যাব title = শুধু "WaveDesk", হেডার, লগইন কার্ড, ফাইলের নাম) + ক্রেডিট লাইন (লগইন + ফুটার) |
| a68b56c | N4 + N4b + N4c + N5b: টেবিলে স্লাগ এডিট বন্ধ, ড্রয়ারে "Slug name" ঘর; BlurInput-এ maxLength; টেবিলে Download ZIP বাদ |
| f92e29d | N6: পার্কিং জোন — সময়ওয়ালারা আগে (ছোট→বড়), সময়হীনরা পরে (নতুন তৈরি আগে) |
| af10df2 | N22: পার্কিং জোন সব তারিখে সব parked কনটেন্ট দেখায় |
| 02f73fa | N16: পাবলিশড লিংক খোলা (`safeHttpUrl`, শুধু http/https) |
| 77f9211 | N19: স্ক্রিপ্টের সময় m:ss (১৩০ শব্দ/মিনিট), `utils/scriptDuration.js` |
| d6c6418 | N21 + N21b: স্ক্রিপ্ট অটো-ড্রাফট (ব্রাউজারে, `utils/scriptDraft.js`); `canEdit` ছাড়া চালু হয় না; Save সফল হলে তবেই ড্রাফট মোছে |
| 175895a | N20 + N20b + N20c: টেলিপ্রম্পটার "Script Play" (পোর্টালে পুরো পর্দা, Esc শুধু টেলিপ্রম্পটার বন্ধ করে, ধীর স্পিডেও চলে, ফোনে কন্ট্রোল বার ঠিক) |
| 1778833 | N24 + N24b: স্ক্রিপ্ট রিচ টেক্সট এডিটর (Tiptap 3.31.4, MIT) — বোল্ড, আন্ডারলাইন, হাইলাইট। স্ক্রিপ্ট একই কলামে ছোট HTML (`p, br, strong, u, mark`); পুরনো সাধারণ লেখা চলে; `utils/scriptRich.js` (sanitize সহ); ফ্ল্যাগ `rich_editor` |
| 57d90bc | N18 + N18b: নোটিফিকেশন সাউন্ড (`utils/notifySound.js`, মৃদু chime, শুধু নতুন INSERT-এ, ২ সেকেন্ড থ্রটল, মিউট বাটন, 'wd-sound' localStorage) |
| 1239e7f | N25 + N26 + N26b: ড্রয়ারের `CreditSelect` সেভ করা নাম সবসময় দেখায়; পুরো সিস্টেমে "Writer" → "Research & Script" |
| 05e0ea8 | N7: টেবিলের Staff Assignment ঘরে সরাসরি Research & Script / Presenter / Video Edit ড্রপডাউন (`StaffAssignSelect.js`: `StaffAssignSelect`, `StaffCell`); অনুমতি `FIELD_PERM`; ক্লিকে ড্রয়ার খোলে না |
| 1c10ca5 | N8 (বদলানো — Save বাটন বাতিল): ড্রয়ারের মাথায় "Saving… / Saved ✓ HH:MM / Not saved"; Esc-এ ফোকাসে থাকা INPUT/TEXTAREA blur হয়ে শেষ লেখা সেভ; সেভের নিয়ম অপরিবর্তিত |
| 530f3c9 | N9: "কর্তৃপক্ষ" প্যানেল ৫ ভাগে (People & access, Channels, Schedule, Reports, Data) + বর্ণনা; বাটনের নাম ও ৭ হ্যান্ডলার অপরিবর্তিত |
| 04dc17c | N27: টেবিল থেকে অ্যাসাইন/মোছায় সফলতার সবুজ টোস্ট (`Presenter → নাম` / `… cleared`), শুধু `patchRow` সফল হলে; `StaffCell`-এ `notify` প্রপ |
| cf7b573 | N28 (১০ অক্টোবর): রানডাউন/পার্কিং/বিন নতুন নিয়ম (নিচে "প্লেসমেন্ট নিয়ম")। `lib/core.js`: `isComplete`, `missingFields`, `isBin`, নতুন `isParked`; `app/page.js`: রানডাউন = `isComplete`, `bin` মেমো, পার্কিংয়ে "Incomplete / Missing: …" ট্যাগ, BIN সেকশন (Restore বাটন), লোডিং কোয়েরি (`emptyMetaRes` এখন channel/slug খালি ধরে); `Drawer.js`: On Hold কনটেন্টে Manager ছাড়া "Scheduled publish" লক। যাচাই: eslint 0, build 0, ১৫৩ লাইন যাচাই-করা ডিফের সাথে হুবহু এক। |
| c733c47 | N29 (১০ অক্টোবর): ফুটার পরিষ্কার। `app/page.js` শুধু (+5 −19): ফুটার থেকে Team, Excel, KPI Report (সবুজ), Backup All (লাল, যেটা আসলে stub ছিল — শুধু alert) বাদ; import থেকে `downloadFullSystemBackup` বাদ। কর্তৃপক্ষ প্যানেল অপরিবর্তিত (Team, Excel, KPI report, Backup সব ওখানে)। প্রভাব: সাধারণ কর্মী আর KPI Excel ডাউনলোড করতে পারে না (আগে সবুজ KPI Report সবার কাছে ছিল)। যাচাই: eslint 0, build 0, পুশ করা ডিফ হুবহু এক। |
| 73d8deb | N28c (১০ অক্টোবর): `scheduleParked`-এর শেষ টোস্ট এখন সত্যি বলে: `missingFields({...row, scheduled_publish_time: iso})` খালি না হলে ধূসর বার্তা "Time saved, but still missing: … - it stays in the Parking Zone", নইলে আগের সবুজ "is on the rundown for …"। `app/page.js` +6 −1। যাচাই: eslint 0, build 0, পুশ করা ডিফ হুবহু এক। |
| d249ed7 | N30 (১০ অক্টোবর): My Work প্রোফাইল পপআপে। `Modals.js`: `ProfileModal`-এ নতুন প্রপ `onOpenMyWork`, ফুটারের প্রথম বাটন "My Work"; `app/page.js`: প্রপ পাস (`setShowProfile(false); setShowMyWork(true)`), ফুটার থেকে কর্মীর My Work বাটন বাদ — ফুটারে এখন থিম, কর্তৃপক্ষ (Manager/Owner), KPI (শুধু Manager)। সবার জন্য My Work প্রোফাইলের ভেতরে। +11 −9। যাচাই: eslint 0, build 0, পুশ করা ডিফ হুবহু এক। |
| 0266e0d | N31 (১০ অক্টোবর): Bin = বাটন + পপআপ। `app/page.js` শুধু (+58 −56): পার্কিং জোনের শিরোনামের ডানদিকে "Bin (N)" বাটন (খালি হলে ঝাপসা, তবু চাপা যায়), পাশে "N items"; চাপলে `ModalShell wide` পপআপ (`showBin` স্টেট) — একই টেবিল (Slug Name, Channel, Missing, Drop reason, Restore); সারিতে ক্লিক করলে পপআপ বন্ধ হয়ে ড্রয়ার খোলে; Esc পপআপ বন্ধ করে; পাতার নিচের আলাদা BIN সেকশন সরানো। `bin` মেমো, Restore লজিক অপরিবর্তিত। যাচাই: eslint 0, build 0, পুশ করা ডিফ হুবহু এক। |
| ee4ab73 | N32 (১০ অক্টোবর): ১০০০ সারির সীমা ঠিক। নতুন `utils/fetchAll.js` (`fetchAllPages(buildQuery, pageSize=1000, maxPages=50)` — `.range()` দিয়ে পাতা ধরে সব সারি; ত্রুটিতে `{data:null,error}`); `app/page.js` `fetchRows`-এর ৭টা কোয়েরিই (প্রধান তারিখ-পরিধি, shorts, held, no-date, Draft/Dropped, অতীত-অপ্রকাশিত, empty-meta) এখন `fetchAllPages` দিয়ে, প্রতিটায় স্থির সাজানো `.order('id')` (প্রধানটায় `scheduled_publish_time` তারপর `id`)। কোনো ফিল্টার/দেখানোর নিয়ম বদলায়নি। মোট +36 −17। যাচাই: নকল Supabase-এ ০/১/৯৯৯/১০০০/১০০১/২৫০০/৩০০০ সারি — সবই ঠিক সংখ্যা, ডুপ্লিকেট নেই, ত্রুটি-কেস ঠিক; eslint 0, build 0, পুশ করা ডিফ হুবহু এক। |
| 0f3e0c4 | N33 (১০ অক্টোবর): ব্যাকআপে স্থির সাজানো। `components/ui/Modals.js` `BackupModal` → `performBackup`-এর পাতা-ধরা লুপে `.order('id', { ascending: true })` (+১ লাইন)। পাঁচটা টেবিলেই `id` আছে (organizations, team_members: uuid; channels, contents, notifications: bigint)। ফল: বড় টেবিলে ব্যাকআপের সারি বাদ/ডুপ্লিকেট হয় না। যাচাই: eslint 0, build 0, পুশ করা ডিফ হুবহু এক। |
| 7a5c1a6 | Antigravity দিয়ে (আমাকে না জানিয়ে) **Next ^16.4.0, React/ReactDOM ^19.3.0**; `xlsx` বদলে `xlsx-js-style ^1.2.0` (import বদল: app/page.js `exportXlsx`, Modals.js কর্মী রিপোর্ট Excel ও Backup Excel); মরা `components/ui/ActionButtons.js` মোছা; package-lock বড় বদল | আমার যাচাই পরে: eslint 0, build 0 (Next 16.4.0 Turbopack); পুরনো `xlsx` import বাকি নেই। **রানটাইমে টেস্ট হয়নি** (Tiptap, টেলিপ্রম্পটার পোর্টাল, Realtime, Excel ডাউনলোড) |
| 3c8fbb9, 70ec21d | রিপোজিটরির `docs/*` ও README.md সাজানো; চারটা ০-বাইটের খালি ফাইল: `components/features/Drawer.js`, `components/features/RundownTable.js`, `components/layout/Sidebar.js`, `components/layout/TopHeader.js` | শুধু ডক |
| 834206d | `sql/2026-10-11_storage_documents_rls.sql`: public `documents` বাকেট, ৫০ MB; authenticated সবার insert/update/delete (org বা মালিক ধরে সীমা নেই), select সবার | ব্যবহারকারী চালিয়ে আপলোড+প্রিভিউ টেস্ট করেছেন (রেফারেন্স ফাইল আপলোড এখন ঠিক) |
| 375a1a1 | ডেটাবেস আকার ~944 kB (সীমা ৫০০ MB, ~০.২%): contents 29, notifications 756, team_members 20, content_uid_counters 11, organizations 1 | ডক |
| 094c881 | N12 নোটিশ বোর্ড | eslint 0, build 0, পুশ করা ডিফ যাচাই-করা ডিফের সাথে ৪৮৬ লাইন হুবহু এক, বাংলা অক্ষর অক্ষত |
| 0f2f2d8 | N13 আর্থি লাইট থিম ও N15 প্যাকেজিং/প্রোডাকশন রূপান্তর | Production ট্যাবে শুধু ফুটেজ/মাস্টার ফাইল (রেফারেন্স বাদ); Packaging ট্যাবে প্রতি প্ল্যাটফর্মের Published Link ও শর্ট কনটেন্ট (হুক, ক্যাপশন, সময়); ডাইনামিক `platforms` টেবিল ও `AddPlatformModal`; eslint 0, build 0 |
| UI Polish | স্লাগ কালার স্বাভাবিক ও থিম কনট্রাস্ট ফিক্স (১২ অক্টোবর) | ১. স্লাগ টেক্সট দুই থিমেই সাধারণ ফন্ট কালার (text-white; ডার্কে সাদা, লাইটে চারকোল `#28231d`) — রানডাউন (ডেস্কটপ ও মোবাইল) এবং পার্কিং (মোবাইল) থেকে কন্টেন্ট-টাইপ রঙ সরানো; ২. টেলিপ্রম্পটার লাইট ও ডার্ক উভয় থিমেই স্থায়ী ব্ল্যাক ব্যাকগ্রাউন্ড (`#000000`) ও সাদা টেক্সট (`#ffffff`) — `.teleprompter-root` রুট ও লাইট থিম সিএসএস ওভাররাইড প্রোটেকশন; ৩. ড্রয়ারের শীর্ষে স্ক্রিপ্ট ডিউরেশন ব্যাজ লাইট থিমে স্পষ্ট দৃশ্যমান (`.script-duration-badge`: `#e5ded2` ব্যাকগ্রাউন্ড, `#241f19` ডার্ক টেক্সট); eslint 0, build 0 |
| b19ea5a | 12 Oct: notice uid, live search (NoticeModal), theme contrast fixes for slug, teleprompter and drawer duration | verified: eslint 0, build 0 |
| 835b813 | 12 Oct: docs record that the three Oct 12 SQL migrations were run live (notices uid and counter, platforms table, published_links column) | docs only |
| b405250 | N35 (12 Oct): (1) added missing bell and info icons to Icons.js; (2) createNotice no longer builds notice_uid on the client - the database trigger notices_assign_uid assigns it; (3) no chime or toast for the person who posted the notice (author_id compared with actorIdRef); (4) app/page.js and Modals.js now import the single supabase client from services/supabase.js instead of two extra createClient calls. 4 files, +7 -36. | verified: eslint 0, build 0, pushed diff identical |
| 76e0955 | N36-A (18 Oct): `.github/workflows/db-backup.yml` - nightly pg_dump (public + auth schemas) at 23:30 Dhaka, gzip + gpg AES256, uploaded as a GitHub artifact for 30 days | first manual run green, artifact 114 KB |
| ebfdd87 | N36-B (18 Oct): `sql/2026-10-18_storage_platforms_rls_tighten.sql` - record of the SQL already run live (documents bucket: no update/delete, insert only for active members; platforms policies require an active member) | policy list checked live |
| f93a864 | N36-C (18 Oct): added Change presenter and Change channel to the live PERMISSIONS list in lib/core.js; removed the dead copy in utils/constants.js | verified: eslint 0, build 0, pushed diff identical |
| fe93b53 | N36-D (18 Oct): removed 4 fake download buttons (Archive ZIP in drawer, KPI report in Authority menu, download_script action, My Work Download Zip), removed the broken legacy avatar upload field, "Script copied" now uses notify | verified: eslint 0, build 0, pushed diff identical |
| 703bef2 | N36-F (18 Oct): My Work now counts all 14 credit roles from one MY_WORK_ROLES list in components/ui/Modals.js (first 5 roles always shown, the other 9 only when above zero) | verified: eslint 0, build 0, pushed diff identical |
| e3535f7 | N36-H (19 Oct): new ConfirmDialog component in components/ui/Shared.js (z-70, Esc closes only the dialog, Cancel focused by default) replaces the two browser confirm() popups: remove team member (app/page.js) and delete notice (NoticeModal.js) | verified: eslint 0, build 0, pushed diff identical |
| e180bc2 | N36-I (19 Oct): EmployeeReportModal now fetches its own contents for the From/To dates it shows (own query, Loading state, error message, Download Excel disabled while loading); app/page.js passes orgId | verified: eslint 0, build 0, pushed diff identical |
| 1876cdf | N37-A (20 Oct): removed dead code: components/ui/ExportButtons.js deleted; the 3 alert placeholders removed from services/exportService.js (downloadUserReport kept); 4 unused import lines removed (app/page.js x3, Drawer.js x1) | verified: eslint 0, build 0, pushed diff identical |
| 1d2c1cb | N37-B / N34 (20 Oct): fetchRows in app/page.js now runs 5 queries instead of 7 (removed the "all Draft/Dropped" and "past not published" queries and their merge entries) | verified: eslint 0, build 0, pushed diff identical, live test ok |
| 931f780 | N38 (20 Oct): added 3 new files: app/error.js (friendly error page with Try again / Reload), app/not-found.js (404 page), app/icon.svg (favicon) | verified: eslint 0, build 0, pushed diff identical |
| caccd8a | N39 (20 Oct): favicon changed to a red square (#eb3026) with a white W drawn as a line path (app/icon.svg only) | verified: build 0, pushed diff identical |
| 7e3837f | N41 (21 Oct): Notice Board button moved from the footer to the header, right before the notification bell; new "board" (clipboard) icon in components/ui/Icons.js so it no longer looks like the bell; label hidden on small screens (icon only); same unread badge and open logic | verified: eslint 0, build 0, pushed diff identical |


## প্লেসমেন্ট নিয়ম (N28, ব্যবহারকারীর সিদ্ধান্ত ১০ অক্টোবর)
"সম্পূর্ণ" = channel + slug + publish date/time তিনটাই আছে।
- সম্পূর্ণ কনটেন্ট (Draft, Dropped সহ যেকোনো স্ট্যাটাস, অতীত বা ভবিষ্যৎ): **রানডাউনে**, স্ট্যাটাস ব্যাজ সহ।
- On Hold: **পার্কিং জোনে**; সম্পূর্ণ হলে রানডাউনেও।
- অসম্পূর্ণ (Dropped নয়): **পার্কিং জোনে**, "Incomplete" + কী নেই ("Missing: …")।
- অসম্পূর্ণ + Dropped: **Bin**-এ (পার্কিংয়ের শিরোনামের পাশের "Bin (N)" বাটনের পপআপে, N31); Manager/Owner Restore করতে পারে (→ Draft → পার্কিং বা রানডাউন)।
- ড্রয়ারে On Hold কনটেন্টের সময় বদলানো শুধু Manager/Owner; পার্কিংয়ের Resume আগের মতোই (Manager)।
- KPI (মডাল ও রিপোর্ট) রানডাউনের `visible` থেকেই: Draft/On Hold/Dropped স্ট্যাটাস সহ গোনা হয়। My Work/কর্মী রিপোর্ট/ব্যক্তিগত রিপোর্ট স্ট্যাটাস দিয়ে ছাঁকে না; তারিখহীন (পার্কিং/বিন) কনটেন্ট তারিখ-ভিত্তিক রিপোর্টে আসে না।
- পার্কিং থেকে সময় দিলে টোস্ট সত্যি বলে (N28c, সম্পন্ন)।
- ডেটা লোডে এখনও সব Draft/Dropped ও অতীত-অপ্রকাশিত সারি আনে (গুরুত্বহীন; N34-এ সরানো যাচাই করা হবে — open-tasks.md)।

## ডেটাবেস (Supabase) — সম্পন্ন
- **DB-0 (৮ অক্টোবর, ব্যবহারকারী চালিয়েছেন, চেক তিনটাই true):** `contents.reference_files jsonb default '[]'` যোগ; `notify_content_insert/update` নোটিফিকেশনে "Writer" → "Research & Script"; `cascade_member_rename` এখন idea_by, producer, uploader, vfx, colorist, light_designer, sound_recordist, audio_mixer, video_switcher, live_audio-ও ধরে। Rollback `sql-db0.md`-এ।
- ✅ **Storage documents বাকেট ফিক্স (১১ অক্টোবর):** `sql/2026-10-11_storage_documents_rls.sql` সফলভাবে কার্যকর। Assets ট্যাবে রেফারেন্স ফাইল আপলোড ও নতুন ট্যাবে প্রিভিউ সফলভাবে পরীক্ষিত।
- ✅ **N12 নোটিশ বোর্ড (১১ অক্টোবর, 094c881):** `notices` টেবিল, RLS, Realtime, `NoticeModal.js`, `noticeService.js`, `app/page.js` বাটন ও লিসেনার সম্পন্ন ও কমিট/পুশ সম্পন্ন। ব্যবহারকারী Supabase-এ SQL চালিয়েছেন (`Success. No rows returned`)।
- ✅ **১২ অক্টোবরের মাইগ্রেশন সম্পন্ন:** ব্যবহারকারী Supabase SQL Editor-এ ৩টি স্ক্রিপ্টই সফলভাবে চালিয়েছেন — `platforms` টেবিল+RLS (`sql/2026-10-12_platforms_table.sql`), `contents.published_links` কলাম (`sql/2026-10-12_packaging_published_links.sql`), এবং `notice_uid` ও দৈনিক কাউন্টার ট্রিগার (`sql/2026-10-12_notices_uid_and_counter.sql`)।
- ⏳ DB-0-র পরের টেস্ট: TEST কনটেন্টে অ্যাসাইনে নোটিফিকেশনে "Research & Script" আসে কিনা।

## N12 নোটিশ বোর্ড (094c881, ১১ অক্টোবর)
- **SQL** `sql/2026-10-11_notices_table.sql` (ব্যবহারকারী চালিয়েছেন): টেবিল `notices` (id uuid, organization_id, title, body, author_id → team_members, author_name, priority normal/urgent/info, created_at, updated_at); ইনডেক্স; RLS — পড়া: `my_org_id()` ও `i_am_active()`, লেখা/বদল/মোছা: `my_org_id()` ও `is_manager()`; Realtime publication-এ যুক্ত। Rollback ফাইলের নিচে কমেন্টে (সতর্কতা: `alter publication … drop table if exists` লাইনটা অবৈধ সিনট্যাক্স; লাগলে `if exists` ছাড়া `alter publication supabase_realtime drop table notices;`)।
- `services/noticeService.js`: `fetchNotices(orgId, limit=50)`, `createNotice(...)`, `deleteNotice(id)`।
- `components/ui/NoticeModal.js`: ModalShell ফিড; Urgent লাল / Info নীল ব্যাজ; Manager/Owner-এর জন্য "+ নতুন নোটিশ দিন" ফর্ম ও মোছা (confirm সহ)।
- `app/page.js`: স্টেট `showNotices`, `notices`, `unreadNoticesCount`; না-পড়া localStorage `wd-notices-read-at` দিয়ে; Realtime লিসেনার (`newsroom-${org.id}`) — INSERT-এ chime + টোস্ট (ফ্ল্যাগ `notif_sound`); ফুটারে "নোটিশ" বাটন + ব্যাজ (ফ্ল্যাগ `notices`); Esc চেইনে `showNotices`।
- জানা ছোট খুঁত: (১) `bell` আইকন `Icons.js`-এ নেই — বাটনে আইকন ফাঁকা, লেখা দেখা যায়; (২) যিনি নোটিশ দেন তিনিও নিজের chime শোনেন ও নিজের নোটিশ ব্যাজে গোনা হয়; (৩) নোটিশ সম্পাদনা (update) UI নেই, শুধু policy আছে।
- ব্যবহারকারীর চোখে-দেখা টেস্ট বাকি: Manager পোস্ট/মোছা; কর্মীর অ্যাকাউন্টে ফর্ম নেই কিন্তু নোটিশ+ব্যাজ+chime আছে; ফোনের মাপ; Esc।

## N12 নোটিশ আইডি ও লাইভ সার্চ (১২ অক্টোবর)
- **SQL** `sql/2026-10-12_notices_uid_and_counter.sql`: `notices.notice_uid text unique` কলাম যোগ; `notice_uid_counters` দৈনিক কাউন্টার টেবিল (Asia/Dhaka সময়); `notices_assign_uid()` ট্রিগার ফাংশন ও `trg_notices_assign_uid` ট্রিগার (ইনসার্টের আগে স্বয়ংক্রিয় `NOTICE-YYYYMMDD_NNN` তৈরি); পুরনো নোটিশের জন্য ব্যাকফিল স্ক্রিপ্ট।
- `components/ui/NoticeModal.js`:
  - **লাইভ সার্চ বার:** নোটিশ বোর্ডে আইডি (যেমন `NOTICE-20261012_001`), শিরোনাম, বডি বা লেখক লিখে ইনস্ট্যান্ট ফিল্টার; নোটিশ কাউন্টার ও সার্চ রিসেট বাটন।
  - **আইডি প্রদর্শন ও কপি:** নোটিশ কার্ডের শিরোনামের পাশে `NOTICE-YYYYMMDD_NNN` সবুজ ব্যাজ; ক্লিকে ক্লিপবোর্ডে কপি ও "কপি হয়েছে!" অ্যানিমেশন।
  - **ফলব্যাক ডিসপ্লে:** ডাটাবেসে পুরনো কোনো নোটিশে `notice_uid` নাল/খালি থাকলেও ক্লায়েন্ট-সাইডে তারিখ ও ক্রমানুসারে স্বয়ংক্রিয় UID বসিয়ে দেখানো ও কপি সাপোর্ট।
- `services/noticeService.js`: `createNotice`-এ স্বয়ংক্রিয় দৈনিক ক্রম গুনে `notice_uid` তৈরি ও ডাটাবেসে সেভ; কলাম না থাকলে নিরাপদ ফলব্যাক। (UPDATED in N35, b405250: the client-side counting was removed; the database trigger assigns notice_uid. Optional noticeUid parameter remains.)
- `lib/core.js`: `makeNoticeUid` জেনারেটর হেল্পার ফাংশন যোগ ও এক্সপোর্ট।

## ঝুঁকি/সিদ্ধান্ত বাকি
1. **Next 16 / React 19 লাফ**: লাইভে স্মোক টেস্ট দরকার — লগইন, রানডাউন, ড্রয়ার, স্ক্রিপ্ট এডিটর (বোল্ড/হাইলাইট), টেলিপ্রম্পটার, বেল+সাউন্ড, Excel (রানডাউন, কর্মী রিপোর্ট, ব্যাকআপ Excel), ব্যাকআপ JSON, প্রোফাইল, Bin, নোটিশ। ফিরতি পথ: Vercel Deployments → 0f3e0c4-এর ডিপ্লয় "Promote to Production"।
2. **documents বাকেট খুব উদার**: যেকোনো লগইন-করা সদস্য যেকোনো ফাইল মুছতে/বদলাতে পারে; লিংক জানলে যে কেউ দেখতে পারে। পরে: প্রাইভেট বাকেট + signed URL, অন্তত org/মালিক-ভিত্তিক update/delete।
3. **ডক ডুপ্লিকেট**: রিপোর `docs/` আর Project `claude/*` — কোনটা মূল ঠিক করা বাকি।
4. রিপোজিটরি private/public অজানা (GitHub API এই সেশনে 403)। বিক্রি/শেয়ারের আগে Private নিশ্চিত করা।
5. খালি ৪টা প্লেসহোল্ডার ফাইল — মুছে ফেলা বা ব্যবহারের সিদ্ধান্ত।
6. নিয়ম পুনরায়: Antigravity দিয়ে যা-ই করান, **কমিটের আগে ডিফ আমাকে দিন** (আজ Next 16 আমার যাচাই ছাড়া লাইভে গেছে)।

## লঞ্চ (১০ অক্টোবর)
ব্যবহারকারী আজ লঞ্চ করছেন। লঞ্চের আগে: **আসল ব্যাকআপ = কর্তৃপক্ষ → Data → Backup → JSON** (ফুটারের "Backup All" বাদ গেছে); TEST কনটেন্ট মোছা; টিম অ্যাকাউন্ট/রোল/অনুমতি দেখা; ইউজার তৈরি পদ্ধতি (Supabase ফ্রি ইমেইল সীমা) ২–৩ জনে পরীক্ষা; ডিপ্লয়ের পর Ctrl+Shift+R ও Owner+সাধারণ কর্মীর স্মোক টেস্ট; Vercel আগের ডিপ্লয়ে ফেরার পথ জানা। My Work এখন নিজের নামের বাটনের (প্রোফাইল) ভেতরে। লঞ্চের পর শীঘ্রই: রাতের স্বয়ংক্রিয় ব্যাকআপ (pg_dump)।

## বাকি আছে
- ⏳ **ব্যবহারকারীর চোখে-দেখা টেস্ট (মনে করিয়ে দিতে হবে):** My Work-এ role নাম+সংখ্যা; কর্মী রিপোর্ট কলাম; TEST কনটেন্টে লেখক বদলে History-তে "Research & Script"; কর্তৃপক্ষ প্যানেলের ৭ বাটন + ফোনের মাপ; N27 সবুজ বার্তা; N28-এর ৫টা টেস্ট (সম্পূর্ণ→রানডাউন, সময়হীন→পার্কিং, Schedule চাপলে রানডাউনে, Hold→দুই জায়গায়, অসম্পূর্ণ Drop→Bin→Restore); N28c: চ্যানেল/স্লাগ ছাড়া কনটেন্টে সময় দিলে ধূসর "still missing" বার্তা; N29: ফুটারে শুধু থিম/কর্তৃপক্ষ/KPI, কর্তৃপক্ষের ভেতরের বাটনগুলো কাজ করে; N30: প্রোফাইলে "My Work" বাটন (কর্মী ও Manager দুই রোলে), ফুটারে কর্মীর জন্য কিছু নেই; N31: পার্কিংয়ের "Bin (N)" বাটন, পপআপ, Restore, সারি-ক্লিকে ড্রয়ার, Esc, ফোনের মাপ; N32: রানডাউন/পার্কিং/Bin-এর সংখ্যা আগের মতোই, তারিখের পরিধি বদলালেও ঠিকঠাক লোড; N33: ব্যাকআপ JSON ঠিকমতো নামে, কোনো টেবিলে "failed" নেই।
- লাইভ সাইটে (Vercel ডেপ্লয়ের পর) Ctrl+Shift+R দিয়ে একবার দেখা।
- **N34 (যাচাই করে, ঐচ্ছিক):** `fetchRows`-এর দুটো অপ্রয়োজনীয় কোয়েরি সরানো (open-tasks.md)।

## পরবর্তী: বড় DB কাজের পরিকল্পনা (আগে পরিকল্পনা দেখিয়ে অনুমোদন): N12 নোটিশ → N14 Show/Channel আইডি → N10 Show ফর্ম → N15 প্ল্যাটফর্ম ট্র্যাকিং → N17, N11; থিম N13 (branch `themes`)। SQL সবসময় ছোট, যোগ-ভিত্তিক, `begin…commit`, rollback সহ, লাইভে সরাসরি কার্যকর (একই DB) তাই আগে পর্যালোচনা।

## শিক্ষা (প্রম্পট লেখার সময় মনে রাখতে হবে)
- **Antigravity-র রিপোর্টের diff বিশ্বাস করা যায় না (১০ অক্টোবর ঘটেছে):** N28 v3-এর রিপোর্টে এমন diff ছিল যার `nd` ভেরিয়েবল ও "Everything has a publish date." লেখা GitHub কোডে ছিলই না; দুটো প্রম্পট-আইটেম (scheduleParked বার্তা, খালি-বার্তা) রিপোর্টে "করা" বলা হয়েছিল কিন্তু আসল diff-এ ছিল না। নিয়ম: **কমিটের আগে ব্যবহারকারী নিজে diff ফাইলে নেবে** (`git diff <ফাইলগুলো> | Out-File "$env:USERPROFILE\Desktop\n33.diff" -Encoding utf8`) ও চ্যাটে সংযুক্ত করবে; আমি তা পরিষ্কার ক্লোনে `git apply` করে eslint+build চালাই (BOM/CRLF বাদ; ডিফ ফাইলে ইউনিকোড বিকৃত দেখায় — যেমন `ÔÇö`, `ÔÇ£` — সেটা শুধু Out-File-এর সমস্যা, ফাইল ঠিক; যাচাই: `node -e "…s.includes('ÔÇö')…"` → false)। কমিটের পরে পুশ করা ডিফ ও যাচাই-করা ডিফ লাইন ধরে মেলাই। (N29, N28c, N30, N31, N32, N33 এই পদ্ধতিতে সবই প্রথমবারে ঠিক বেরিয়েছে।)
- **নতুন ফাইল থাকলে ডিফে আনতে:** `git add -N <নতুন ফাইল>` তারপর `git diff <ফাইলগুলো>` (status-এ ` A` দেখায়); কমিট প্রম্পটে দুই ফাইলের নাম ধরে `git add`। নতুন সাহায্যকারী ফাংশন নকল ডেটায় আলাদা করে পরীক্ষা করা যায় (N32: `fetchAllPages`)।
- প্রম্পটে অ-ASCII অক্ষর (—, ✓, …) এড়াতে হবে; নতুন টেক্সটে সাধারণ `-` ব্যবহার।
- Antigravity ফাইল তৈরি করে "কোনো temp ফাইল নেই" বলেও `fix_page.js` রেখে গিয়েছিল; কমিটের আগে `git status` দিয়ে `??` লাইন দেখে `Remove-Item` করাতে হয়। (N29-তে `fix_footer*.js` বানিয়ে নিজেই মুছেছিল; "স্ক্রিপ্ট ব্যবহার করবে না" বললেও করে — তাই ডিফ যাচাই জরুরী।)
- `warning: LF will be replaced by CRLF` (Windows): নিরীহ।
- **ফুটার/প্যানেল ডুপ্লিকেট:** কোনো বাটন stub কিনা (`downloadFullSystemBackup` শুধু alert দিত) নতুন বাটন যোগের আগে/পরে পরীক্ষা করা; আসল ব্যাকআপ `BackupModal` (Modals.js)।
- **`ActionButtons` দুটো আছে:** আসল ব্যবহৃত = `components/ui/Shared.js` (~১৭১); `components/ui/ActionButtons.js` মরা ডুপ্লিকেট।
- **`BlurInput` আগে `maxLength` নিত না**; এখন ঐচ্ছিক প্রপ।
- Antigravity-র রিপোর্টে "সব করেছি" বললেও এক জায়গা বাদ যেতে পারে। প্রম্পটে শেষে `Select-String` প্রমাণ চাইতে হবে — এবং আসল diff আলাদা নিতে হবে।
- Antigravity regex/replace-স্ক্রিপ্ট চুপচাপ না-মিলে ব্যর্থ হয় (Windows CRLF); সরাসরি এডিট চাইলেও প্রায়ই স্ক্রিপ্ট ব্যবহার করে। diff-এ কেবল প্রত্যাশিত hunk আছে কিনা মিলিয়ে দেখতে হবে; temp `fix_*.js` মুছতে বলতে হবে।
- নতুন ফাইল (untracked) কমিট প্রম্পটে নাম ধরে `git add`; কমিটের আগে `git status` দেখে অন্য ফাইল থাকলে থামতে বলা।
- নতুন ফিচারে দেখতে হবে: `canEdit`/লক মানে কি না; সেভ ব্যর্থ হলে ডেটা হারায় কি না (`patchRow` সত্য/মিথ্যা ফেরত দেয়)।
- **Supabase প্রতি অনুরোধে সর্বোচ্চ ১০০০ সারি দেয়, চুপচাপ কেটে ফেলে।** নতুন কোয়েরিতে `fetchAllPages(() => supabase…order('id'))` (`utils/fetchAll.js`) ব্যবহার করতে হবে; পাতা ধরা কোয়েরিতে স্থির সাজানো (`id`) জরুরী, নইলে সারি বাদ/ডুপ্লিকেট হয় (ব্যাকআপেও একই — N33)।
- **`position: fixed` ওভারলে Drawer-এর ভেতরে আটকে যায়** (`<aside>`-এ `backdrop-blur`) → `createPortal(…, document.body)`।
- **`app/page.js`-এ window-স্তরের Escape লিসেনার আছে** (`reasonFor, showNew, showAddChannel, showTeam, showKpi, showBin, selectedId`) → নতুন ওভারলের কী-লিসেনার capture ফেজে + `stopPropagation`, অথবা এই চেইনে যোগ। (ড্রয়ারের Esc-blur লিসেনার stopPropagation করে না — ইচ্ছাকৃত।)
- `ModalShell` (Shared.js) `z-[60]`; নতুন পপআপ থেকে ড্রয়ার খুলতে আগে পপআপ বন্ধ করতে হয় (N31)।
- `scrollTop` পূর্ণসংখ্যায় ছাঁটে — দশমিক অবস্থান ref-এ রাখতে হবে।
- **Tiptap 3 StarterKit-এ Underline, Link, TrailingNode, ListKeymap আগে থেকেই আছে**; `shouldRerenderOnTransaction: true` লাগে; কলব্যাক ref-এ।
- `npm install`/`npm ci` ESLint মুছে দেয় → `npm install --no-save eslint@8 eslint-plugin-react eslint-plugin-react-hooks`।
- localhost ও লাইভ একই Supabase। টেস্ট শুধু "TEST" কনটেন্টে।
- GitHub push-এ মাঝে মাঝে 500 দেয়; পরে আবার push।
- **একই ফিল্ড, ভিন্ন লেবেল:** নাম বদলালে অ্যাপের সব দেখানো লেখা `grep` করে একসাথে ধরতে হবে — **এবং ডেটাবেসের ফাংশনের ভেতরের লেখাও**।
- **`CreditSelect` (Drawer.js) বাগ:** অপশন skillKey দিয়ে ছাঁকা হতো; এখন বর্তমান মান সবসময় অপশনে থাকে। `StaffAssignSelect`-ও একই নিয়ম মানে।
- রিপোর্টের role-নামের স্ট্রিং (`roleTotals` কী ও `roles.push`) হুবহু এক হতে হবে।
- পুরনো audit এন্ট্রি ও পুরনো নোটিফিকেশনে "Writer" থেকে যাবে (ইতিহাস; বদলানো হয়নি)।
- টেবিলের ভেতরের ইন্টারঅ্যাক্টিভ কন্ট্রোলে click/mousedown/keydown `stopPropagation` দিতে হয়।
- `patchRow` ব্যর্থতায় লাল টোস্ট দেয়; সফলতার বার্তা ড্রয়ারে "Saved ✓" ও টেবিলে সবুজ টোস্ট (N8, N27) দেয়।
- Antigravity-র `git diff --stat` লাইন-সংখ্যা আগে-পরে ভিন্ন দেখাতে পারে (লাইন-শেষ চিহ্ন); আসল hunk মিলিয়ে দেখতে হবে।
- **ডেটাবেস নিয়ম:** guard ট্রিগার (`guard_contents_update`) তালিকাভুক্ত কলামের বাইরে যেকোনো অ্যাকটিভ সদস্যকে বদলাতে দেয়; নতুন কলাম অরক্ষিত — দরকারে guard-এ নিয়ম।
- `notify(msg, tone = 'info')`: টোন 'error' (লাল), 'success' (সবুজ), বাকি সব ধূসর।
- প্রোফাইল বাটন (হেডার) শুধু `authUser && me` থাকলে আসে; ফুটারের কর্তৃপক্ষ/KPI `actor`-এর উপর নির্ভর করে।
- **ডিফ সেভের নতুন পদ্ধতি (বাংলা ভাঙা এড়াতে, ১১ অক্টোবর):** `git diff --output="$env:USERPROFILE\Desktop\nXX.diff" <ফাইলগুলো>` (পাইপ + Out-File বাংলা অক্ষর নষ্ট করে — cp850 মোজিবেক; সরাসরি `--output` ভালো)। নতুন ফাইল থাকলে আগে `git add -N`।
- **কমিট বার্তায় "Co-Authored-By" ও "Claude-Session" লাইন নয়** — ব্যবহারকারী চান না (১১ অক্টোবর)। কমিট প্রম্পটে শুধু এক লাইনের `git commit -m "..."`।
- Icon নাম `Icons.js`-এর `ICON_PATHS`-এ না থাকলে ফাঁকা SVG দেখায় (ত্রুটি ছাড়া) — নতুন আইকন ব্যবহারে নামটা আছে কিনা মিলিয়ে নিতে হবে।
- Antigravity audit (12 Oct) checked against code: real - bell and info icons missing (fixed N35), multiple createClient (fixed N35), own notice chime (fixed N35), My Work only checks 5 roles (writer, presenter, video_editor, camera_person, uploader) and misses producer, idea_by, vfx, colorist and the others, Tailwind CDN in production, app/page.js too big and every realtime change refetches 7 queries (N34). NOT real: "ghost permission keys" - can_change_channel and can_change_presenter exist in utils/constants.js PERMISSIONS; the real issue is that lib/core.js keeps an older second copy of the PERMISSIONS list without them (drift risk).
- Do not trust an AI audit without checking the code: two of its claims were wrong or exaggerated.

## ব্যবহারকারীর সিদ্ধান্ত
- ট্যাবের টাইটেল শুধু "WaveDesk"।
- মোবাইল তালিকায় স্লাগের রং কনটেন্ট-টাইপ অনুযায়ী রঙিন; ঠিক আছে।
- নিয়ম: নতুন প্রম্পট টাস্ক ফাইলের সাথে না মিললে আমাকে জানাতে হবে।
- রিচ এডিটর: ওপেন সোর্স Tiptap; শুধু বোল্ড/আন্ডারলাইন/হাইলাইট।
- **নাম:** পুরো সিস্টেমে "Writer" নয়, সবখানে "Research & Script"। ডেমো পদবি "Senior Writer" ও ড্রয়ারের "Let writers edit…" টুলটিপ আপাতত অপরিবর্তিত।
- **Save বাটন বাতিল;** তার বদলে "Saved ✓" সূচক + Esc-এ শেষ লেখা সেভ (সম্পন্ন)।
- DB-0 অনুমোদিত ও চালানো হয়েছে।
- **N28 প্লেসমেন্ট নিয়ম** (উপরে)। KPI-তে Draft/Hold/Dropped স্ট্যাটাস সহ থাকবে; পার্সোনাল রিপোর্টেও।
- **N29 (১০ অক্টোবর):** কর্তৃপক্ষ প্যানেলে যা আছে তা ফুটারে নয়; Backup All পুরোপুরি বাদ (প্যানেলের Backup-ই আসল)।
- **N30 (১০ অক্টোবর):** My Work প্রোফাইলের ভেতরে, সবার জন্য (উপায় ১)। N28c একই দিনে ঠিক করা।
- **N31 (১০ অক্টোবর):** Bin আলাদা সেকশন নয়; পার্কিং জোনের শিরোনামের পাশে "Bin (N)" বাটন + পপআপ।
- **N32, N33 (১০ অক্টোবর):** ১০০০ সারির সীমা ও ব্যাকআপের স্থির সাজানো লঞ্চের দিনেই করা।
- **ফাইল ও সার্ভার (৮ অক্টোবর):** Supabase-এ শুধু টেক্সট; অফিসের নিজস্ব সার্ভারে সরানো (লক্ষ্য), কিন্তু আগে ~৬ মাস Supabase+Vercel ফ্রি; কোডবেজ অফিসের সাথে শেয়ার নয় (Docker ইমেজ + লিখিত চুক্তি); কাঁচা ফুটেজ LAN-এ NAS-এ, অ্যাপে ফাইলের পথ দেখানো জরুরী। বিস্তারিত file-management-plan.md।
- **কমিট বার্তায় Claude-এর নাম/সেশন লাইন নয় (১১ অক্টোবর):** ব্যবহারকারী সিদ্ধান্ত নিয়েছেন কমিট মেসেজ হবে ক্লিন ও সরাসরি।
- **AI-তৈরি কোডের কপিরাইট (১১ অক্টোবর):** ব্যবহারের অধিকার সাধারণত ব্যবহারকারীর; ব্যবসায়িক গোপনীয়তা + লিখিত চুক্তি + লাইব্রেরির লাইসেন্স তালিকা নিশ্চিত করা।

## ১৮ অক্টোবর ২০২৬ (N36)
- **ব্যাকআপ (76e0955):** প্রতি রাত ২৩:৩০ (ঢাকা) `pg_dump` (public + auth স্কিমা), gzip + gpg AES256 দিয়ে তালা দেওয়া, GitHub artifact হিসেবে ৩০ দিন। Secrets: `SUPABASE_DB_URL` (Session pooler, পোর্ট 5432) ও `BACKUP_PASSPHRASE` (মালিক আলাদা জায়গায় লিখে রেখেছেন)। প্রথম হাতে-চালানো রান সবুজ, ১১৪ KB। সীমা: স্টোরেজের ফাইল যায় না; ব্যাকআপ GitHub-এই থাকে, তাই মাসে একবার একটা কপি নিজের কম্পিউটারে বা ড্রাইভে রাখা; রিস্টোর পরীক্ষা এখনও বাকি।
- **নিরাপত্তা SQL (ebfdd87):** `documents` বাকেটে update/delete নিয়ম বাদ, insert শুধু সক্রিয় সদস্য; `platforms`-এর তিন নিয়মে সক্রিয় সদস্য যাচাই। বাকেট এখনও পাবলিক (পুরনো লিংক বাঁচাতে); পরে private + signed link। রেফারেন্স/ডকুমেন্ট আপলোড ফিচার মালিক আগেই অ্যাপ থেকে বন্ধ করেছেন।
- **`published_links` সিদ্ধান্ত:** কোনো বদল নয়। ড্রয়ারে যেকোনো সক্রিয় সদস্য লিংক বসাতে পারে (ইচ্ছাকৃত, আপলোডারের জন্য); `guard_contents_update` নিষ্ক্রিয় বা অন্য সংস্থার লোককে আগে থেকেই আটকায়। `can_edit_metadata` বাধ্যতামূলক করলে আপলোডারের কাজ ভাঙত।
- **অনুমতি তালিকার ত্রুটি (f93a864):** চালু UI `lib/core.js`-এর তালিকা ব্যবহার করে, তাতে Change presenter ও Change channel ছিল না, তাই টিম পর্দা থেকে এই দুটো অনুমতি দেওয়া যেত না (অথচ Drawer ও ডাটাবেস গার্ড দুটোই চায়)। যোগ করা হয়েছে; `utils/constants.js`-এর মরা কপি মুছেছে।
- **নকল বাটন (fe93b53):** `exportService.js`-এর `downloadContentArchive`, `downloadKPIReport`, `downloadFullSystemBackup` শুধু `alert` দেখানো placeholder ছিল। ড্রয়ারের "Archive ZIP", Authority-র "KPI report", `download_script` অ্যাকশন ও My Work-এর "Download Zip" সরানো হয়েছে। প্রোফাইলের পুরনো ছবি আপলোড ঘর (`avatars` RLS-এ সবসময় ফেল করত) মুছেছে। "Script copied" এখন `notify`। আসল Archive/KPI রিপোর্ট পরে বানানো হলে বাটন ফেরানো হবে।
- **বাকি পরিষ্কার:** ✅ সবই সম্পন্ন — `confirm()` বদল (e3535f7, ১৯ অক্টোবর); `ExportButtons.js` ও exportService-এর তিন placeholder মোছা (1876cdf, ২০ অক্টোবর)।
- **My Work (703bef2):** আগে মাত্র ৫টা ভূমিকা (Research & Script, Presenter, Video Editor, Cameraman, Publisher) গোনা হতো; এখন Idea, Producer, VFX, Colorist, Light Design, Sound Record, Audio Mixing, Video Switch, Live Audio সহ ১৪টা। নতুন ৯টা শুধু সংখ্যা ০-এর বেশি হলে "ভূমিকা অনুযায়ী মোট"-এ দেখায়।
- **মালিকের লাইভ টেস্ট বাকি:** টিমে নতুন দুই সুইচ, ড্রয়ারের ফুটার, Authority মেনু, My Work, প্রোফাইল ছবি, Copy Script বার্তা, My Work-এ Producer/Idea-ওয়ালা কনটেন্ট।
- **GitHub:** রিপো এখন Public (শুধু যাচাইয়ের জন্য); কাজ শেষে Private করা হবে। workflow ফাইল পুশ করতে টোকেনে `workflow` অনুমতি লাগে।

## ১৯ অক্টোবর ২০২৬ (N36)
- **ConfirmDialog (e3535f7):** ব্রাউজারের কুৎসিত `confirm()` পপআপ দুই জায়গায় বদলে সুন্দর বক্স। Cancel-এ ডিফল্ট ফোকাস (ভুলে Enter চাপলে কিছু মুছবে না); Esc চাপলে শুধু বক্স বন্ধ হয়, নিচের টিম/নোটিশ মোডাল নয়। অ্যাপের স্ক্রিনে এখন কোথাও `window.confirm` বা `alert` আসে না (শুধু `services/exportService.js`-এর মরা placeholder-এ `alert` আছে, ওগুলো কোথাও ডাকা হয় না)।
- **কর্মী রিপোর্টের ভুল (e180bc2):** Employee Report-এ From/To বদলানো যেত, কিন্তু হিসাব হতো শুধু মূল রানডাউনের তারিখ-পরিধির জন্য লোড হওয়া ডাটা থেকে — অন্য মাস/সপ্তাহ বাছলে সংখ্যা নীরবে ভুল/অসম্পূর্ণ আসত। এখন রিপোর্ট নিজের তারিখের জন্য নিজে কনটেন্ট আনে (সর্বোচ্চ ৪০০ দিনের shorts ধরা হয়)। KPI ও My Work এখনও মূল রানডাউনের পরিধির ডাটা ব্যবহার করে (ওদের তারিখ বদলানোর আলাদা উপায় নেই, তাই ঠিক আছে)।
- **N34 যাচাই:** `fetchRows`-এর "সব Draft/Dropped" ও "অতীতের অপ্রকাশিত" কোয়েরি দুটো রানডাউন, Parking Zone, Bin, KPI, My Work কোনোটার জন্য দরকার নেই (Parking/Bin তিনটা অন্য কোয়েরি থেকেই পূর্ণ হয়)। একমাত্র পার্শ্বপ্রভাব: পুরনো তারিখের কনটেন্টের নোটিফিকেশনে চাপলে "Change the date range" বার্তা। ডাটাবেস ছোট (~৯৪৪ kB) বলে লাভ এখন কম; পরে করা হবে।
- **নতুন লিনাক্স পিসি (১৯ অক্টোবর):** প্রজেক্ট `~/Documents/newswave-app`; Antigravity IDE বসানো; Node 22; `git pull` করে `3100301` পর্যন্ত আনা হয়েছে, `npm run build` সফল। `.env.local` এই পিসিতে নেই (কোড বদল, বিল্ড, কমিটের জন্য লাগে না; শুধু লোকালে `npm run dev` চালাতে লাগে)। লিনাক্সে ডিফ সেভ: `git diff --output="$HOME/nXX.diff" <ফাইল>`। পুশে ইউজারনেম `thesudiptasaha` ও পাসওয়ার্ডের জায়গায় টোকেন; পাসওয়ার্ড লাইন কখনও চ্যাটে নয়।
- **মালিকের পরীক্ষা (১৯ অক্টোবর):** ConfirmDialog ও Employee Report পরীক্ষা শেষ, ঠিক আছে।

## ২০ অক্টোবর ২০২৬ (N37)
- **N37-A (1876cdf):** মরা কোড পরিষ্কার — `ExportButtons.js` মোছা, `exportService.js` থেকে তিন `alert` placeholder মোছা (আসল `downloadUserReport` আছে, টিম মোডালে ব্যবহার হয়), `app/page.js`-এর তিনটা ও `Drawer.js`-এর একটা অব্যবহৃত import-লাইন মোছা।
- **N37-B / N34 (1d2c1cb):** `fetchRows` এখন ৫টা কোয়েরি চালায় (আগে ৭টা)। KPI-র "Past due" সংখ্যা বদলায়নি, কারণ KPI মোডাল শুধু বাছা তারিখ-পরিধির কনটেন্ট (`visible`) পায়। মালিক লাইভে রানডাউন, Parking Zone, Bin ও Hold/Drop পরীক্ষা করেছেন, ঠিক আছে।
- **বাকি অব্যবহৃত import:** `app/page.js`, `Drawer.js`, `Modals.js`, `NoticeModal.js`-এ আরও অনেক অব্যবহৃত import ও ভেরিয়েবল আছে (eslint `no-unused-vars` ধরে)। আলাদা পরিষ্কার-কাজ। `services/storageService.js` ও `services/fileUploadProvider.js` এখন কেউ ব্যবহার করে না (আপলোড ফিচার বন্ধ); মুছবে কিনা পরে সিদ্ধান্ত।
- **documents বাকেটের সিদ্ধান্ত (২০ অক্টোবর):** আপলোড ফিচার বন্ধ, তাই বাকেট private ও signed link এখন দরকার নেই। ছোট কাজ বাকি (ঐচ্ছিক): Supabase Storage-এ `documents` বাকেটের পুরনো ফাইল দেখা, অকাজের হলে মুছে `nw_documents_insert_active` নীতি বাদ দেওয়া।
- **N38 ও N39 (লঞ্চের আগের রাত):** অ্যাপে আগে কোনো error পাতা, 404 পাতা ও favicon ছিল না; তিনটাই যোগ হয়েছে (নতুন ফাইল, চলতি কোডে হাত পড়েনি)। favicon এখন লাল বর্গ (`#eb3026`) ও মাঝে সাদা W।
- **লঞ্চ (২১ অক্টোবর, দুপুর ১২টা):** পেশাদার তবে অবাণিজ্যিক লঞ্চ (তাই Vercel Hobby চলবে)। লঞ্চের আগের রাতে কোড বন্ধ (code freeze); শেষ কোড কমিট `caccd8a`। লঞ্চের আগের তালিকা: হাতে JSON ব্যাকআপ, রাতের ব্যাকআপ workflow সবুজ কিনা, Vercel শেষ ডিপ্লয় সবুজ কিনা, নতুন সদস্যের সাইনআপ/আমন্ত্রণ ও Supabase ইমেইল সেটিং। লঞ্চের পরে রিপো Private করা হবে; তখন Claude-এর GitHub অ্যাক্সেস আবার যুক্ত করতে হবে।
- **নাম বদল (২১ অক্টোবর, লঞ্চের আগের রাত):** Vercel প্রজেক্ট `wavedesk`, ঠিকানা `https://wavedesk-manager.vercel.app`; Supabase প্রজেক্টের নাম `wavedesk` (API URL ও key অপরিবর্তিত); GitHub অ্যাকাউন্ট `thesudiptasaha` (আগে `thesudiptasaha-art`) ও রিপো `thesudiptasaha/WaveDesk` (আগে `newswave-app`; পুরনো ঠিকানা GitHub নিজে নতুনটায় পাঠিয়ে দেয়, তবে চিরকাল নয়)। উবুন্টু পিসির স্থানীয় ফোল্ডার এখনও `~/Documents/newswave-app` (ফোল্ডারের নাম বদলানো জরুরি নয়); সেখানে `git remote set-url origin https://github.com/thesudiptasaha/WaveDesk.git` দিতে হয়।
- **N41 নোটিশ বাটন হেডারে (7e3837f):** আগে Notification-এর ঘণ্টা ছিল হেডারে আর স্টেশন নোটিশ বাটন ছিল ফুটারে (দুটোতেই ঘণ্টা আইকন, দূরে দূরে)। এখন নোটিশ বাটন হেডারে ঘণ্টার ঠিক আগে, নিজস্ব ক্লিপবোর্ড আইকনসহ; ছোট পর্দায় শুধু আইকন। দুটোর কাজ আলাদা তাই একত্র করা হয়নি: Notification ব্যক্তিগত (আমার কাজ/ঘটনা), নোটিশ বোর্ড পুরো স্টেশনের ঘোষণা। মালিক লাইভে পরীক্ষা করেছেন, ঠিক আছে।

## পদ ও অ্যাক্সেস পরিকল্পনা (২১ অক্টোবর ২০২৬, সিদ্ধান্ত)
- **সমস্যা:** টিম পর্দায় একই গ্রিডে ২০টা টগল মেশানো — ৮টা আসল অ্যাক্সেস আর ১২টা আসলে পদ। নামের ধরন মেলে না ("Can be Cameraman", "Visual Effects", "Edit script"), একই পদ জায়গাভেদে আলাদা নামে (Uploader/Publisher, Research & Script/Can Write & Submit)। Idea ও Publisher-এর নিজস্ব টিক নেই।
- **সিদ্ধান্ত:** চার স্তর — Authority, Designation, Roles, Access (বিস্তারিত ও নামের তালিকা `docs/open-tasks.md`-এর "পদ ও অ্যাক্সেস পুনর্গঠন" লাইনে)। সব পদ ব্যক্তির নামে (Writer, Camera Operator, VFX Artist...), Access ক্রিয়া+বিষয় (Write & Edit Scripts, Review Videos...)।
- **ধাপ:** (ক) SQL — `team_members`-এ `can_idea`, `can_publish` যোগ ও ভরা; (খ) রিপোতে SQL-এর রেকর্ড-ফাইল; (গ) কেন্দ্রীয় পদ-তালিকা, নাম এক করা; (ঘ) টিম পর্দা Roles/Access দুই ভাগে; (ঙ) ড্রয়ারে Idea ও Publisher নতুন টিক ব্যবহার করবে; (চ) প্রোফাইলে নিজের Roles/Access শুধু দেখা; (ছ) ডক। প্রতিটা ধাপ আলাদা কমিট। পরে (লঞ্চের পরে): মালিকের "Add role", নতুন পদ (Graphic Designer, Sound Designer, Motion Graphics Artist, Voice-over Artist, Reporter), Designation টেমপ্লেট। Copy Editor আপাতত দরকার নেই (মালিকের সিদ্ধান্ত)।
- **নিরাপত্তা:** টিম টেবিলের অনুমতি বদল শুধু ওনার ও ম্যানেজার (ডাটাবেস গার্ড আগে থেকেই); সাধারণ সদস্য নিজের শুধু নাম, ছবি ও designation বদলাতে পারেন।
- **ভবিষ্যৎ কাঠামো (Django-র সময়):** সব পদ একটা JSON তালিকায় রাখলে নতুন পদে আর SQL লাগবে না।

## ২১–২২ অক্টোবর ২০২৬ (লঞ্চের পরে: টিমের তথ্য ও ডাকনাম)
- **লঞ্চ:** ২১ অক্টোবর ২০২৬-এ অ্যাপ চালু হয়েছে।
- **নতুন তথ্য (N44–N48):** `team_members`-এ `employee_id`, `phone`, `whatsapp` (সবই ঐচ্ছিক)। Employee ID শুধু ওনার ও ম্যানেজার বদলাতে পারেন (ম্যানেজারের নিজেরটা ওনার); ফোন ও WhatsApp সদস্য নিজেও বদলাতে পারেন। ডাটাবেস গার্ড `guard_team_members` সেই অনুযায়ী বদলানো (`sql/2026-10-21_team_contact_fields.sql`)। সদস্য যোগের ফর্ম, টিম প্যানেল ও প্রোফাইলে ঘর যোগ হয়েছে। ফুটারে "Directory" বাটন: সব সদস্য দেখতে পান (শুধু দেখা), খোঁজা যায়, ফোনে চাপলে কল ও WhatsApp লিংক খোলে।
- **ডাকনাম (N49–N52):** `nickname` — ইংরেজি অক্ষরে এক শব্দ, ১–২০ অক্ষর, সংগঠনে ইউনিক (বড়-ছোট হাতের অক্ষর এক ধরা হয়) (`sql/2026-10-22_team_nickname.sql`)। নিজের প্রোফাইল ও টিম প্যানেলে লেখা যায়। রানডাউনের চিপ, ড্রপডাউন, ড্রয়ারের ক্রেডিট তালিকা ও হেডারে ডাকনাম দেখায়; না থাকলে পুরো নাম (আগের "নামের প্রথম শব্দ" নিয়ম বাদ)। সংরক্ষিত মান সবসময় পুরো নাম, তাই পুরনো কনটেন্ট ও হিস্ট্রি অক্ষত। টিম প্যানেল, ডিরেক্টরি, রিপোর্ট, হিস্ট্রি ও নোটিশে পুরো নাম থাকে। ডাটাবেসের ত্রুটি এখন "This nickname is already taken" ধরনের সহজ বার্তা হয়ে আসে।
- **একই সময়ের SQL:** `can_idea`, `can_publish` (`sql/2026-10-21_team_idea_publish_roles.sql`) ডাটাবেসে আছে, অ্যাপ এখনো ব্যবহার করে না (পদ পুনর্গঠনের ধাপ গ-তে ব্যবহার হবে)।
- **ফাঁক বন্ধ (N54, ২২ অক্টোবর):** `guard_team_members`-এ সাধারণ সদস্য এখন নিজের পদের ১৪টা টিকও (`can_write` থেকে `can_live_audio`, সাথে `can_idea`, `can_publish`) বদলাতে পারেন না; লাইভে পরীক্ষিত (`sql/2026-10-22_guard_role_ticks.sql`)।

## ২২ অক্টোবর ২০২৬ (পদ ও অ্যাক্সেস পুনর্গঠন সম্পন্ন)
- **কী হলো:** টিম প্যানেলের ২০টা মেশানো টগল এখন দুই ভাগ — ১৬টা Roles (কে কোন কাজ করেন; ক্রেডিট তালিকায় নাম আসে) ও ৮টা Access (কে কী করতে পারেন)। সব নাম ব্যক্তির পদ বা ক্রিয়া+বিষয়। ডাটাবেসের কলামও একই নামে (`role_…` ও `can_…`)।
- **অ্যাপের কোড (শাখা `roles-rename`, মেইনে ফাস্ট-ফরওয়ার্ড মার্জ, শেষ কোড কমিট b8be752):** R1 কেন্দ্রীয় তালিকা (`lib/core.js`), R2 ড্রয়ারের ক্রেডিট, R3 মডাল ও StaffAssignSelect, R4 `app/page.js` ও এক্সপোর্ট, R5 টিম প্যানেল দুই ভাগে, R6 প্রোফাইলে নিজের Roles/Access (শুধু দেখা)।
- **ডাটাবেস (এক রাতে, এক লেনদেনে; `sql/2026-10-22_roles_access_rename.sql`):** `team_members`-এর ২১টা কলামের নাম বদল ও নতুন `role_graphic_designer`, `role_voice_over_artist`; `contents`-এ `publisher`→`published_by`, `uploader`→`publisher`, `idea_by`→`concept_creator`, `camera_person`→`camera_operator`, `vfx`→`motion_graphics_designer`, `video_switcher`→`live_video_switcher`, `live_audio`→`live_audio_mixer`, নতুন `graphic_designer`, `voice_over_artist`; চার ফাংশন (guard_team_members, guard_contents_update, cascade_member_rename, notify_content_update) নতুন নামে। আগাম যাচাই ও পরের যাচাই-কোয়েরি পাস; আর কোনো ফাংশন, policy বা view-তে পুরনো নাম নেই।
- **নোটিফিকেশনের লেখা (`sql/2026-10-22_notify_status_message.sql`):** স্ট্যাটাস বদলের বার্তা এখন "<নাম> moved <কনটেন্ট> from <পুরনো ধাপ> to <নতুন ধাপ>"। আগের "(by …)" দেখে মনে হতো ওই ব্যক্তি এডিটর অ্যাসাইন করেছেন।
- **লাইভ পরীক্ষা:** টিম প্যানেল, Role সেভ, ড্রয়ারের ক্রেডিট, প্রোফাইল ও নোটিফিকেশন ঠিক কাজ করেছে।
- **ডক্স:** `schema-reference.md` ও `schema-snapshot.md` নতুন নামে (N58, N59)।
- **বাকি:** সদস্যদের Roles টিক ঠিক করা (Publisher আগের uploader থেকে, Concept Creator আগের Idea-র ভিত্তিতে ভরা হয়েছিল); "সহজ করার তালিকা" (`docs/open-tasks.md`)।

## ২৫ অক্টোবর ২০২৬ (N92)
- **টেলিপ্রম্পটার ফুল-উইডথ ও অটো ফুলস্ক্রিন (N92):**
  - ডিফল্টে স্ক্রিপ্ট টেক্সট পুরো স্ক্রিনের প্রস্থ জুড়ে (`w-full px-6 sm:px-14`)। প্রম্পটার টেক্সট/স্ক্রোলারে ক্লিকে মাঝারি/সংকীর্ণ প্রস্থ (`max-w-4xl px-8`) ও ফুল-উইডথে টগল (বর্তমান সেশনের জন্য, লোকালস্টোরেজে সংরক্ষণ নয়)।
  - Drawer-এর "Script Play" বোতামে ক্লিক করলে স্বয়ংক্রিয়ভাবে ব্রাউজার ফুলস্ক্রিন (`requestFullscreen`) চালু হয় (ইউজার অ্যাকশন হ্যান্ডলারে সরাসরি কল)।
  - ফুলস্ক্রিন থেকে ব্রাউজারের Esc চেপে বের হলে `fullscreenchange` শুনে ড্রয়ারে ফিরে আসে (`onClose`)।
  - যেকোনো পথে বন্ধ হলে (Esc, Close বাটন, আনমাউন্ট) সক্রিয় ফুলস্ক্রিন থাকলে তবেই নিরাপদে `exitFullscreen` করে ও লিসেনার পরিষ্কার করে। Fullscreen API ব্যর্থ হলে ফিক্সড ওভারলে স্বয়ংক্রিয়ভাবে সক্রিয় থাকে।
  - বিদ্যমান কন্ট্রোল, গতি, ফন্ট সাইজ, মিরর ও wake lock অপরিবর্তিত।
- **Script Play বোতাম ড্রয়ারের স্ক্রিপ্ট টেক্সটের উপরে (N92):**
  - Drawer.js-এ "Script Play" বোতাম স্ক্রিপ্ট বক্সের নিচে থেকে স্ক্রিপ্ট টেক্সটের উপরে স্থানান্তরিত; শর্ত (`isFeatureEnabled('teleprompter') && text.trim()`) অপরিবর্তিত।
- **PC-তে ড্রয়ার ওয়াইড ও ২-কলাম লেআউট (N92):**
  - ড্রয়ার `<aside>`-এর সর্বোচ্চ প্রস্থ PC-তে (lg: ১০২৪px+) বাড়িয়ে `lg:w-[94vw] lg:max-w-[1600px]` করা হয়েছে। ফোন ও ট্যাবলেটে পূর্বের `max-w-[580px]` বহাল।
  - বড় পর্দায় ফিল্ডগুলোর দৃষ্টিসুবিধা বজায় রাখতে Editorial, Packaging ও QC ট্যাবে ২-কলামের সুবিন্যস্ত গ্রিড লেআউট এবং Script ট্যাবে `max-w-5xl mx-auto` কনটেইনার যুক্ত করা হয়েছে। অনুমতি, ফিল্ড, বোতাম ও লজিক সম্পূর্ণ অক্ষত।
  - লাইট ও ডার্ক দুই থিমেই থিম সিএসএস ক্লাস সামঞ্জস্যপূর্ণ।

## ২৫ অক্টোবর ২০২৬ (N96)
- **ড্রয়ার পুনর্গঠন ও স্ক্রিপ্ট একীকরণ (২৫ অক্টোবর ২০২৬, N96):** ড্রয়ারের প্রতিটি ট্যাবে PC-তে স্থায়ী বাম "Details" প্যানেল (`lg:w-[470px]`; Channel, Scheduled publish, Slug, Title, Thumbnail text, Archive shelf ID, Target platforms; পারমিশন অপরিবর্তিত) এবং ফোনে উপরে টগলযোগ্য "Details" বার (Editorial-এ ডিফল্ট খোলা, অন্য ট্যাবে বন্ধ); আলাদা Script ট্যাব বাদ দিয়ে Editorial ট্যাবের ডানপাশে স্ক্রিপ্ট অন্তর্ভুক্ত (রিডিং ভিউ ও এডিটর, শব্দ গণনা, অন-এয়ার সময়, Copy Script, Lock/Unlock Script এবং টেলিপ্রম্পটার খোলার জন্য সবুজ গ্লোয়িং "Play Script" বোতাম, স্ক্রিপ্ট খালি থাকলে নিষ্ক্রিয়); ড্রয়ারের ট্যাব এখন ৪টি: Editorial, Production, Packaging, QC & Audit।

## ২৫ অক্টোবর ২০২৬ (N98)
- **Packaging ট্যাব Publish নামে পরিবর্তন ও রিডিজাইন (২৫ অক্টোবর ২০২৬, N98):** ড্রয়ারের Packaging ট্যাবের নাম বদলে "Publish" করা হয়েছে (অভ্যন্তরীণ tab id 'packaging' অপরিবর্তিত); ডান পাশের কনটেন্ট এলাকা একক কলামে সাজানো: Publisher (Production ট্যাবের Publishing কার্ডের সাথে সমন্বিত CreditSelect, PC-তে অর্ধেক প্রস্থে), Post caption (৬ লাইন), SEO keywords/tags (৬ লাইন), Hashtags (৪ লাইন), প্রতিটির সাথে ক্যারেক্টার/ট্যাগ/হ্যাশট্যাগ কাউন্টার ও Copy বাটন (কপি সফল হলে ১ সেকেন্ড "Copied" টিক দেখায়, রিড-অনলি অবস্থাতেও কার্যকর), প্রতি প্ল্যাটফর্মের Published Links (স্মার্টফোনে ১ কলাম, sm ও উপরে ২ কলাম), এবং ডিভাইডারের নিচে অপরিবর্তিত Short Content সেকশন (শর্টস তালিকা ও add-short ফর্ম লজিক অক্ষত)।

## ২৫ অক্টোবর ২০২৬ (N100)
- **ড্রয়ারের ফুটার একক সারিতে পুনর্বিন্যাস (২৫ অক্টোবর ২০২৬, N100):** ড্রয়ারের ফুটার এখন এক সারির (ONE row)। PC-তে এটি ডিভাইডার লাইন থেকে শুরু হয় (স্থায়ী Details প্যানেলের নিচে খালি স্পেসার থাকে): বাঁ পাশে "Next step" লেবেল ও মূল অ্যাকশন বাটনসমূহ (Resume ও Restore সহ); একেবারে ডান পাশে Hold, Drop ও Delete permanently। Download/Copy script বাটন আর ফুটারে নেই (Editorial ট্যাবে Copy Script বিদ্যমান)। পারমিশনের অভাবে Delete, Hold ও Drop লুকিয়ে না গিয়ে তালা আইকনসহ ধূসর (লকড) অবস্থায় দৃশ্যমান থাকে (Published, Dropped ও On Hold কনটেন্টের ক্ষেত্রে Hold ও Drop প্রযোজ্য নয় বলে থাকে না)। ফোনে ফুটার দুই সারিতে বিভক্ত: উপরে Next step ও মূল বাটনসমূহ, নিচে ডানে Hold, Drop ও Delete।

## ২৫ অক্টোবর ২০২৬ (N102)
- **Presenter তালিকার নিয়ম ও New Content ফর্মে পারমিশন লক (২৫ অক্টোবর ২০২৬, N102):** প্রতিটি Presenter তালিকায় (ড্রয়ারের Production ট্যাব, রানডাউন লিস্ট ও কার্ডের ইনলাইন পিকার, New Content ফর্ম এবং Bulk add টেবিল) এখন কেবল সক্রিয় সদস্য যাদের "Presenter" পদ টিক দেওয়া (`role_presenter`) রয়েছে, এবং সক্রিয় Owner ও Manager-রা উপস্থিত থাকেন; পূর্বে অ্যাসাইন করা কোনো প্রেজেন্টার যদি পরবর্তীতে যোগ্যতা হারান তবে সংশ্লিষ্ট কনটেন্টে তার নাম দৃশ্যমান থাকে। এই একক নিয়মটি `lib/core.js`-এর `presenterMembers` হেলপারে বাস্তবায়ন করা হয়েছে। New Content ফর্মে "Assign Presenter" (`can_assign_presenter`) পারমিশন না থাকলে Presenter ফিল্ডটি লকড (তালা আইকন ও ডিসেবলড) থাকে এবং ফর্মে কোনো ডিফল্ট নাম বসে না (খালি থাকে)।

## ২৬ অক্টোবর ২০২৬ (N104)
- **ড্রপডাউন ও ডার্ক থিম সিলেক্ট টেক্সট ফিক্স (২৬ অক্টোবর ২০২৬, N104):** ডার্ক থিমে ড্রপডাউন অপশনের টেক্সট অদৃশ্য হওয়ার সমস্যা সমাধানে `app/layout.js`-এ গ্লোবাল সিএসএস যুক্ত (ডার্ক থিমে background `#121215`, text `#f4f4f5` ও `color-scheme: dark`; লাইট থিমে background `#ffffff`, text `#1c1917` ও `color-scheme: light`)। সমস্ত ড্রপডাউনে অভিন্ন লুক দিতে `components/ui/Shared.js`-এর `SelectBox` কম্পোনেন্ট ব্যবহার: ড্রয়ারের `CreditSelect`, Bulk add টেবিলের ৫টি ড্রপডাউন (Channel, Content type, Writer, Presenter, Video Editor) এবং Notice priority এখন `SelectBox` ব্যবহার করে। তালিকায় না থাকলেও বর্তমান মান অপশন হিসেবে বজায় থাকে যাতে অপসারিত সদস্যও দৃশ্যমান থাকে। `StaffAssignSelect.js` ও `app/page.js`-এর ৩টি সিলেক্ট অপরিবর্তিত।

## ২৬ অক্টোবর ২০২৬ (N106)
- **স্ক্রিপ্ট প্রিন্টেড পেপার লুক ও script_saved_at ট্রিগার (২৬ অক্টোবর ২০২৬, N106):** ড্রয়ারের Editorial ট্যাবে স্ক্রিপ্টটি (রিডিং ভিউ ও এডিটর উভয়েই) একটি শেয়ার্ড "printed paper" ব্লকে (`.script-paper`, সিএসএস `app/layout.js`-এ) উপস্থাপিত। ডার্ক ও লাইট উভয় থিমেই পেপার সর্বদা হালকা রঙে থাকে (ডার্ক থিমে `#f6f1e4`, লাইট থিমে `#fffefa`) এবং টেক্সট ডার্ক ইংক `#1c1814`। পেপারের শীর্ষে থাকে অভিন্ন হেডার: "WAVEDESK · SCRIPT" ও চ্যানেল নামসহ আপারকেস লেটার-স্পেসড মাস্টহেড (নিচে ডাবল রুল), বড় সেরিফ টাইটেল (ডেস্কটপে ২৮px, ফোনে ২২px), এবং চিকন দাগ দিয়ে ঘেরা বাইলাইন যাতে রয়েছে "লেখক" (টিম তালিকায় থাকলে ডাকনাম, অন্যথায় পুরো নাম), "তারিখ" (`contents.script_saved_at` বাংলা ফরম্যাটে, এশিয়া/ঢাকা টাইমজোন অনুযায়ী যেমন "২৬ অক্টোবর ২০২৬") এবং "আইডি" (`row.content_uid`)। ড্রয়ারের উপরের টুলবার (Play Script, Lock, Copy, Edit এবং এডিটের সময় Cancel / Save script) এবং পেপারের নিচের Cancel / Save script বোতাম অক্ষত। এডিটর (`ScriptEditor.js` ও ফলব্যাক textarea) পেপারের নিজস্ব ট্র্যান্সপারেন্ট বক্সে গাঢ় ইংক টেক্সট, ডার্ক ক্যারেট, ধূসর প্লেসহোল্ডার এবং পেপারে স্পষ্ট দৃশ্যমান ফরম্যাটিং টুলবার প্রদর্শন করে (ন্যূনতম উচ্চতা ৩২০px)।
- **ডাটাবেস ও ট্রিগার (`sql/2026-10-26_script_saved_at.sql`):** `contents.script_saved_at` কলাম (timestamptz) যুক্ত এবং `trg_contents_script_saved_at` ট্রিগার দ্বারা স্ক্রিপ্ট পরিবর্তন হলে স্বয়ংক্রিয়ভাবে সংরক্ষিত সময় বসে (অ্যাপ কখনো এটি সরাসরি লেখে না); বিদ্যমান স্ক্রিপ্টগুলোর ক্ষেত্রে কনটেন্ট তৈরির সময়কাল (`created_at`) দিয়ে ব্যাকফিল করা হয়েছে।

## ২৬ অক্টোবর ২০২৬ (N108)
- **প্রোডাকশন ট্যাবে স্টাফ ফটো টাইলস ও ২-কলাম লেআউট (২৬ অক্টোবর ২০২৬, N108):** ড্রয়ারের Production ট্যাবে "Staff assignment" অংশটি সম্পূর্ণ পুনর্গঠিত: সদস্যরা এখন গোল ফটো টাইল আকারে দৃশ্যমান (`Avatar` কম্পোনেন্ট দিয়ে ছবি বা ইনিশিয়াল, ডাকনাম এবং ছোট রোলের নাম; খালি স্লটে ড্যাশড বৃত্তের ভেতর "+" ও নিচে "Assign" এবং রোলের নাম)। প্রতিটি টাইলের ওপর স্বচ্ছ নেটিভ `<select>` বসানো হয়েছে, ফলে টাইলে ক্লিকেই ওএস পিকার খোলে (মোবাইলেও কার্যকর); হোভার করলে সদস্যের পুরো নাম ও পদবি (designation) দেখা যায়। পারমিশন না থাকলে টাইলটি আবছা (dimmed) দেখায় এবং ছোট তালা আইকন থাকে (কোনো পিকার খোলে না)।
- **গ্রুপ ও ২-কলাম লেআউট:** ১০২৪px বা তদূর্ধ্ব পর্দায় গ্রুপ কার্ডগুলো ২-কলামে বসে (`lg:columns-2 gap-4`, বাঁ কলামে Idea + Post-Production এবং ডান কলামে Production Crew + Publishing); নিচে ১ কলাম। Presenter-কে Idea থেকে Production Crew-তে স্থানান্তর করা হয়েছে:
  - **Idea & Script:** Concept Creator ও Research & Script Writer (২টি টাইল)।
  - **Production Crew:** Producer, Presenter, Camera Operator, Teleprompter Operator, Light Designer, Sound Recordist, Voice Over Artist (৭টি টাইল)।
  - **Post-Production, Publishing ও Live Crew:** পূর্বের ফিল্ড অক্ষত।
  - পারমিশন নিয়ম অপরিবর্তিত: Presenter পরিবর্তন করতে `can_assign_presenter` অনুমতি প্রযোজ্য; ড্রপডাউনে সংশ্লিষ্ট রোলের টিকধারী সদস্য এবং ওনার ও ম্যানেজাররা থাকেন (Presenter-এ `presenterMembers`)।

## ২৬ অক্টোবর ২০২৬ (N110)
- **রানডাউন পিসি লিস্ট ভিউ কমপ্যাক্ট ও স্টাফ ফটো টাইলস (২৬ অক্টোবর ২০২৬, N110):** পিসির Rundown List view টেবিলটি (`hidden md:block`) আরও স্লিম ও কমপ্যাক্ট করা হয়েছে যাতে ১৩৬৬×৭৬৮ রেজোলিউশনের ল্যাপটপে অনুভূমিক স্ক্রলিং ছাড়াই সুন্দরভাবে ধরে (টেবিলের ন্যূনতম প্রস্থ ১১০০px):
  - **চ্যানেল হেডার ব্যান্ড:** চ্যানেল হেডার সারিগুলো এখন পাতলা অ্যাকসেন্ট ব্যান্ড (~৩৪px উচ্চতা, `py-1.5` সেল প্যাডিং), যা ফোনের List view-এর মতো একই `chan-band` ও `chan-band-count` সিএসএস ক্লাস ব্যবহার করে (ডার্ক ও লাইট থিমে সঠিক রঙ); চ্যানেলের নাম বাঁ পাশে, এক্সপ্যান্ড/কোলাপ্স তীরচিহ্ন এবং ডানে কাউন্ট পিল; আগের দুটি ফেডিং দাগ বাদ দেওয়া হয়েছে; ক্লিকে কোলাপ্স/এক্সপ্যান্ড আচরণ অক্ষত; শেষ সারি ও পরবর্তী ব্যান্ডের মাঝে ~৬px ফাঁকা জায়গা বজায় রাখা হয়েছে।
  - **কমপ্যাক্ট কনটেন্ট সারি:** সারিগুলোর উচ্চতা কমিয়ে সাধারণ কনটেন্টে প্রায় ৭০px করা হয়েছে (সেলগুলোতে `py-1.5` প্যাডিং); বাঁ পাশের স্ট্যাটাস স্ট্রাইপ, Time + StatusBadge, TypeBox, বোল্ড আপারকেস স্লাগ নেম (১৮px থেকে ১৭px করা হয়েছে), ShortNote এবং Action বাটন অক্ষত; সারিতে ক্লিকে ড্রয়ার ওপেন হয়।
  - **স্টাফ অ্যাসাইনমেন্ট ফটো টাইলস:** `components/ui/StaffAssignSelect.js`-এ নতুন `StaffCell` লেআউট `"tiles"` যোগ করা হয়েছে (শুধু এই পিসি লিস্ট ভিউতে ব্যবহৃত): পাশাপাশি তিনটি ফটো টাইল (Script Writer, Presenter এবং LIVE কনটেন্ট ছাড়া Video Editor); প্রতিটি টাইল প্রায় ৮৪px প্রশস্ত; বৃত্তাকার ছবি (`Avatar` h-9 w-9 বা ইনিশিয়াল), ডাকনাম (সাদা, ১২px সেমিবোল্ড ট্রাঙ্কেট), নিচে ছোট আপারকেস গ্রে রোল নেম (SCRIPT WRITER, PRESENTER, VIDEO EDITOR)। ফাঁকা স্লটে ড্যাশড বৃত্তের ভেতর "+" এবং "Assign"; পারমিশন না থাকলে আবছা ড্যাশড বৃত্তে "—" এবং "Not assigned" (ক্লিকযোগ্য নয়)।
  - **ক্লিকে সিলেক্ট ড্রপডাউন ও হোভার:** টাইলে হোভার করলে পুরো নাম ও পদবি ("Full Name (Designation)") দেখা যায় (ফাঁকা এডিটেবল স্লটে "Assign <role>"); টাইলে ক্লিক করলে পুরো টাইলের উপর থাকা স্বচ্ছ নেটিভ `<select>` ড্রপডাউন খোলে (`stopPropagation` থাকায় ড্রয়ার খোলে না); পূর্বের সব পারমিশন রুলস এবং অপশন তালিকা অক্ষত; কিবোর্ড ফোকাসে টাইলের চারপাশে দৃশ্যমান রিং বসে।
  - **অপরিবর্তিত অংশ:** কার্ড ভিউ, ফোন ভিউ (List/Cards), PhoneCard/RundownCards.js, ড্রয়ার ও পার্কিং জোন টেবিল অপরিবর্তিত রাখা হয়েছে।

## ২৬ অক্টোবর ২০২৬ (N112)
- **ড্রয়ারের ল্যাপটপ কমপ্যাক্ট লেআউট ও লাল গোল ক্লোজ বাটন (২৬ অক্টোবর ২০২৬, N112):**
  - **কমপ্যাক্ট হেডার:** ড্রয়ারের হেডার আরও স্লিম করা হয়েছে (উচ্চতা ল্যাপটপে ~১০৫px, আগে ~১৬৫px; প্যাডিং `px-4 sm:px-5 lg:px-6 pb-0 pt-3`): শীর্ষ লাইনে টাইপ ব্যাজ, স্ট্যাটাস ব্যাজ, স্ক্রিপ্ট ডিউরেশন ব্যাজ (যদি থাকে), এবং কনটেন্ট আইডি (বাঁ পাশে) এবং সেভ স্ট্যাটাস টেক্সট + ক্লোজ বাটন (ডান পাশে); দ্বিতীয় লাইনে স্লাগ নেম (ল্যাপটপে ২২px, আগে ২৪px) এবং একই লাইনে এর ঠিক পরেই ধূসর টেক্সটে চ্যানেল ও শিডিউলড সময় ("Channel · Date Time"); পাবলিশড-লিংক চিপস ল্যাপটপে ট্যাব সারির ডান পাশে বসে (ফোনে ট্যাবের উপরে `mt-1.5` দিয়ে আলাদা লাইনে); ট্যাব সারি ঠিক নিচে `mt-1.5` মার্জিনে এবং ট্যাব বাটনগুলোতে `py-2` প্যাডিং।
  - **লাল গোল ক্লোজ বাটন:** সব স্ক্রিন সাইজে ড্রয়ারের ক্লোজ বাটনটি এখন একটি লাল বৃত্তাকার বোতাম (`h-8 w-8 rounded-full bg-red-500/15 text-red-300 ring-1 ring-red-400/30 transition hover:bg-red-500 hover:text-white`, ভেতরে X আইকন, `drawer-close-btn` ক্লাস); লাইট থিমে মেরুন টিন্ট ওভাররাইড (`app/layout.js`-এর `lightCss`-এ `background-color: rgba(128, 44, 44, 0.12)`, `#822929`, হোভারে `#802c2c` ও সাদা টেক্সট)।
  - **স্লিম Details প্যানেল ও ফুটার (ল্যাপটপ ১০২৪px+):** বাম পাশের ফিক্সড Details প্যানেলের প্রস্থ ল্যাপটপে ৪৪০px করা হয়েছে (`lg:w-[440px]`, আগে ৪৭০px), প্যাডিং `px-5 py-4`; `app/layout.js`-এ ১০২৪px+ এর জন্য স্কোপড সিএসএস ক্লাস `.details-compact` যোগ করা হয়েছে যাতে ইনপুট ও সিলেক্ট বক্সের উচ্চতা ~৩৪px (`py-1.5`, টেক্সট ১৩px), লেবেল ১০.৫px (ইনপুটের সাথে ৪px গ্যাপ), সেকশন গ্যাপ `gap-2.5` ও `space-y-3`, এবং টার্গেট প্ল্যাটফর্ম চিপস ছোট (`px-2.5 py-1 text-[11.5px] lg:gap-1.5`) হয়; ফলে ১৩৬৬×৭৬৮ রেজোলিউশনে চারটি ট্যাবেই কোনো স্ক্রলিং ছাড়া সম্পূর্ণ Details প্যানেল দেখা যায় (মালিকের টেস্টে নিশ্চিত হবে)। ফুটারের উচ্চতা ল্যাপটপে কমানো হয়েছে (`py-2`, বাটনগুলোর উচ্চতা ~৩৪px, ক্লাস `drawer-footer-compact`, টার্গেট উচ্চতা ~৪৮px); ফুটারের বাঁ পাশের খালি স্পেসার Details প্যানেলের সাথে সামঞ্জস্য রেখে ৪৪০px করা হয়েছে। ফোনে কোলেপসিবল বার ও ফুটারের ২-সারি লেআউট অপরিবর্তিত।

## ২৮ অক্টোবর ২০২৬ (N114)
- **ড্রয়ার হেডার: বড় কনটেন্ট আইডি ও Copy ID বোতাম (২৮ অক্টোবর ২০২৬, N114):**
  - **স্লাগ লাইনে বড় কনটেন্ট আইডি:** ব্যাজ সারির ছোট ধূসর কনটেন্ট আইডি বাদ দেওয়া হয়েছে। কনটেন্ট আইডি এখন স্লাগ লাইনের একেবারে ডান প্রান্তে (`flex-grow` স্পেসার ও `lg:ml-6`) বড় হরফে বসে (`font-mono font-extrabold text-[14px] sm:text-[15px] lg:text-[19px] text-zinc-200 shrink-0 whitespace-nowrap`, ল্যাপটপে ১৯px, ডার্ক থিমে হালকা ধূসর/সাদা এবং লাইট থিমে `#3d372f` ডার্ক টেক্সট; ল্যাপটপে কোনো ট্রাঙ্কেশন হয় না)।
  - **Copy ID বোতাম:** আইডির ঠিক পরেই একটি ছোট রাউন্ডেড পিল বোতাম (`type="button"`, `aria-label="Copy content ID"`, `text-[11px]`, কপি আইকন ও "Copy ID" টেক্সট); ক্লিকে শুধু `row.content_uid` কপি হয় এবং বোতামটির লেবেল প্রায় ২ সেকেন্ডের (১.৮ সে.) জন্য "Copied!"-এ পরিবর্তিত হয়ে আবার ফিরে আসে; ড্রয়ার বন্ধ হলে বা রো পরিবর্তিত হলে টাইমার ক্লিনআপ হয়। `row.content_uid` খালি থাকলে আইডি বা বোতাম প্রদর্শিত হয় না।
  - **ফোনে লেআউট (below lg):** ফোনে স্লাগ লাইনের নিচে আইডি ও Copy ID বোতাম বাঁ-প্রান্ত ঘেঁষে নিজস্ব আলাদা লাইনে (`w-full`, ১৪px) বসে। স্লাগ ট্রাঙ্কেশন অক্ষত থাকে এবং হেডারের উচ্চতা বৃদ্ধি পায় না।

## ২৮ অক্টোবর ২০২৬ (N115)
- **ড্রয়ার ডিটেইলস প্যানেল: লম্বা স্ক্রিনে স্বাভাবিক, শুধু খাটো ল্যাপটপে কমপ্যাক্ট (২৮ অক্টোবর ২০২৬, N115):**
  - **স্বাভাবিক ডিফল্ট লেআউট (লম্বা ডেস্কটপ):** ড্রয়ারের বাঁ পাশের ফিক্সড Details প্যানেলটি ডিফল্টে স্বাভাবিক ও খোলামেলা (প্রস্থ ৪৭০px, প্যাডিং `1.5rem` / `px-6 py-6`, সেকশন ও গ্রিড গ্যাপ ১৬px / `gap-4`, প্ল্যাটফর্ম চিপস `px-3 py-1.5 text-[12px]` এবং কন্টেইনার গ্যাপ ৮px / `gap-2`, ইনপুট ও লেবেল সাইজ স্বাভাবিক)।
  - **খাটো ল্যাপটপ স্ক্রিনে কমপ্যাক্ট (`@media (min-width: 1024px) and (max-height: 850px)`):** স্ক্রিন কমপক্ষে ১০২৪px প্রশস্ত এবং সর্বোচ্চ ৮৫০px উঁচু হলে (যেমন ১৩৬৬×৭৬৮ রেজোলিউশনের ল্যাপটপ) `app/layout.js`-এর সিএসএস মিডিয়া কোয়েরি সক্রিয় হয়: Details প্যানেলের প্রস্থ ৪৪০px ও প্যাডিং `1rem 1.25rem` (`px-5 py-4`); `.details-compact` ক্লাসে `display: flex; flex-direction: column; gap: 12px` ও চাইল্ড মার্জিন রিসেট; সেকশন ও গ্রিড গ্যাপ ১০px; ইনপুট/সিলেক্ট উচ্চতা ৩৪px (টেক্সট ১৩px); লেবেল ১০.৫px; প্ল্যাটফর্ম চিপস ছোট (`padding: 4px 10px`, ফন্ট ১১.৫px, কন্টেইনার গ্যাপ ৬px)। ফলে ছোট ল্যাপটপে সব ফিল্ড সুন্দরভাবে ধরে। ১৯২০×১০৮০ বা তার চেয়ে লম্বা স্ক্রিনে এই নিয়ম প্রযোজ্য হয় না এবং প্যানেলটি পূর্বেকার মতো খোলামেলা থাকে।
  - **ফুটার স্পেসার সামঞ্জস্য:** `app/layout.js`-এ `.drawer-left-col` এবং `.drawer-left-spacer` ক্লাসের মাধ্যমে ফুটারের বাঁ পাশের খালি স্পেসারটির প্রস্থ সর্বদা Details প্যানেলের সাথে হুবহু সমান রাখা হয় (লম্বা স্ক্রিনে ৪৭০px, খাটো স্ক্রিনে ৪৪০px), ফলে উভয় স্ক্রিন সাইজেই খাড়া ডিভাইডার লাইনটি নিখুঁতভাবে মেলে।

## ২৮ অক্টোবর ২০২৬ (N116)
- **ড্রপ করা প্রকাশিত কনটেন্ট: "Published, later removed" ও রিস্টোর (২৮ অক্টোবর ২০২৬, N116):**
  - **প্রকাশিত কনটেন্ট ড্রপ করার সুবিধা:** Published স্ট্যাটাসের কনটেন্ট এখন ড্রপ করা যাবে, শুধুমাত্র Manager এবং Owner রোলের সদস্যরা এই পদক্ষেপ নিতে পারবেন। এর জন্য কারণ (reason) উল্লেখ করা বাধ্যতামূলক (মোডাল টাইটেল: "Drop published content?", ব্যাখ্যা: "This was already published. It stays on the rundown, shown in grey as Published, later removed, and the reason you write is saved in the Activity log.", নিশ্চিতকরণ বোতাম "Drop it")। Published কনটেন্টের ক্ষেত্রে Hold অপশনটি যথারীতি অনুপলব্ধ থাকবে।
  - **স্ট্যাটাস ব্যাজ ও লেবেল:** ড্রপ করার পর কনটেন্টটি রানডাউনে ধূসর রঙে থাকে এবং স্ট্যাটাস চিপের টেক্সট সর্বত্র "Published, later removed" হিসেবে প্রদর্শিত হয় (PC rundown list, PC cards, Phone list, Phone cards, Parking zone table, Drawer header)। `components/ui/Badges.js`-এর `StatusBadge`-এ ঐচ্ছিক `removed` প্রপ যোগ করা হয়েছে এবং `lib/core.js`-এর সাহায্যকারী ফাংশন `isRemovedPublished(row)` (`row.status === 'Dropped' && !!(row.published_at || row.went_live_at)`) দ্বারা এটি নিয়ন্ত্রিত হয়।
  - **পুনরুদ্ধার (Restore) ও মূল টাইমস্ট্যাম্প সংরক্ষণ:** `isRemovedPublished(row)` সত্য হলে Restore বোতাম চাপলে কনটেন্টটি Draft-এর বদলে সরাসরি Published স্ট্যাটাসে ফেরত যায় এবং এর মূল `published_at`, `published_by` ও `went_live_at` টাইমস্ট্যাম্প অপরিবর্তিত থাকে (পুনরায় পাবলিশের সময়কাল ওভাররাইট হয় না)।
  - **ড্রয়ার QC ও অডিট:** ড্রয়ারের QC & Audit ট্যাবে ড্রপ করার কারণ সম্বলিত বক্সটির শিরোনাম "Dropped"-এর পরিবর্তে "Removed after publishing" হিসেবে প্রদর্শিত হয়। কোনো ডাটাবেস পরিবর্তন প্রয়োজন হয়নি।

## ২৮ অক্টোবর ২০২৬ (N117)
- **A4 ফরম্যাটে স্ক্রিপ্ট প্রিন্ট (২৮ অক্টোবর ২০২৬, N117):**
  - **প্রিন্ট বোতাম (Editorial ট্যাব):** স্ক্রিপ্ট ট্যাবের টুলবারে (Play Script, Lock, Copy Script-এর পাশে) নতুন "Print" বোতাম যোগ করা হয়েছে (স্টাইল `btnGhost`)। সংরক্ষিত স্ক্রিপ্ট না থাকলে বা স্ক্রিপ্ট ফাঁকা হলে এটি নিষ্ক্রিয় ও ধূসর থাকে (`title="No script to print"`)। স্ক্রিপ্ট এডিটিং চলাকালীনও এটি নিষ্ক্রিয় থাকে (`title="Print saved script only"`), যাতে শুধু সংরক্ষিত স্ক্রিপ্টই প্রিন্ট হয়। স্ক্রিপ্ট দেখতে পারেন এমন যে কেউ অতিরিক্ত কোনো অনুমতি ছাড়াই এটি ব্যবহার করতে পারেন।
  - **A4 প্রিন্ট শীট ও পোর্টাল (`ScriptPrintSheet`):** প্রিন্ট চাপলে `printing=true` স্টেট সেট হয় এবং `document.body`-তে `createPortal`-এর মাধ্যমে `#script-print-root` যুক্ত হয় (শুধু প্রিন্টের সময়ই এটি DOM-এ রেন্ডার হয়; স্ক্রিনে `@media screen` দিয়ে এটি লুকানো থাকে)। `requestAnimationFrame`-এর পর `window.print()` কল করা হয় এবং `window.afterprint` ইভেন্টে স্টেট রিসেট ও লিসেনার পরিষ্কার হয়। একাধিকবার প্রিন্ট ডায়ালগ ওঠা রোধে `printedRef` গার্ড ও `onAfterPrintRef` ব্যবহার করা হয়েছে।
  - **পৃষ্ঠা ১ (স্ক্রিপ্ট):** উপরে মাস্টহেড রো বাঁ দিকে "WAVEDESK · SCRIPT" এবং ডান দিকে চ্যানেলের নাম ও নিচে ডাবল রুল; বড় বোল্ড সেরিফ ফন্টে শিরোনাম; পাতলা রুলে বাইলাইন: লেখক (ডাকনাম বা পুরো নাম), তারিখ (এশিয়া/ঢাকা সময় অনুযায়ী বাংলায় `script_saved_at`), এবং কনটেন্ট আইডি; এরপর এডিটর পেপারের হুবহু একই বাংলা সেরিফ ফন্টে জাস্টিফাইড বডি টেক্সট (বোল্ড, আন্ডারলাইন ও হাইলাইট অক্ষত)। কোনো ফুটার বা পৃষ্ঠা নম্বর নেই।
  - **পৃষ্ঠা ২ (স্ক্রিপ্ট সম্পর্কিত তথ্য):** নতুন পৃষ্ঠায় শুরু (`break-before: page`), মাস্টহেড "WAVEDESK · SCRIPT INFORMATION" ও ডান দিকে কনটেন্ট আইডি, শিরোনাম, এবং ছোট আপারক্লেস শিরোনাম ও পাতলা রুলের দুই কলামের টেবিল: Details (স্লাগ, শিরোনাম, থাম্বনেইল হুক, ধরন ও স্ট্যাটাস [ড্রপ করা প্রকাশিত হলে "Published, later removed"], চ্যানেল, নির্ধারিত সময়, প্ল্যাটফর্মসমূহ, আর্কাইভ শেলফ আইডি, স্ক্রিপ্ট সেভ তারিখ/সময় ও পরিসংখ্যান), Staff (নির্ধারিত ক্রমে অ্যাসাইন করা কর্মীদের ডাকনাম/পুরো নাম), Activity Log (সবশেষটি আগে, তারিখ-সময়, ভূমিকা সহ ব্যক্তি ও কী ঘটেছে), এবং Revisions & Notes (থাকলে)। সাদা কাগজ ও কালো কালিতে প্রিন্ট হয়।

## ২৯ অক্টোবর ২০২৬ (N118)
- **নতুন কনটেন্ট আইডি ফরম্যাট (২৯ অক্টোবর ২০২৬, N118):** New content ID look: IDs are WAVECON-YYYYMMDD_XXXX (creation day, Asia/Dhaka, daily counter from 0001, never reused, existing contents converted once on 29 Oct 2026); shorts are <content ID>-short_0001; folder icon before the ID in the drawer header and on the printed script; the storage folder is named exactly the content ID.

## ২৯ অক্টোবর ২০২৬ (N121)
- **চারটি নতুন ক্রু রোল ও একক উৎস রোল তালিকা (২৯ অক্টোবর ২০২৬, N121):**
  - **চারটি নতুন পদ ও ডাটাবেস কলাম (`sql/2026-10-29_new_crew_roles.sql`):** চার নতুন পদ যোগ: Production Manager, Set Designer, Makeup Artist, Data Wrangler (সবগুলো Production Crew গ্রুপে; `team_members`-এ `role_production_manager`, `role_set_designer`, `role_makeup_artist`, `role_data_wrangler` বুলিয়ান কলাম এবং `contents`-এ `production_manager`, `set_designer`, `makeup_artist`, `data_wrangler` টেক্সট কলাম; রেকর্ড: `sql/2026-10-29_new_crew_roles.sql`)। এখন মোট ২১টি রোল।
  - **একক উৎস `ROLE_LIST` (`lib/core.js`):** `lib/core.js`-এর `ROLE_LIST` এখন সমস্ত রোলের একক উৎস। প্রতিটি এন্ট্রিতে `key`, `label`, `field`, টিম মোডালের জন্য `group` এবং ড্রয়ারের জন্য `drawerGroup` (idea, crew, post, publish, live) সংজ্ঞায়িত। সাহায্যকারী ফাংশন `rolesInDrawerGroup(groupId)` এক্সপোর্ট করা হয়েছে।
  - **ড্রয়ার ও অন্যান্য উপাদান:** ড্রয়ারের `STAFF_GROUPS` এখন `ROLE_LIST` থেকে ডাইনামিকভাবে তৈরি হয়; Production Crew কার্ডে ক্রমানুসারে ১১টি টাইল দেখা যায়; `HIDE_BY_TYPE.PACKAGE`-এ খালি থাকলে ক্রুর ৮টি ফিল্ডই লুকানো থাকে; স্ক্রিপ্ট প্রিন্ট শীট (`ScriptPrint.js`), রানডাউন সার্চ ফিল্টার, Excel এক্সপোর্ট (প্রতি রোলের জন্য আলাদা কলাম), ইউজার রিপোর্ট এবং ডেমো ডেটা সবই `ROLE_LIST` থেকে চালিত।
  - **ডাটাবেস গার্ড ও নোটিফিকেশন:** `guard_team_members` (সদস্যরা নিজেদের নতুন টিক বদলাতে পারবেন না), `cascade_member_rename` (নাম বদলালে নতুন ৪টি কলামেও নাম হালনাগাদ) এবং `notify_content_insert` ও `notify_content_update` (২১টি ক্রেডিট কলামে যুক্ত ব্যক্তিরা স্ট্যাটাস ও অ্যাসাইনমেন্ট নোটিফিকেশন পান)-এ নতুন কলামগুলো অন্তর্ভুক্ত করা হয়েছে।

## ২৯ অক্টোবর ২০২৬ (N119)
- **নোটিফিকেশন নিয়ম ও সাউন্ড আপডেট (২৯ অক্টোবর ২০২৬, N119):**
  - **সংযুক্ত ব্যক্তিদের জন্য নোটিফিকেশন (`sql/2026-10-29_notify_connected_only.sql`):** স্ট্যাটাস বদলের নোটিফিকেশন এখন শুধুমাত্র সেই কনটেন্টে যুক্ত কর্মীদের কাছে যায় — সব ১৭টি ক্রেডিট কলামে (writer, presenter, video editor, camera operator, concept creator, producer, publisher, motion graphics designer, graphic designer, voice over artist, colorist, light designer, sound recordist, teleprompter operator, audio mixer, live video switcher, live audio mixer) নাম থাকা সক্রিয় সদস্যরা। এছাড়া বিশেষ ধাপে সংশ্লিষ্টরা পান: Script Submitted, Video Review ও Ready to Publish ধাপে Owner ও Manager; Script Submitted ধাপে can_approve_scripts পারমিশনধারীরা; এবং Video Review ধাপে can_review_videos পারমিশনধারীরা। যিনি নিজে পরিবর্তন করেছেন তিনি কোনো নোটিফিকেশন পান না। নতুন কাউকে যেকোনো ক্রেডিটে অ্যাসাইন করলে তিনি "You were assigned as <role> on <label>" নোটিফিকেশন পান (তৈরি ও আপডেট উভয় ক্ষেত্রেই)। স্টেশন নোটিশ অপরিবর্তিত (সবার জন্য)।
  - **উন্নত নোটিফিকেশন সাউন্ড ও কন্ট্রোল (`utils/notifySound.js`, `NotificationBell`):** চাইম সাউন্ড আরও স্পষ্ট ও লাউডার (৮৮০ Hz ও ৬৬০ Hz-এর দুই-নোট "ডিং-ডং", সাইন ও ট্রায়াঙ্গেল ওয়েভের মিশ্রণ, পিক গেইন ০.৩৫)। ড্রপডাউন হেডারে স্পিকার আইকন বোতাম দিয়ে সাউন্ড অন/অফ টগল করা যায় (ব্রাউজারের `localStorage`-এ `wd-sound-enabled` কী হিসেবে সংরক্ষিত)। নিচে একটি "Test sound" বোতাম যোগ করা হয়েছে; ব্রাউজার অডিও ব্লক করলে ৪ সেকেন্ডের জন্য নির্দেশনামূলক বার্তা দেখায় ("Your browser blocked the sound. Click anywhere on the page and try again.")। সাউন্ড বন্ধ থাকলে বেল আইকনের কোণে একটি ক্ষুদ্র (১০px) মিউটেড স্পিকার আইকন দেখা যায়। ব্রাউজার অডিও সাসপেন্ড করলে ক্লিক, কি-প্রেস, ট্যাব ফোকাস বা ভিজিবিলিটি পরিবর্তনের সাথে সাথে অডিও কনটেক্সট নিজে থেকেই রিজ্যুম হয়।

## ২৯ অক্টোবর ২০২৬ (N122)
- **ড্রয়ারের ৫টি ট্যাব ও নতুন Credits ট্যাব (২৯ অক্টোবর ২০২৬, N122):**
  - **ট্যাবের ক্রম ও বিন্যাস:** ড্রয়ারের হেডারে এখন ৫টি ট্যাব: Editorial, Production, Publish (অভ্যন্তরীণ id `packaging`), QC & Audit, Credits (সবার শেষে)। বাঁয়ের Details কলাম আগের মতোই প্রতিটি ট্যাবে উন্মুক্ত ও দৃশ্যমান থাকে।
  - **সিঙ্গেল গ্রুপ কার্ড ও ভিজিবিলিটি হেলপার (`components/ui/Drawer.js`):** একক গ্রুপ কার্ডকে `StaffGroupCard({ group, row, actor, team, patch, className })` কম্পোনেন্টে আলাদা করা হয়েছে। `HIDE_BY_TYPE` এবং `LIVE` ক্রু প্রদর্শনের নিয়মাবলী একক সাহায্যকারী ফাংশন `visibleFieldsFor(group, row)`-এ স্থানান্তর করা হয়েছে, যা দৃশ্যমান ফিল্ডের তালিকা রিটার্ন করে।
  - **`StaffAssignment` রিফ্যাক্টরিং:** `StaffAssignment` এখন `groups` (গ্রুপ আইডির অ্যারে, ডিফল্ট সব গ্রুপ) এবং ঐচ্ছিক `title` প্রপ গ্রহণ করে। Production ট্যাবে শুধু `<StaffAssignment groups={['crew']} ... />` (কার্ড টাইটেল "Production Crew") প্রদর্শিত হয়।
  - **Publish ট্যাবে ফাইল লিংক স্থানান্তর:** Production ট্যাব থেকে "Files & links" বাদ দেওয়া হয়েছে এবং Publish ট্যাবে Publisher ড্রপডাউনের ঠিক নিচে "File links" সেকশনে ৩টি `LinkRow` (Raw footage, Project file, Master export) যোগ করা হয়েছে, সাথে ড্রাইভ ফোল্ডারের নাম কনটেন্ট আইডির মতো হওয়ার হিন্ট।
  - **নতুন Credits ট্যাব (`CreditsTab`):** উপরে সম্পূর্ণ প্রস্থে Production Crew গ্রুপ কার্ড; নিচে দুই কলামের গ্রিড (`grid grid-cols-1 lg:grid-cols-2 gap-4 items-start`): বাঁ কলামে Idea & Script, Publishing, Live Crew (নিয়ম অনুযায়ী শুধু লাইভ কনটেন্টে); ডান কলামে Post-Production এবং নতুন "Credit line" কার্ড।
  - **Credit line কার্ড:** ছোট শিরোনাম "Credit line", "Copy credits" বোতাম (`copyText` হেলপার, ১৮০০ms চেকমার্কসহ 'Copied!', কেউ ক্রেডিটেড না থাকলে বোতাম নিষ্ক্রিয়); রিড-অনলি টেক্সট এরিয়া (`readOnly`, `rows={4}`, `select-all`), যাতে `ROLE_LIST` ক্রমানুসারে অ্যাসাইন করা রোলের নাম "Label: Full name" ফরম্যাটে " · " (U+00B7) দিয়ে যুক্ত থাকে (কেউ না থাকলে ধূসর ইটালেকে "No one is credited yet."); নিচে হিন্ট "Everyone who worked on this content, in one place." এবং ট্যাবের নিচে ফুটনোট। কোনো ডাটাবেস পরিবর্তন নেই।

## ২৯ অক্টোবর ২০২৬ (N123)
- **প্রোডাকশন ক্রু রুলস, Start/Finish Shoot রুলস ও Shoot কার্ড (২৯ অক্টোবর ২০২৬, N123):**
  - **ডাটাবেস মাইগ্রেশন (`sql/2026-10-29_production_rules.sql`):** contents টেবিলে ৫টি নতুন কলাম যোগ: `shoot_started_at` (timestamptz), `shoot_finished_at` (timestamptz), `production_notes` (text), `files_delivered_at` (timestamptz), `files_delivered_by` (text)।
  - **ডাটাবেস ট্রিগার (`contents_guard_update_production`, `contents_production_rules` ফাংশন):**
    - Start Shoot / Finish Shoot শুধু Manager/Owner, Producer, Production Manager, Camera Operator বা নির্ধারিত ক্যামেরা অপারেটর করতে পারেন।
    - Start Shoot চাপলে `shoot_started_at = now()`, `shoot_finished_at = null` বসে; এবং ক্যামেরা অপারেটর টিকধারী সদস্য চাপলে স্বয়ংক্রিয়ভাবে `camera_operator` হিসেবে বসে যায় (আগেরজন নোটিফিকেশন পান এবং অডিট লগে "Auto-assigned on Start Shoot" যুক্ত হয়)। Finish Shoot চাপলে `shoot_finished_at = now()` বসে।
    - প্রোডাকশন ক্রুর ১০টি পদ (`production_manager`, `producer`, `set_designer`, `camera_operator`, `teleprompter_operator`, `light_designer`, `sound_recordist`, `data_wrangler`, `makeup_artist`, `voice_over_artist`) শুধু Manager/Owner/Producer/Production Manager বদলাতে পারেন; অন্যরা কেবল নিজের পদে ফাঁকা ঘরে নিজেকে বসাতে বা সরাতে পারেন।
    - হাতে শুটের সময় বদলানো শুধু Manager/Owner/Producer/Production Manager/Camera Operator পারেন।
    - Files delivered একবারই টিক দেওয়া যায় (ক্যামেরা অপারেটর, ডেটা র্যাংলার, প্রযোজক, প্রোডাকশন ম্যানেজার বা ম্যানেজার দিতে পারেন; এডিটরকে নোটিফিকেশন যায়) এবং শুধু ম্যানেজার আনডু করতে পারেন (এর স্ক্রিন ও Production notes পরবর্তী ধাপে আসবে)।
    - `guard_contents_update` থেকে `camera_operator` সরানো হয়েছে; `notify_content_update`-এ `nw.bypass_guard` থাকলে নোটিফিকেশন বাদ যায় (সদস্য রিনেমে নোটিফিকেশন হয় না)।
  - **অ্যাপ ও ড্রয়ার আপডেট:**
    - `lib/core.js`: `PRODUCTION_CREW_FIELDS`, `canAssignProductionCrew`, `canRunShoot`, `canEditShootTimes` এক্সপোর্ট; `getActions`-এ Start/Finish Shoot-এর অনুমতি ও ব্লকড টেক্সট আপডেট; `FIELD_PERM` থেকে `camera_operator` বাদ; `normalizeRow`-এ ৫টি নতুন কলামের ডিফল্ট যুক্ত; `TRACKED_FIELDS`-এ Shoot started ও Shoot finished যোগ।
    - `app/page.js`: `patchRow` প্রতিটি সেভের পর `.select().single()` থেকে আসা রো `normalizeRow` দিয়ে লোকাল স্টেটে মার্জ করে (ডাটাবেসের স্বয়ংক্রিয় পরিবর্তন তাৎক্ষণিক দেখা যায়); `transition`-এ Start/Finish Shoot-এর সময় ও ক্যামেরা অপারেটর হ্যান্ডলিং; Excel এক্সপোর্টে ৫টি নতুন কলাম যুক্ত; `describeValue`-এ পঠনযোগ্য তারিখ ফরম্যাট।
    - `Drawer.js`: `StaffTile`-এ ক্রু রুলস ও সেলফ-অ্যাসাইন/রিমুভ অপশন; Production ট্যাবে ডেসকটপে দুই কলামের লেআউট: বাঁয়ে `StaffAssignment groups={['crew']}` এবং ডানে নতুন `ShootCard` (Started ও Finished ডেট-টাইম ইনপুট, হিসাবকৃত Duration, হিন্ট টেক্সট)।
  - **পরবর্তী কাজ (খোলা):** Files delivered বাটন এবং Production notes স্ক্রিন পরবর্তী টাস্কে আসবে।

## ৩১ অক্টোবর ২০২৬ (N124)
- **Publisher পাহারা ও শেয়ার্ড Publisher টাইল (৩১ অক্টোবর ২০২৬, N124):**
  - **ডাটাবেস মাইগ্রেশন (`sql/2026-10-31_publisher_rule.sql`):** `contents_production_rules` ট্রিগার ফাংশনে `contents.publisher` যুক্ত করা হয়েছে; ফলে ১০টি প্রোডাকশন ক্রু ফিল্ডের মতো Publisher-ও এখন ডাটাবেসে সুরক্ষিত: Manager/Owner/Producer/Production Manager এটি বদলাতে পারেন; `role_publisher` টিকধারী সদস্য কেবল খালি ঘরে নিজেকে বসাতে পারেন বা নিজের নাম সরাতে পারেন; বাকিদের ক্ষেত্রে পরিবর্তন ডাটাবেসে প্রত্যাখ্যাত হয়। পূর্বে যেকোনো সক্রিয় সদস্য নিজেকে Publisher হিসেবে সেট করে Schedule বা Publish করতে পারতেন।
  - **অ্যাপ আপডেট (`lib/core.js`):** `GUARDED_ASSIGN_FIELDS = [...PRODUCTION_CREW_FIELDS, 'publisher']` তৈরি ও এক্সপোর্ট।
  - **ড্রয়ার আপডেট (`components/ui/Drawer.js`):**
    - `StaffTile`-এ `isCrew` গার্ড চেকের জন্য `GUARDED_ASSIGN_FIELDS` ব্যবহার; Publisher-এর জন্য আলাদা লক টুলটিপ: "Only the Producer, Production Manager or a Manager can change the Publisher. If you hold the Publisher role you can put yourself into an empty slot." (ক্রুর ক্ষেত্রে বিদ্যমান টুলটিপ অপরিবর্তিত)।
    - Publish ট্যাবে (`PackagingTab`) শীর্ষের `CreditSelect` ব্লকটি সরিয়ে `w-full lg:w-1/2` র‍্যাপারের ভেতর `<StaffGroupCard group="publish" row={row} actor={actor} team={team} patch={patch} />` যুক্ত করা হয়েছে, যা Credits ট্যাবের একই শেয়ার্ড Publishing কার্ড প্রদর্শন করে (এক জায়গায় বদলালে সবখানে কার্যকর হয়)।
    - অব্যবহৃত `CreditSelect` কম্পোনেন্ট ড্রয়ার থেকে পুরোপুরি মুছে ফেলা হয়েছে।

## ১ নভেম্বর ২০২৬ (N125)
- **Files delivered কার্ড ও Production notes (১ নভেম্বর ২০২৬, N125):**
  - **ড্রয়ারের Production ট্যাবে "Files" কার্ড (`components/ui/Drawer.js`):** Shoot কার্ডের নিচে নতুন `FilesDeliveredCard` যুক্ত। কার্ডের মাথায় "Files" পিল ও বাঁয়ে একসেন্ট বার (ডেলিভারড হলে পান্না সবুজ, নইলে ধূসর)।
  - **ফোল্ডার চিপ:** হলুদ ফোল্ডার আইকন (`Icon name="folder"`), সম্পূর্ণ কনটেন্ট আইডি (মনোস্পেস ও সিলেক্টেবল) এবং `CopyButton` যুক্ত চিপ; নিচে ব্যাখ্যা: "The folder on the drive is named exactly like the content ID." (কনটেন্ট আইডি না থাকলে চিপ লুকানো থাকে)।
  - **Files delivered বোতাম ও পারমিশন:** Shooting ধাপ থেকে শুরু করে Camera Operator, Data Wrangler, Producer, Production Manager বা Manager/Owner-রা এটি টিক দিতে পারেন (`canTickFilesDelivered(actor)` এবং `FILES_DELIVERED_STATUSES` চেক); অননুমোদিত হলে উপযুক্ত কারণসহ বোতাম নিষ্ক্রিয় থাকে। ডাটাবেস নিজে `files_delivered_at = now()` এবং `files_delivered_by` বসায় ও নির্ধারিত এডিটরকে নোটিফিকেশন পাঠায়; ডাবল-ক্লিক এড়াতে রিকোয়েস্ট চলাকালে বোতাম ডিসেবল থাকে।
  - **ডেলিভারড অবস্থা ও Undo:** ডেলিভারি সম্পন্ন হলে সবুজ চেকমার্ক, ডেলিভারিকারীর নাম এবং সময় দেখায়। শুধুমাত্র Manager ও Owner-দের জন্য "Undo" বোতাম থাকে, যা একটি `ModalShell` খুলে কমপক্ষে ৩ অক্ষরের কারণ বাধ্যতামূলক করে; কনফার্ম করলে `files_delivered_at: null` সেভ হয় এবং অডিট লগে `{ kind: 'change', field: 'Files delivered', from: 'Delivered by <name> at <formatStamp>', to: 'Undone', actor: actor.full_name, role: actor.role, time: now, note: <reason> }` সরাসরি যুক্ত হয়।
  - **Production notes:** নিচে ৪ লাইনের `BlurInput` টেক্সট এরিয়া, যা একই ক্রু ও ম্যানেজারদের জন্য সম্পাদনযোগ্য (`canEditProductionNotes(actor)`); অন্যরা রিড-অনলি এবং উপযুক্ত লক হিন্ট দেখতে পান।
  - **অ্যাপ ও অডিট ট্র্যাকিং (`lib/core.js`, `app/page.js`):** `lib/core.js`-এ `canTickFilesDelivered`, `canEditProductionNotes`, `FILES_DELIVERED_STATUSES` এক্সপোর্ট; `TRACKED_FIELDS`-এ `files_delivered_at: 'Files delivered'` এবং `production_notes: 'Production notes'` যুক্ত; `app/page.js`-এর `describeValue`-এ `files_delivered_at` ফরম্যাট করা হয়। কোনো নতুন SQL ফাইলের প্রয়োজন হয়নি (ডাটাবেস রুল আগেই তৈরি ছিল)।

## ১ নভেম্বর ২০২৬ (N126)
- **রানডাউনে কনটেন্ট আইডি বক্স (১ নভেম্বর ২০২৬, N126):**
  - রানডাউনে স্লাগের উপরে, কনটেন্ট-টাইপ বক্সের ঠিক নিচে হলুদ ফোল্ডার আইকনসহ সম্পূর্ণ কনটেন্ট আইডি প্রদর্শনের জন্য একটি দ্বিতীয় বক্স (`IdBox`, `type-box` ক্লাস) যুক্ত করা হয়েছে।
  - এটিতে ক্লিক করলে সারি বা ড্রয়ার না খুলেই ক্লিপবোর্ডে আইডি কপি হয়ে যায় (এক সেকেন্ডের জন্য "Copied" বার্তা দেখায়)।
  - এটি মূল রানডাউন সারি, পার্কিং টেবিল, পার্কিং মোবাইল কার্ড এবং উভয় ফোন কার্ডে (এক্সপ্যান্ডেড ও কমপ্যাক্ট) দৃশ্যমান; কনটেন্টে কোনো আইডি না থাকলে বক্সটি লুকানো থাকে।

## ১ নভেম্বর ২০২৬ (N127)
- **কনটেন্ট আইডি বক্স বড় ও কনটেন্ট-টাইপের ডানে স্থাপন (১ নভেম্বর ২০২৬, N127):**
  - কনটেন্ট আইডি বক্সটি (`IdBox`) আরও বড় এবং সহজে পড়ার উপযোগী করা হয়েছে (স্বাভাবিক সাইজ: ১৩px ফন্ট, ৩×৯px প্যাডিং, বোল্ড, h-4 w-4 ফোল্ডার আইকন; কমপ্যাক্ট: ১১px ফন্ট, ২×৭px প্যাডিং, h-3.5 w-3.5 আইকন; `whitespace-nowrap`)।
  - এটি কনটেন্ট-টাইপ বক্সের নিচে থাকার বদলে একই লাইনে তার ডানপাশে সাজানো হয়েছে (`flex-wrap items-center gap-2` কন্টেইনারে — রানডাউন সারি, পার্কিং টেবিল এবং পার্কিং মোবাইল কার্ডে)।
  - রানডাউন সারির সেলটি প্রশস্ত করা হয়েছে (`max-w-[280px]` থেকে `max-w-[360px]`), যাতে দুটি বক্স সুন্দরভাবে এক লাইনে ধরে।

## ১ নভেম্বর ২০২৬ (N128)
- **Manage মেনুতে বিজ্ঞাপনদাতার তালিকা ও ডেটাবেস টেবিল (১ নভেম্বর ২০২৬, N128):**
  - **Manage মেনুতে "Advertisers" (`app/page.js`):** শুধু Manager ও Owner-দের জন্য Manage মেনু সেকশনে "Add publish platform"-এর পর নতুন মেগাফোন আইকনসহ (`Icon name="megaphone"`) "Advertisers" যুক্ত করা হয়েছে; চাপলে `AdvertisersModal` খোলে; Esc চাপলে মোডাল বন্ধ হয়।
  - **AdvertisersModal (`components/ui/Modals.js`):** শীর্ষে বিজ্ঞাপনদাতা যোগ করার ফর্ম (Name আবশ্যক, Phone ও আন্তর্জাতিক ফরম্যাট হিন্ট, Logo লিংক ও Note ঐচ্ছিক; Name ফাঁকা বা সেভ চলাকালে বাটন নিষ্ক্রিয়; সফল হলে ফর্ম পরিষ্কার); নিচে সক্রিয় ও পরে নিষ্ক্রিয় বিজ্ঞাপনদাতাদের বর্ণানুক্রমিক তালিকা (বোল্ড নাম, মিউটেড ফোন ও নোট, Toggle সুইচ দিয়ে সক্রিয়/নিষ্ক্রিয় করার ব্যবস্থা এবং ইনলাইন এডিট মোড; ড্রপ/ডিলিট অপশন নেই; কেস-ইনসেনসিটিভ ডুপ্লিকেট নাম নিষিদ্ধ; মোবাইলে সব কন্ট্রোল ন্যূনতম ৪৪px)।
  - **ডাটাবেস মাইগ্রেশন (`sql/2026-11-01_advertisers.sql`):** দুটি নতুন টেবিল `advertisers` এবং `content_ads` যুক্ত; RLS পলিসি (advertisers: সক্রিয় সদস্যরা পড়তে পারেন, ম্যানেজাররা লিখতে পারেন; content_ads: সক্রিয় সদস্যরা পড়তে পারেন, ম্যানেজার ও প্রযোজকেরা লিখতে পারেন); হেল্পার ফাংশন `i_am_producer()`; কনটেন্টে বিজ্ঞাপন যুক্ত করার স্ক্রিন পরবর্তী ধাপে আসবে।

## ১ নভেম্বর ২০২৬ (N129)
- **Editorial ট্যাবে Sponsors সেকশন ও রানডাউনে বিজ্ঞাপনদাতা ব্যাজ (১ নভেম্বর ২০২৬, N129):**
  - ড্রয়ারের Editorial ট্যাবে স্ক্রিপ্টের নিচে নতুন "Sponsors" সেকশন যুক্ত করা হয়েছে; Owner, Manager ও Producer-রা যেকোনো স্ট্যাটাসের (Published সহ) কনটেন্টে বিজ্ঞাপন যোগ, ইনলাইন সম্পাদনা ও কনফার্মেশনসহ রিমুভ করতে পারেন; অন্য সকল সক্রিয় সদস্য শুধু দেখতে পারেন (লকড নোট)।
  - বিজ্ঞাপনের ধরনসমূহ: Spoken mention, Intro clip, Outro clip, Logo / DOG, L-shape pop-up, Caption mention, Other; বিজ্ঞাপনের স্ট্যাটাস: Agreed (ধূসর), Added (অ্যাম্বার), Aired (পান্না সবুজ)।
  - রানডাউনে (মূল রানডাউন সারি, উভয় ফোন কার্ড এবং কমপ্যাক্ট ফোন রো) মেগাফোন আইকনসহ বেগুনি রঙের বিজ্ঞাপনদাতা ব্যাজ (`AdBadge`) প্রথম বিজ্ঞাপনদাতার নাম (১৬ অক্ষরে ট্রাঙ্কেট) এবং একাধিক থাকলে "+N" প্রদর্শন করে; মাউস হোভারে ইউনিক সব বিজ্ঞাপনদাতার নাম দেখায়; কোনো বিজ্ঞাপন না থাকলে লুকানো থাকে (পার্কিং জোনে প্রদর্শিত হয় না)।
  - সিস্টেম চালুর সময় `content_ads` লোড হয় এবং রিয়েলটাইম চ্যানেলের মাধ্যমে তাৎক্ষণিকভাবে লাইভ আপডেট হয়।

## ১ নভেম্বর ২০২৬ (N130)
- **লগইনহীন বহিরাগত কর্মী ও ব্যবস্থাপনা মোডাল (১ নভেম্বর ২০২৬, N130):**
  - **Manage মেনুতে "External people" (`app/page.js`):** Owner, Manager, Producer এবং Production Manager-দের জন্য Manage মেনু সেকশনে "External people" যুক্ত করা হয়েছে (নন-ম্যানেজার প্রযোজক ও প্রোডাকশন ম্যানেজাররাও এই মেনু আইটেমটি দেখতে পান); এটি চাপলে `ExternalPeopleModal` খোলে।
  - **ExternalPeopleModal (`components/ui/Modals.js`):** শীর্ষে বহিরাগত কর্মী যোগ করার ফর্ম (Full name, এক শব্দের ইংরেজি Nickname, লাইভ প্রিভিউসহ আন্তর্জাতিক E.164 ফরম্যাটে Phone নম্বর, Designation, Photo link, Note এবং `ROLE_LIST` থেকে কমপক্ষে একটি Skill নির্বাচন আবশ্যক); নিচে বর্ণানুক্রমিকভাবে সক্রিয় ও পরে নিষ্ক্রিয় বহিরাগতদের তালিকা (ইনলাইন সম্পাদনা ও Toggle সুইচে সক্রিয়/নিষ্ক্রিয় করার ব্যবস্থা; কোনো ডিলিট অপশন নেই; মোবাইলে ন্যূনতম ৪৪px টাচ টার্গেট)।
  - **নামের তালিকায় "(External)" লেবেল:** ড্রয়ার, রানডাউন ও মোডালের সমস্ত নামের ড্রপডাউন তালিকায় বহিরাগতদের নামের পাশে "(External)" প্রদর্শিত হয় (`memberOptionLabel`)।
  - **ডিরেক্টরি ও কর্মী রিপোর্ট:** ডিরেক্টরিতে (`DirectoryModal`) মূল টিমের নিচে পৃথক "External" সেকশনে বহিরাগতদের তালিকা এবং কর্মী রিপোর্টে (`EmployeeReportModal`) নামের পাশে ছোট "EXTERNAL" চিপ প্রদর্শিত হয়।
  - **টিম সীমানা:** টিম ব্যবস্থাপনা মোডাল (`TeamModal`), "My Work", লগইন এবং Acting As সুইচারে শুধুমাত্র আসল স্টাফ সদস্যরা (`staffTeam`) অন্তর্ভুক্ত থাকেন; বহিরাগতদের কোনো লগইন বা অ্যাপ অ্যাক্সেস থাকে না।
  - **ডাটাবেস মাইগ্রেশন (`sql/2026-11-01_external_members.sql`):** `team_members` টেবিলে `member_type` ও `external_note` কলাম, `team_members_external_rules` কনস্ট্রেইন্ট, প্রতিষ্ঠানের ভেতর পুরো নামের ইউনিক ইনডেক্স `team_members_name_unique`, `can_manage_externals()` ফাংশন, `team_members_insert_external` ইনসার্ট পলিসি এবং `guard_team_members` ট্রিগার আপডেট।

## ১ নভেম্বর ২০২৬ (N131)
- a shared searchable name picker (PersonPicker) with photo cards replaces the plain name dropdowns in the drawer crew tiles, the rundown rows, New Content and Bulk Schedule; Owner and Manager appear in a role's list only when they hold that role's tick; a person already assigned stays visible as "Currently assigned"; External people carry an EXTERNAL chip; New Content pre-fills Concept Creator and Writer with the signed-in user only when that user holds the matching role tick.

## ১ নভেম্বর ২০২৬ (N132)
- **ড্রয়ারের স্টেপ বার, সবুজ গ্লো ও Post-production ট্যাব (১ নভেম্বর ২০২৬, N132):**
  - **নতুন শেয়ার্ড কম্পোনেন্ট StepBar (`components/ui/StepBar.js`):** ড্রয়ারের ট্যাব নেভিগেশনে নতুন `StepBar` ব্যবহার করা হয়েছে। ড্রয়ারের ট্যাব এখন ৬টি: Editorial, Production, Post-production, Publish, QC & Audit, Credits।
  - **স্বয়ংক্রিয় সবুজ গ্লো (Automatic Green Glow):** সম্পন্ন হওয়া পাইপলাইন ধাপে ট্যাবের টেক্সট ও আন্ডারলাইনে সবুজ গ্লো (`text-emerald-400`, `textShadow`, `boxShadow`) ফুটে ওঠে। এটি সম্পূর্ণ স্বয়ংক্রিয় এবং `lib/core.js`-এর `stepProgress(row)` দ্বারা স্ট্যাটাস, হিস্ট্রি, `shoot_finished_at`, `published_at` ও `went_live_at` থেকে গণনা করা হয়; কেউ হাতে টিক দেয় না।
  - **ধাপের নিয়মাবলী:**
    - **Editorial:** স্ক্রিপ্ট অনুমোদিত হলে (`AFTER_SCRIPT` স্ট্যাটাস)।
    - **Production:** শুট সম্পন্ন হলে (`shoot_finished_at` থাকলে; LIVE-এর জন্য কখনোই নয়; PACKAGE-এর জন্য শুধুমাত্র `shoot_finished_at` থাকলে অথবা এর পরের স্ট্যাটাসে পৌঁছালে)। `Re-Shoot`-এ থাকলে Production-এর গ্লো মুছে যায়।
    - **Post-production:** `Ready to Publish` বা তার পরের ধাপে পৌঁছালে (LIVE-এর জন্য নয়)।
    - **Publish:** `Published` হলে।
    - **QC & Audit** এবং **Credits** কখনোই গ্লো হয় না।
    - **On Hold / Dropped:** অতীতে যেসব ধাপে কনটেন্টটি সত্যি পৌঁছেছিল (`row.history` বিশ্লেষণ করে) সেগুলোর গ্লো বহাল থাকে।
  - **Post-production ট্যাব (`PostProductionTab`):** বাঁ কলামে Editing crew (Lead Editor, Co-Editor, Graphics Designer, Colorist, Sound Designer; `ROLE_LIST`-এর পোস্ট রোল) এবং ডান কলামে রিড-অনলি "Files from Production" কার্ড যা ডেলিভার্ড ড্রাইভ ফোল্ডার চিপ, রেফারেন্স ফাইল লিংক ও প্রোডাকশন নোটস প্রদর্শন করে। এডিটিং টিমের "Received" ও "Problem" বোতামগুলো পরবর্তী কাজের জন্য স্থগিত (এখনও তৈরি হয়নি)।

## ৭ নভেম্বর ২০২৬ (N133)
- **Post-production Received / Problem বোতাম, Production-এ Problem fixed ও ডিফল্ট এডিটিং ক্রু ফিল (৭ নভেম্বর ২০২৬, N133):**
  - **Post-production ট্যাবে Received ও Problem বোতাম (`components/ui/Drawer.js`):** Files delivered সম্পন্ন হলে Post-production ট্যাবের "Files from Production" কার্ডে "Received" (সবুজ) ও "Problem" (লাল টেক্সট) বোতাম দৃশ্যমান হয় (অ্যাসাইন করা Video Editor বা Manager-দের জন্য); Received শুধুমাত্র একটি মার্ক এবং এটি কনটেন্টের স্ট্যাটাস পরিবর্তন করে না; Manager-রা প্রয়োজনে কারণসহ Received Undo করতে পারেন; Problem চাপলে মোডাল খোলে এবং কারণ বাধ্যতামূলক থাকে (সেভ হলে Received মুছে যায় এবং ডেলিভারিকারি, প্রযোজক ও প্রোডাকশন ম্যানেজারকে নোটিফিকেশন পাঠায়; প্রোডাকশন ফিক্স না করা পর্যন্ত অপেক্ষা বার্তা থাকে)।
  - **Production ট্যাবে "Problem fixed" বোতাম:** ফাইলে কোনো সমস্যা রিপোর্ট করা থাকলে Production ট্যাবের Files কার্ডে লাল প্যানেলে সমস্যা ও নোট প্রদর্শিত হয় এবং Production ক্রু বা Manager-দের জন্য "Problem fixed" বোতাম থাকে; ফিক্স মার্ক করলে Video Editor-কে নোটিফিকেশন পাঠায়।
  - **এডিটিং ক্রুর স্বয়ংক্রিয় ডিফল্ট ফিল (Default fill):** নন-LIVE কনটেন্টে Video Editor অ্যাসাইন বা পরিবর্তন হলে ডাটাবেস ট্রিগার স্বয়ংক্রিয়ভাবে ফাঁকা `motion_graphics_designer`, `graphic_designer`, `colorist`, `audio_mixer` স্লটগুলো একই এডিটরের নাম দিয়ে পূরণ করে; পুরনো এডিটরের নাম থাকলে তা নতুন এডিটরে স্থানান্তরিত হয়, তবে একই সেভে হাতে পরিবর্তন করা স্লট অপরিবর্তিত থাকে।
  - **নোটিফিকেশন ফিল্টার:** ডিফল্ট ফিল হওয়া স্লটগুলোর জন্য অতিরিক্ত "assigned as" নোটিফিকেশন পাঠানো বন্ধ রাখা হয়েছে (ট্রানজ্যাকশন সেটিং `nw.post_fill` পড়ে `notify_content_update` সেগুলো বাদ দেয়)।
  - **ডাটাবেস মাইগ্রেশন (`sql/2026-11-07_post_production.sql`):** ৭ নভেম্বর ২০২৬ লাইভে চালিত; ৫টি নতুন কলাম (`files_received_at`, `files_received_by`, `files_problem_at`, `files_problem_by`, `files_problem_note`), ট্রিগার `contents_post_production` ও `notify_content_update` ফাংশন আপডেট।
  - **পরিচিত ফাঁক (Known gap):** নতুন কনটেন্ট তৈরির সময় (যেমন Bulk schedule) শুরুতেই Video Editor বসানো থাকলে এই ডিফল্ট ফিল কার্যকর হয় না (শুধুমাত্র UPDATE-এ কার্যকর)।

## ৭ নভেম্বর ২০২৬ (N134)
- **"Did it go out?" ভিত্তি ও Publisher-এর রিসিডিউল অধিকার (৭ নভেম্বর ২০২৬, N134):**
  - **নিয়মাবলী (Rules):** past due = স্ট্যাটাস `Scheduled` বা `Ready to Publish`, শিডিউল পাবলিশের সময়ের ১০ মিনিট পর (`PUBLISH_CHECK_GRACE_MS`); Assigned Publisher বা Manager ছাড়া অন্য কেউ উত্তর দিতে পারে না।
  - **Answer window (`PublishCheckModal`):** ড্রয়ার ব্যানার থেকে খোলা তিন উত্তরের উইন্ডো:
    1. *Yes, it went out* — বিদ্যমান Publish উইন্ডো খুলে দেয় যাতে পাবলিশ সম্পন্ন করা যায়;
    2. *No, new time* — ভবিষ্যতে নতুন সময় (কমপক্ষে ১ মিনিট পরে) এবং কারণ (কমপক্ষে ৩ অক্ষর) নিয়ে শিডিউল পরিবর্তন করে, এবং Activity Log-এ কারণসহ লিপিবদ্ধ হয়;
    3. *No, a Manager must decide* — কারণসহ ম্যানেজারদের কাছে সিদ্ধান্ত চাওয়া হয় (ম্যানেজারদের নোটিফিকেশন যায় এবং কনটেন্টটি ম্যানেজারের সিদ্ধান্তের অপেক্ষায় থাকে; একবার চাওয়া থাকলে অপশনটি আর দেখায় না)।
  - **ড্রয়ারের ব্যানার (`PublishCheckBanner`):** ড্রয়ারের শীর্ষভাগে লাল ব্যানারে "Did it go out?" এবং Answer বাটন; ম্যানেজার সিদ্ধান্তের অপেক্ষায় থাকলে অ্যাম্বার ব্যানারে বিস্তারিত ও Decide বাটন।
  - **Publisher-এর নিজের কনটেন্ট রিসিডিউল অধিকার:** ডেটাবেস (`guard_contents_update`) এবং ক্লায়েন্ট নিয়মে assigned Publisher নিজের কনটেন্টের `scheduled_publish_time` পরিবর্তন করতে পারেন (সাধারণ `can_reschedule_content` অধিকারপ্রাপ্তদের পাশাপাশি)।
  - **ডাটাবেস মাইগ্রেশন (`sql/2026-11-07_publish_check.sql`):** ৩টি নতুন কলাম (`publish_help_at`, `publish_help_by`, `publish_help_note`), ট্রিগার `contents_publish_check` (ম্যানেজার ডিসিশন রিকোয়েস্ট ও স্ট্যাটাস/সময় বদলালে অটো-ক্লিয়ার) এবং `guard_contents_update`-এ Publisher-এর রিসিডিউল নিয়ম (৭ নভেম্বর ২০২৬ লাইভে চালিত)।
  - **বাকি কাজ (N135):** Assigned Publisher-এর জন্য ফ্ল্যাশিং স্ট্যাটাস পিল এবং রানডাউনের শীর্ষে পিন করা তালিকা (✅ N135-এ সম্পন্ন)।

## ৭ নভেম্বর ২০২৬ (N135)
- **N135 - Did it go out? in the rundown (৭ নভেম্বর ২০২৬):**
  - **রানডাউনে পিন করা সারি (Pinned rows):** যেসব কনটেন্টের পাবলিশ চেক ওপেন রয়েছে (`publishCheckState` null নয়), সেগুলো রানডাউনে তাদের স্ব-স্ব চ্যানেল সেকশনের একদম শুরুতে (সবচেয়ে পুরনো শিডিউল সময় আগে) পিন হয়ে থাকে।
  - **ফিল্টারিং আচরণ:** পিন করা সারিগুলো ডেট রেঞ্জ, সার্চ টেক্সট এবং স্ট্যাটাস ফিল্টার উপেক্ষা করে সবসময় দৃশ্যমান থাকে, তবে চ্যানেল ফিল্টার মেনে চলে (নির্দিষ্ট চ্যানেল ফিল্টারে অন্য চ্যানেলের পিন করা সারিগুলো লুকানো থাকে)।
  - **সম্পূর্ণতা যাচাই:** অসম্পূর্ণ কনটেন্ট (`isComplete` false) কখনও রানডাউনে পিন হয় না, সেগুলো যথারীতি পার্কিং জোনে থাকে।
  - **ফ্ল্যাশিং স্ট্যাটাস পিল (`.pill-alert`):** চেক `unanswered` থাকা অবস্থায় শুধুমাত্র অ্যাসাইন করা Publisher (`row.publisher === actor.full_name`)-এর জন্য স্ট্যাটাস পিল লাল ও নীল বিকল্প গ্লোয়িং অ্যানিমেশনে ফ্ল্যাশ করে; `waiting_manager`-এ বা অন্যদের জন্য এটি ফ্ল্যাশ করে না; লাইট থিমের জন্য ভ্যারিয়েন্ট এবং `prefers-reduced-motion`-এ শান্ত স্ট্যাটিক রিং থাকে।
  - **লেবেল ও অ্যাকশন বাটন:** পিন করা সারিতে স্ট্যাটাস পিলের পাশে "Waiting for answer" (লাল টেক্সট) বা "Waiting for Manager" (অ্যাম্বার টেক্সট) লেবেল থাকে; উত্তর দেওয়ার অধিকার থাকলে (`canAnswerPublishCheckNow`) সরাসরি "Answer" বা "Decide" বাটন থাকে, যাতে ক্লিক করলে বিদ্যমান `PublishCheckModal` খোলে।
  - **চ্যানেল হেডার ও তারিখ প্রদর্শন:** কোনো চ্যানেলে পিন করা কনটেন্ট থাকলে চ্যানেল হেডারে "N to answer" লাল ব্যাজ প্রদর্শিত হয় (চ্যানেল বন্ধ থাকলেও দেখা যায়); বর্তমান নির্বাচিত ডেট রেঞ্জের বাইরের পিন করা সারির সময়ের পাশে ছোট ধূসর রঙে তারিখ (`formatDay`) প্রদর্শিত হয়।
  - **সব ভিউতে একরূপ:** পিসি লিস্ট, পিসি কার্ড, ফোন লিস্ট এবং ফোন কার্ড — সব ভিউতেই একই পিনিং, তারিখ, লেবেল ও অ্যাকশন বহাল।
  - **রিপোর্টিং অক্ষত:** রানডাউনের কাউন্টার (`{visible.length} items`), Excel export এবং KPI modal অপরিবর্তিতভাবে মূল `visible` ব্যবহার করে। এই ধাপে কোনো SQL মাইগ্রেশন নেই।

## ৮ নভেম্বর ২০২৬ (N136)
- **Data fix - role ticks for Owner/Managers (৮ নভেম্বর ২০২৬, N136):**
  - **প্রেক্ষাপট (Why):** ৭ নভেম্বর ২০২৬ (কমিট `d19b7d5`)-এর পর থেকে Owner ও Manager-রা কোনো রোলের ড্রপডাউন তালিকায় শুধুমাত্র তখনই অন্তর্ভুক্ত হন যদি তাদের প্রোফাইলে সংশ্লিষ্ট রোলের টিক (`role_...`) অন থাকে। অতীতে যেহেতু তাদের নাম তালিকায় স্বয়ংক্রিয়ভাবে যোগ হতো, তাই তাদের রোলের টিকগুলো কখনোই সেট করা হয়নি; ফলে প্রেজেন্টার, লেখক, ভয়েস ওভার ইত্যাদির রোল তালিকা থেকে তাদের নাম অদৃশ্য হয়ে গিয়েছিল।
  - **এককালীন ডেটা ফিক্স (What it did):** ৫ জন সক্রিয় Owner/Manager-কে অতীতে যেসব কনটেন্টে ক্রেডিট দেওয়া হয়েছিল, সেগুলোর ভিত্তিতে তাদের অনুপস্থিত ২১টি রোলের টিক সত্য (`true`) করে দেওয়া হয়েছে (রেকর্ড ফাইল: `sql/2026-11-08_backfill_owner_manager_role_ticks.sql`); কোনো টিক `false` করা হয়নি।
  - **ভবিষ্যৎ নিয়ম:** এখন থেকে কোনো নতুন Owner/Manager যোগ করা হলে অথবা এমন কোনো রোলে অ্যাসাইন করতে চাইলে যেটিতে আগে ক্রেডিট ছিল না, টিম ব্যবস্থাপনা থেকে হাতে টিক দিয়ে নিতে হবে (`Team` > সংশ্লিষ্ট সদস্য > `Roles`)।

## ৮ নভেম্বর ২০২৬ (N137)
- **Planning notes added to the repo (৮ নভেম্বর ২০২৬, N137):**
  - **প্ল্যানিং নোটস (`docs/notes/`):** Claude Project-এর ডিজাইন আলোচনার বিভিন্ন প্ল্যানিং নোট (সিদ্ধান্ত, পরিকল্পনা ও ভাবনা) রিপোজিটরির `docs/notes/` ডিরেক্টরিতে সংরক্ষণ করা হয়েছে (README সহ নোট ফাইল)।
  - **ব্যক্তিগত নোট বাদ:** রিপোজিটরিটি পাবলিক হওয়ায় দুটি সংবেদনশীল প্রাইভেট নোট (বিজনেস প্ল্যান ও সিকিউরিটি রিভিউ) উদ্দেশ্যমূলকভাবেই এই ফোল্ডার ও রিপোজিটরিতে রাখা হয়নি।
  - **টাস্ক ট্র্যাকার:** `docs/notes/task-number-tracker.md`-এ বিভিন্ন টাস্ক নম্বরের সাথে সংশ্লিষ্ট কমিটগুলোর ম্যাপিং সংরক্ষিত রয়েছে।

## ৮ নভেম্বর ২০২৬ (N138)
- **Design mockups and handover note added to the repo (৮ নভেম্বর ২০২৬, N138):**
  - **ডিজাইন মকআপ (`docs/design/`):** Claude Design ক্যানভাস "WaveDesk Drawer redesign"-এর ২০টি মকআপ বোর্ড (`*.dc.html`) এবং `canvas.json` একটি বর্ণনামূলক `README.md` সহ রিপোজিটরির `docs/design/`-এ যুক্ত করা হয়েছে (README-তে কোন কোন বোর্ড ইতিমধ্যে তৈরি হয়েছে তা উল্লেখ রয়েছে)।
  - **হ্যান্ডওভার গাইড (`docs/notes/HANDOVER.md`):** একটি নতুন Claude অ্যাকাউন্টের মাধ্যমে কীভাবে প্রকল্পের কাজ অবিলম্বে নির্বিঘ্নে চালিয়ে যাওয়া যাবে (প্রথম প্রম্পট বা বার্তা, স্থায়ী নিয়মাবলী, কাজের প্রক্রিয়া ও কী কী তথ্য রিপোজিটরিতে রাখা হয়নি) তা বিস্তারিত লিপিবদ্ধ করা হয়েছে।
  - **প্রাইভেট নোট অক্ষত:** পাবলিক রিপোজিটরির সুরক্ষার স্বার্থে দুটি সংবেদনশীল প্রাইভেট নোট (বিজনেস প্ল্যান ও সিকিউরিটি রিভিউ) যথারীতি রিপোজিটরির বাইরে রাখা হয়েছে।

## ৮ নভেম্বর ২০২৬ (N139)
- **External crew invite: database part (৮ নভেম্বর ২০২৬, N139):**
  - **ডাটাবেস মাইগ্রেশন (`sql/2026-11-08_bookings.sql`):** বহিরাগত কর্মীদের আমন্ত্রণ জানানোর জন্য `bookings` টেবিল এবং ৪টি সিকিউরিটি ডেফাইনার ফাংশন লাইভে যুক্ত করা হয়েছে।
  - **টেবিল ও নিয়মাবলী:** সরাসরি অ্যাপ থেকে টেবিলে কোনো INSERT/UPDATE নেই; শুধুমাত্র সাইন-ইন করা প্রতিষ্ঠানের সদস্যরা পড়তে পারেন (RLS); শুধুমাত্র sha256 হ্যাশ সংরক্ষিত থাকে এবং আসল সিক্রেট কোড তৈরির সময় একবারই রিটার্ন হয়; আমন্ত্রণ লিংকের মেয়াদ বুকিংয়ের তারিখের রাত ২৩:৫৯ (Asia/Dhaka) পর্যন্ত কার্যকর।
  - **ফাংশনসমূহ:** `create_booking` (Owner, Manager, Producer ও Production Manager-দের জন্য; কনটেন্টে পূর্বে অ্যাসাইন করা সক্রিয় বহিরাগতদের জন্য নতুন লিংক তৈরি করে এবং পূর্বের ওপেন ইনভাইট 'superseded' করে), `revoke_booking` (আমন্ত্রণ প্রত্যাহার), `get_booking_by_token` (পাবলিক `/b/<token>` পেজের জন্য লগইনহীন রিড; শুধুমাত্র Presenter ও Voice Over Artist বুকিংয়ে স্ক্রিপ্ট ও content_uid রিটার্ন করে), এবং `answer_booking` (লগইনহীন উত্তর 'confirmed' বা 'declined'; মেয়াদের মধ্যে বদলানো যায় এবং আমন্ত্রণকারীকে নোটিফিকেশন পাঠায়)।
  - **বাকি কাজ:** অ্যাপ অংশ (ইনভাইট বাটন ও ফর্ম, হোয়াটসঅ্যাপ মেসেজ তৈরি, ক্রেডিট টাইলে স্ট্যাটাস ব্যাজ) এবং পাবলিক `/b/<token>` পেজ তৈরির কাজ বাকি।

## ৮ নভেম্বর ২০২৬ (N140)
- **External crew invite — app part (৮ নভেম্বর ২০২৬, N140/N140b):**
  - **নতুন কম্পোনেন্ট (`components/ui/BookingInvite.js`):** `BookingsContext`, `useContentBookings` (Realtime চ্যানেলসহ), `latestBookingFor`, `BookingBadge`, `InviteModal`, `BookingStatusModal` এবং `buildInviteMessage`।
  - **ড্রয়ার ইন্টিগ্রেশন (`components/ui/Drawer.js`):** StaffTile-এ শুধুমাত্র অ্যাসাইন করা বহিরাগত কর্মী (`isExternal`) এবং যাদের বহিরাগতদের ম্যানেজ করার অনুমতি আছে (`canManageExternals`) তাদের জন্য "Invite" বাটন অথবা স্ট্যাটাস ব্যাজ (Link created / Expired / Confirmed / Declined) প্রদর্শিত হয়।
  - **ইনভাইট ফর্ম ও হোয়াটসঅ্যাপ বার্তা:** Invite বাটনে ক্লিক করলে ফর্ম খোলে (তারিখ ও সময় আবশ্যিক এবং শুরুতে ফাঁকা থাকে, স্থান ও নোট ঐচ্ছিক); `create_booking` RPC কল করে সিক্রেট টোকেন তৈরি হয় এবং এডিটেবল বাংলা বার্তা প্রদর্শিত হয়। এতে Open WhatsApp, Copy message, Copy link এবং Done বোতাম রয়েছে। সিক্রেট কোড শুধুমাত্র মোডালের স্টেটে সংরক্ষিত থাকে এবং মোডাল বন্ধ (X, backdrop, Done, Cancel, Esc বা unmount) হলে সমস্ত স্টেট ও সিক্রেট মুছে যায়।
  - **স্ট্যাটাস মোডাল ও অ্যাকশন:** স্ট্যাটাস ব্যাজে ক্লিকে বিস্তারিত দেখা যায়; এতে Cancel link (`revoke_booking` RPC সহ কনফার্মেশন ডায়ালগ) এবং Invite again বোতাম রয়েছে। Esc চাপলে শুধুমাত্র শীর্ষ মোডাল স্তরটি বন্ধ হয়।
  - **বাকি কাজ:** পাবলিক পেজ `/b/<token>` এখনও তৈরি হয়নি (পরবর্তী ধাপে তৈরি হবে)।

## ৮ নভেম্বর ২০২৬ (N141)
- **Public booking page /b/<token> (৮ নভেম্বর ২০২৬, N141):**
  - **নতুন রাউট (`app/b/[token]/page.js` ও `layout.js`):** লগইনহীন বহিরাগত কর্মীদের জন্য পাবলিক বুকিং পেজ। `layout.js` সার্ভার কম্পোনেন্টে `metadata` যুক্ত (`title: 'WaveDesk'`, `robots: { index: false, follow: false }`, `referrer: 'no-referrer'`)।
  - **ফাংশনালিটি:** `get_booking_by_token` ও `answer_booking` RPC কল করে পরিচালিত। টোকেনের অবস্থা `invalid`, `revoked`, `replaced` বা `expired` হলে শুধুমাত্র সংক্ষিপ্ত শান্ত বাংলা বার্তা প্রদর্শিত হয়।
  - **বুকিং বিবরণ ও উত্তর:** `ok` অবস্থায় ভূমিকা, তারিখ, সময়, স্থান, চ্যানেল, নোট এবং আমন্ত্রণকারীর নাম ও ফোন নম্বর (`tel:` লিংকসহ) প্রদর্শিত হয়। দুটি বড় বোতাম ("✓ আসতে পারব" ও "✗ আসতে পারব না") দ্বারা উত্তরের অবস্থা নিশ্চিত/বাতিল করা যায় এবং লিংকটি মেয়াদের মধ্যে যে কোনো সময় পরিবর্তনযোগ্য।
  - **স্ক্রিপ্ট ও প্রিন্ট ভিউ:** শুধুমাত্র Presenter ও Voice Over Artist বুকিংয়ে স্ক্রিপ্ট স্যানিটাইজ করে স্ক্রলযোগ্য বাক্সে দেখানো হয় এবং সাথে "প্রিন্ট করুন" বোতাম থাকে। প্রিন্ট ভিউতে শুধুমাত্র কনটেন্ট আইডি (`content_uid`) ও স্ক্রিপ্ট প্রদর্শিত হয়। পেজে বা প্রিন্টে কখনোই কনটেন্টের শিরোনাম বা নাম দেখানো হয় না।
  - **ভাষা ও সমাপ্তি:** পেজের দৃশ্যমান সমস্ত টেক্সট বাংলায় (মালিকের সিদ্ধান্ত)। এর মাধ্যমে বহিরাগত কর্মীদের আমন্ত্রণ ফিচারটি সম্পূর্ণ হলো (ডাটাবেস `24baef6`, ড্রয়ার `5493d46`, পাবলিক পেজ)।

## ৯ নভেম্বর ২০২৬ (N142)
- **Script print redesign (N142) (৯ নভেম্বর ২০২৬):** the editorial script print (components/ui/ScriptPrint.js, styles in app/layout.js) no longer has a second page. First page header: left "slug · content ID", right the channel logo (public/logos/the-wave.svg via utils/channelLogo.js; channel name text when no logo); then the big title; then writer on the left and the script saved date on the right. Pages 2+ have no header. Every page has a tiny centered footer in the bottom page margin (CSS @page margin box, Chrome and Edge only): content ID, writer, presenter, producer, page n/total. One shared component ScriptPrintDocument (mode 'full' for the editorial print, mode 'public' for the booking page). The public booking page /b/<token> print was blank because the global print rule hides everything except #script-print-root; it now prints through the same portal and shows only the content ID and the script (footer: ID and page number). Removed: Details, Staff, Activity log and Revisions page. Planned next: N143 auto-tighten line spacing to save a page, N144 page-end separator in the editor.

## ৯ নভেম্বর ২০২৬ (N145)
- **Script print fixes (N145) (৯ নভেম্বর ২০২৬):** restored the double black rule under the header line; the print now waits for the channel logo image to load before opening the print dialog (shared helper waitForPrintImages, used by the editorial print and the booking page print); the logo <img> has an explicit aspect ratio because the SVG only has a viewBox; header text and footer now use the script font (Noto Serif Bengali); footer redesigned: content ID on the left, page counter on the right (পাতা ১/৩), no names.

## ৯ নভেম্বর ২০২৬ (N143/N143b)
- **Print: page measuring + automatic line-spacing fit (N143/N143b) (৯ নভেম্বর ২০২৬):** new utils/printFit.js with measurePrint (renders the same print markup offscreen at 178mm width, waits for fonts, returns pages, header and body height in mm, last-page fill) and pickPrintLineHeight (measures at line-height 2.0 and 1.6; if the tighter value saves at least one page, picks the highest of 1.9/1.8/1.7/1.6 that achieves the smaller page count; otherwise keeps 2.0; font size and paragraph gap never change). Used by the editorial print (ScriptPrintSheet) and by the booking page print. Typography now has a single source (CSS variables --sp-font-size, --sp-line-height, --sp-para-gap and shared rules for #script-print-root and .script-measure-root in app/layout.js). Print effects use refs so a live data refresh cannot leave the print state stuck. Checked in headless Edge: 6 cases (including two boundary cases) all had measured pages equal to real PDF pages. Next: N144, page-end marker in the editor, which will call measurePrint directly.

## ৯ নভেম্বর ২০২৬ (N144)
- **Page-end markers in the script editor (N144) (৯ নভেম্বর ২০২৬):** the drawer script editor (components/ui/ScriptEditor.js) now shows a dashed "পাতা N শেষ" line at the nearest gap between paragraphs where each printed page ends ("(প্রায়)" when the real page end falls inside a paragraph), implemented as ProseMirror widget decorations (never saved, never in getHTML). Below the editor a summary line: "ছাপলে N পাতা · শেষ পাতা X% ভরা", a warning when the last page is under 12% full, and a note when printing will tighten the line spacing; markers and summary use the spacing that will really print. Measuring: measurePrint and pickPrintLineHeight in utils/printFit.js got a withBreaks option that returns the break positions. Debounce 600 ms, stale results ignored. Markers are hidden if the number of blocks in the print HTML differs from the editor's block count. Drawer.js only passes printRow and team.

## পরে করব
- **ফুটার ঠিক করা (মালিকের পর্যবেক্ষণ, ২১ অক্টোবর):** ঠিক কী ভুল তা মালিক স্ক্রিনশটসহ জানাবেন; লঞ্চের পরে।
- **Employee Report (ও অন্য রিপোর্ট) পপ-আপ হিসেবে খোলা (মালিকের পর্যবেক্ষণ):** কোন কোন রিপোর্ট ও কীভাবে তা মালিক জানাবেন; লঞ্চের পরে।
- **নোটিশ ও Notification একত্র করার ধাপ ২ (ঐচ্ছিক):** একটাই ঘণ্টা, ভেতরে দুই ট্যাব; বড় কাজ, আগে N41 ব্যবহার করে দেখে সিদ্ধান্ত।
- ~~মরা `components/ui/ActionButtons.js` সরানো।~~ ✅ আগেই মুছে ফেলা হয়েছে।
- ~~`services/exportService.js`-এর stub `downloadFullSystemBackup`~~ ✅ মুছে ফেলা হয়েছে (1876cdf)।
- Drawer টুলটিপ "Let writers edit…" বদলাবে কিনা — সিদ্ধান্ত।
- `StaffCell` প্রতি সারিতে নামের তালিকা নতুন করে বানায় (ছোট কাজ)।
- DB পরিষ্কার: পুরনো ডুপ্লিকেট কলাম (writer_name, editor_name, script_body, raw_footage_url, presenter, script_locked) ও `team_members_legacy`; `channels.name` গ্লোবাল ইউনিক (N14-এর সময়); (guard-এ skill-flag/নতুন কলামের নিয়ম ✅ N54-এ হয়েছে)।
- **স্ক্রিপ্ট ড্রাফটের গোপনীয়তা:** শেয়ার করা কম্পিউটারে লগআউটের পর আগের জনের ড্রাফট দেখা যেতে পারে — সিদ্ধান্ত।
- `purgeOldDrafts`-এ নষ্ট ড্রাফট লুপের মাঝে মোছা (বিরল); কিছু ফাইলের শুরুতে অদৃশ্য BOM (ক্ষতিহীন)।
- টেলিপ্রম্পটারে বোল্ড/হাইলাইট দেখানো; টেলিপ্রম্পটারে ক্লিকার (প্রেজেন্টেশন রিমোট) সমর্থন (open-tasks ঙ); রিচ এডিটর নতুন কনটেন্ট ফর্মে/লিস্ট/ইটালিক; Tiptap আপগ্রেড আলাদা কাজ।
- Django-তে গেলে স্ক্রিপ্ট HTML সার্ভারে নিরাপদ করতে `nh3`/`bleach` (একই whitelist: p, br, strong, u, mark)।
- Next.js 14.2.15-এ নিরাপত্তা সতর্কতা — আলাদা আপগ্রেড কাজ। (DONE: upgraded to Next 16.4 / React 19.3 in commit 7a5c1a6, 11 Oct)
- Antigravity "Allow" সেটিংস; D2 byproduct নাম, D3 role ticks, N21 level 2, রেভিনিউ ধাপ।
- Vercel Hobby (ফ্রি) প্ল্যান অবাণিজ্যিক কাজের জন্য — শর্ত যাচাই।
