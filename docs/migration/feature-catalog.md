# WaveDesk feature catalog (what exists, who sees it, where the code is)

Written 22 Dec 2026 (state after N194). Use it as the acceptance checklist when the backend is rebuilt: every row must still work.
N-numbers refer to `docs/notes/task-number-tracker.md` (one-line description + commit hash) and `docs/progress-log.md` (details).

## Pages (sidebar order is defined in `lib/sidebar.js` / `components/ui/Sidebar.js`)

| Page | Who sees it | Main code | N |
|---|---|---|---|
| Home / Rundown (day list, filter bar, channel pinned rows, publisher blink, live Bangladesh clock) | everyone | `app/page.js`, `components/ui/RundownCards.js`, `RundownClock.js`, `lib/dhakaClock.js` | N135, N168–N169, N194 |
| Today's work panel (personal tasks, repeating tasks; personal only) | everyone (own data) | `TodayPanel.js`, `services/personalTaskService.js`, `lib/personalTasks*.js` | N164–N166 |
| Content drawer (5 tabs: Editorial, Production, Post-production, Publish, QC & Audit, Credits) | everyone, buttons by permission | `Drawer.js`, `StepBar.js`, `TabSteps.js` | N112–N132, N170, N186–N188 |
| New Content (side drawer with script paper + TipTap editor) | can write scripts / request cards | `Modals.js` (`NewContentModal`, `NewScriptPaper`), `ScriptEditor.js`, `ScriptPaperHeader.js` | N193 |
| Script print A4, Teleprompter | script holders, teleprompter operator | `ScriptPrint.js`, `Teleprompter.js` | N117, N142–N145 |
| Production page (To shoot list with the 5 step buttons, production log of a time range, files follow-up, shoot entries, daily report) | crew, Owner, Manager; entries: Owner, Manager, Producer, Production Manager, Camera Operator | `ProductionPage.js`, `ShootEntryForm.js`, `lib/productionBoard.js`, `lib/productionTable.js`, `services/shootEntryService.js` | N172, N189, N203 |
| External home page (own contents with shoot time and place, time-changed mark, messages, own shoot entries, script view and print, own profile) | external person with a login | `ExternalHome.js`, `lib/externalHome.js`, `services/externalService.js` | N202, N204 |
| Post-Production page | Owner, Manager, post roles, can assign/review video | `PostProductionPage.js`, `lib/post.js` | N190–N191 |
| Publish page (next 2 h, "Did it go out?", ready not scheduled, published today) | Publishers, Managers, Owner | `PublishPage.js`, `lib/publishPage.js` | N179 |
| Writers page (My scripts / All writers' scripts; stages Returned, Draft, Waiting, Approved) | members with the Research & Script Writer role tick | `WritersPage.js`, `lib/writers.js` | N196 |
| Photo Card Desk | Owner, Managers, people with card ticks | `PhotoCardDesk.js` | N155–N157 |
| Reports (tabs: Work Report [Writers, Video Editors, Production, Publishing], Export & Backup [Manager only]) | Owner, Manager, Producer, Production Manager | `ReportsPage.js`, `ProductionReportPage.js`, `WorkReportPage.js`, `services/reportService.js` | N180, N184, N185, N191 |
| Setup (tabs: Channels, Templates, Shows, Platforms, Sponsors, Team & permissions; external staff are added there with the "External staff" toggle) | by tab permission | `SetupPage.js`, `lib/setup.js`, `PodcastsPage.js` (embedded) | N192 |
| Speakers (Uncut, SOT): name, identity, designation, political designation; Production tab edit, Post-Production tab copy lines | who may change shoot times | `components/ui/SpeakersPanel.js`, `lib/speakers.js`, `sql/2026-12-28_speakers.sql` | N218 |
| Live pipeline (N217): LIVE = Draft, Ready for Live, Start Live (On Air), Finish Live (Published). RECORDED LIVE = shoot, edit, review, Ready for Live, Start Live, Finish Live. SOT/SHOW/RECORDED LIVE have no script approval | see business-rules section 3 | `lib/core.js`, `lib/tabSteps.js`, `app/page.js`, `sql/2026-12-28_live_pipeline.sql` | N217 |
| Short clips: editors add title/description/on-video text in Post-Production; publisher adds one link per platform in Publish; Rundown shows the title once linked | any active member (database guards) | `components/ui/ShortsPanel.js`, `lib/shorts.js` | N216 |
| Setup > Locations tab: the list of shoot places; the Drawer shoot Location picker shows the list plus "Other" (free text kept) | Owner/Manager write, everyone reads | `lib/locations.js`, `services/locationService.js`, `components/ui/SetupPage.js`, `components/ui/Drawer.js` | N215 |
| Directory page: Staff tab (people list) + Digital Assets tab (where shared files are kept, with a Copy button) | everyone read; Owner/Manager write assets | `components/ui/DirectoryPage.js`, `lib/assets.js`, `services/assetService.js` | N214 |
| Notices (announcements) + notifications bell | everyone read; Manager write | `components/ui/NoticesPage.js` (a page since N214), `services/noticeService.js` | N119 etc. |
| Public booking page `/b/<token>` | anyone with the link | `app/b/`, `BookingInvite.js` | N141–N143 |

## Content types
EXPLAINER, LIVE, RECORDED LIVE, SOT, PACKAGE (= STORY), SHOW, PODCAST (N181–N183), UNCUT (N149), PHOTO CARD (N151–N162). Rules: `business-rules.md` §2, §9, §10.

## Features by area

* **Daily Content Summary** (N227): Reports page, button "Daily Content Summary"; one day only (default today, no range): four number tiles and the Daily Summary tables on one A4 page, with only the previous day's published data (`buildContentSummary`, RPC `work_report_publishing` for the day before). The Daily Summary itself is unchanged.
* **Field entries management** (N229): "Entries" tab (list with counts), change the editor of a whole entry, edit place and note, delete an entry (Owner, Managers; clips stay), entry line in the drawer.
* **Vox Pop and field entries** (N228): VOX POP works like UNCUT. The "Field entry" button (Owner, Manager, Producer, Multimedia Journalist) saves one place or event with many Uncut / Vox Pop clips at once (`FieldEntryModal`, table `field_entries`, `contents.field_entry_id`). Slug name and title are optional for both types. Uncut and Vox Pop edits are not counted in the Daily Summary Videos Edited table, only in the Video Editors work report.
* **Production log and report types** (N224): the Production log, the Production report and the Daily Summary Productions table count Explainer, Package, Live, Recorded Live, Show and Podcast; the log shows Start / End and the credits Writer, Presenter, Voice artist.
* **Daily Summary report** (N221): Reports page, one paper with 4 tables (scripts, shot/recorded, edited, published) for a day or range; `lib/dailySummary.js`; RPC `work_report_daily_shots`.
* **Package shoot and report type picker** (N219): Package has Start/Finish Shoot and shows on the Production page and report; every work report has a content-type chip picker (`lib/reportTypes.js`).
* **Rundown type tabs** (N197): All, Explainer, Live, Package, Short (UNCUT + SOT + short clips due), Show / Podcast, Photo Card, with counts; `lib/rundownTabs.js`.
* **Notices in the sidebar** (N198): item under Rundown with a red unread count; the header button shows only when the sidebar is off.
* **Give a task to someone** (N199): in the Today's work panel "Give to" on a new task; one person, one time only; shows in both lists; the receiver ticks it done (the giver is notified) or returns it with a reason; the giver edits, reassigns or cancels until it is done; a done task stays visible to both. SQL `sql/2026-12-23_given_tasks.sql`, `lib/givenTasks.js`.
* **Notification rules** (N200): only your turn, work returned to you, problems (On Hold, Dropped, Re-Shoot) and publish time changes reach the crew; see business-rules.md. SQL `sql/2026-12-23_notification_rules.sql`.
* **Scripts**: TipTap editor (bold, underline, highlight, headings none; italic OFF), paste keeps bold/highlight; auto line-spacing fit for A4 print; page-end markers; script conflict warning; duration = words/130.
* **Crew & credits**: 22 roles, PersonPicker (type to find anyone, even outside the role list), default editing crew, external crew (invite by WhatsApp message, public confirm/decline page; optional login email so the person can sign in and see only his own credited contents, N202), crew notices for podcasts.
* **Production**: planned vs actual shoot times, shoot location suggestions, Files delivered/Problem/Problem fixed/Files received, production notes.
* **Publish**: publisher cover and take-over, "Did it go out?" question + manager decision, published links per platform, scheduled time, Publish tab form (uploader, collaborator, connections, hashtags, SEO).
* **Sponsors**: advertisers list, ad placements per content, badges in the rundown, Editorial "Sponsors" section.
* **Photo cards**: templates per channel with required fields + version history, request → design → review → publish, emergency flag, Photo Card Desk.
* **Realtime**: auto-refresh for all users, typing protection, catch-up on reconnect.
* **Themes**: DESIGN STYLE 1 and 2 (2 is default), dark/light each; theme tokens in `utils/theme.js`, `utils/themeStyle1.js`.
* **Feature flags**: `utils/features.js` (per-customer plans later).
* **Backup/export**: Excel rundown export, nightly DB backup (GitHub Action).
* **Demo mode**: runs without Supabase (in-memory), used for local testing.

## Not built yet (decided but waiting)
See `docs/open-tasks.md` and the roadmap: Graphic Design page, QC & Audit and Credits tab insides, photo-card tabs on the new flow, Photo Card editor (E1, paused), tasks system, Telegram bot plan, YouTube/Facebook views, SaaS/security plan, people-by-id change, italic in the script editor.
