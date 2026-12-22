# Left sidebar, team pages and style: decisions, 10-20 Dec 2026

(Moved from the Claude Project into the repo on 22 Dec 2026. Built as N171 (publisher cover), N172/N189 (Production page), N176-N178 (sidebar), N179 (Publish page), N190-N191 (Post-Production page), N192 (Setup page), N196 (Writers page). The Graphic Design page is NOT built yet.)

## 1. Publish on behalf / Take over publisher (discussion 10 Dec 2026; database done 12 Dec; app N171)
### Need
Someone else's scheduled content must be markable as Published when the assigned Publisher is absent or busy.
### Decisions (owner, 10 Dec)
1. "Publish on behalf" works at ANY time. Mitigation: confirmation dialog naming the assigned Publisher, audit log, notification to the assigned Publisher.
2. No channel-based publisher limits. "Eligible Publisher" = active member with the Publisher role tick, not external.
3. Credit and print: the person who actually pressed Publish (`published_by`). The assigned `publisher` field stays; the audit log keeps both names ("published on behalf of X").
### Design
- Level 1, Publish on behalf: any Publisher-role holder may press Publish / Mark as Scheduled on content assigned to another Publisher. `published_by` is stamped by the database; the audit note "On behalf of X" is written by the app.
- Level 2, Take over: a Publisher-role holder may put his OWN name in the Publisher slot (not on Published/Dropped contents). The previous Publisher is notified by the database. Race guard: the app updates with a filter on the name it saw, so the second person gets "already taken".
- Assigning ANOTHER person stays with Manager / Owner / Producer / Production Manager. No new "Change Publisher" tick.
- "Did it go out?": Publisher-role holders who are not assigned see the button, can answer "Yes, it went out" and "No, a Manager must decide"; "No, new time" needs can_reschedule_content.
### Access principle (for every future button)
- Role = the job (who may do the work and appears in dropdowns). Tick = a special power outside the role. Override / assign others = management (Manager, Owner, Producer, Production Manager); peers get only a logged "cover for a colleague" exception.
- Before creating a new tick ask: (1) does a role already cover it? (2) can management do it? (3) does the owner want to hand it to a specific person regardless of role? Create the tick only for no / no / yes.
- Later ideas (not built): a read-only "who can do what" page (roles and ticks matrix); role presets (for example a Publisher package).
### Database (12 Dec 2026): `sql/2026-12-12_publisher_cover.sql` (patches guard_contents_update, contents_production_rules, contents_publish_check_rules; markers `publish on behalf (2026-12-10)`, `Publisher take over (2026-12-10)`, `publisher cover (2026-12-10)` must survive if the functions are ever recreated). Side effect: any Publisher-role holder can also un-schedule a colleague's Scheduled content.
### App side (N171, commit a14b262)
lib/core.js: canPublish, canAssignPublisher, canTakeOverPublisher, needsPublishOnBehalfConfirm, getPublishOnBehalfDialog, buildPublishAuditNote, appendAuditEntry; app/page.js: shared runAction wrapper with confirm dialog, audit note, published_by, handleTakeOverPublisher; services/contentService.js: takeOverPublisher (compare-and-set), fetchContentById; Drawer "Take over" button.
### Open point
Credits tab and Photo Card credits still show the assigned `publisher` while decision 3 says credit = who pressed. Not changed (may alter old contents). To be discussed separately.

## 2. Sidebar and team pages (12-13 Dec 2026)
- Owner's idea: each team page holds ALL the work and tasks of that team so the team never opens the rundown separately; the pages live in a LEFT SIDEBAR; all menus and buttons move there in groups.
- Decided: (1) the left sidebar REPLACES the earlier "top centered dock" plan (`dock-ui-plan.md`); (2) order: the two pages first (Publish and Production), the sidebar shell after/alongside; (3) the Rundown stays the Home page for everybody; (4) Production page: production crew plus Owner and Manager; (5) Publish page: Publishers, Managers and Owner; (6) graphic designers get their OWN page "Graphic Design"; (7) its list: add graphic templates, see ordered cards, design the cards, send to publish, thumbnails later; (8) the review step STAYS: Made -> In Review -> approval -> Ready to Publish -> shows on the Publish page; (9) the Graphic Design page is also visible READ-ONLY to people who request or approve cards.
- Principle: a team page is a filtered, grouped view of the same contents data with the same action buttons (shared runAction); no new tables for version 1. Hand-written tasks join when the Tasks system exists.
- Graphic Design page mapping to what exists: pipeline Draft -> Requested -> Designing -> In Review -> Ready to Publish -> Published (designer cannot approve his own card); template management moves here as a button; "ordered cards" = the Requested list ("I'm taking it"); "design the cards" = my cards in Designing, corrections with reason, "Made" button (the paused in-app editor would live here); video thumbnails NOT in version 1 (no request flow yet); the Photo Card Desk modal is close to this page already.
- Sidebar groups: Home/Rundown; team pages; People (Directory, Team & Access, External); Reports; Setup; Me (profile, theme, sound, sign out). Collapsible to icons (default small at 1366x768); slide-in on phones.

## 3. UI style reference (owner's video, 13 Dec 2026)
Source: `REFERENCES\UI SAMPLE.mp4` on the owner's PC (a music app dashboard). Take the STYLE LANGUAGE only, not names, icons, texts or brand.
- Warm cream page background; FLOATING rounded sidebar card (soft sage green) with margin; logo tile + app name at the top, collapse button; small uppercase group labels; items = line icon + label; the ACTIVE item a lighter rounded pill; the user (round photo, name) pinned at the bottom.
- Top bar: breadcrumb left; right a big rounded search pill (Ctrl/Cmd K), round theme toggle, bell with a number badge, round avatar.
- Page header: big title, one small grey line, underlined tabs.
- Very rounded cards (20-28 px), soft shadows; FOUR pastel stat cards in a row; filter chips with counts; segmented pills; one strong coral accent; list rows with thumbnails; a floating bottom bar; rounded geometric sans font; warm dark-brown text; the light/dark switch uses a circular reveal from the toggle; dark mode = deep olive-brown.
- Built as DESIGN STYLE 1 and 2 (N174-N175, see `design-styles.md`). Risks noted then: colour tokens needed (done, `utils/theme.js`); floating sidebar costs width (rail by default under 1536 px); fonts only through next/font; circular reveal uses the View Transition API (fallback fade). The REFERENCES folder is inside the repo folder and must NOT be committed (never `git add -A` blindly).

## 4. Production page (decisions 13 and 19 Dec 2026; rebuilt as a day table in N189)
- Video contents that have a shooting step (no Photo Cards, no UNCUT). Predicate: !typeIsCard(t) && !typeSkipsShoot(t) = EXPLAINER, RECORDED LIVE, SOT, SHOW (PODCAST was added later). "Only mine" ON by default for crew. Visible to production crew plus Owner and Manager. Version 1 has no Photo Cards, no hand-written tasks, no calendar, no equipment.
- N172 (19 Dec) was status-based (waiting for shoot, shooting now, shot today, files delivered pending, problems, re-shoot) because the app had no "shoot day" column. N188 added planned shoot start/finish and N189 rebuilt the page as a day table ordered by planned start (credits first, "No time set" band on top, earlier-day leftovers only when the day is today, Draft with a planned time shown as "Not ready").
- Audit facts: files delivered is a patch (`canTickFilesDelivered`), not a getActions action; the page needs its own fetch in services/contentService.js (the rundown loads only its date range).

## 5. Publish page (N179, 20 Dec 2026)
Sidebar page for Publishers, Managers, Owner (`canSeePublishPage`; flag `publish_page`). "Only mine" default ON for non-Managers. One table like the Rundown (Time, Slug Name, Platforms, Publisher, Action) with collapsible bands: Did it go out?, Next 2 hours, Ready to Publish not scheduled, Scheduled, Photo Cards ready, Published today; four number cards; channel chips; inline Take over, Answer/Decide, Mark as Scheduled, Publish, Cancel Schedule. Data: `fetchPublishRows`; logic in `lib/publish.js`. No database change.

## 6. Post-Production, Setup, Writers pages (N190-N192, N196, 22 Dec 2026)
See `docs/notes/decisions-2026-12-21-to-22.md`.
