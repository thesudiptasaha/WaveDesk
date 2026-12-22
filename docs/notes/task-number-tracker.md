# WaveDesk — কাজের নম্বর ট্র্যাকার (হালনাগাদ: ২২ নভেম্বর ২০২৬)

**পরবর্তী ব্যবহারযোগ্য নম্বর: N202** (N201 ব্যবহৃত: Android app project; N200 ব্যবহৃত: notification rules; N199 ব্যবহৃত: tasks given to another member; N198 ব্যবহৃত: Notices button in the sidebar; N197 ব্যবহৃত: Rundown type tabs; N196 ব্যবহৃত: Writers page; N195 ব্যবহৃত: migration documentation pack; N194 ব্যবহৃত: Rundown date/time in Bangladesh time; N193 ব্যবহৃত: New Content as a side drawer with the script paper editor; N192 ব্যবহৃত: Setup page; N191 ব্যবহৃত: slim Post-Production table + Export & Backup in Reports; N190 ব্যবহৃত: Post-Production page; N189 ব্যবহৃত: Production page day table; N188 ব্যবহৃত: planned shoot time for all types; N187 ব্যবহৃত: Drawer tab steps row + credits; N186 ব্যবহৃত: Drawer Publish tab form + crew box fit; N185 ব্যবহৃত: sidebar/Reports clean-up + Work Report all types and duration)। শেষ যাচাই-করা কমিট: 630aec2 (N164, লাইভ ফিচার); N165 (e841c69) পুশ হওয়ার পর N166 (ae10478) দ্বারা রিভার্ট করা হয়েছে (২৫ নভেম্বর ২০২৬)। কাজ এখন একটাই কথোপকথনে চলে (আগের A/B দ্বৈততা শেষ)।

## নিয়ম
1. নতুন প্রম্পটের নম্বর = সর্বশেষ নম্বর + ১। নতুন কাজের আগে `git pull` + `git log -5 --oneline`।
2. একই কাজের অতিরিক্ত ধাপ অক্ষর দিয়ে: `N135` = কোড প্রম্পট (কমিট/পুশ নয়), `N135b` = অকমিট কোডের উপর ছোট সংশোধন, `N135c` = ডক্স + কমিট (পুশ নয়), `N135d` = শুধু পুশ। অক্ষর-ধাপে ডিফ ফাইলের নাম `n135b.diff`।
3. Antigravity (উইন্ডোজ) প্রম্পট চালায়; প্রম্পট OS-নিরপেক্ষ। ডিফ সেভ হয় বর্তমান ব্যবহারকারীর Desktop-এ `nXXX.diff` নামে, পথ জানায়।
4. কোড-প্রম্পটে কমিট/পুশ নেই; `npm run build` ও `npx eslint --no-eslintrc -c docs/check-undefined.eslintrc.json app components lib services utils --ext .js` পুরো আউটপুট ও exit code সহ। ডিফ পড়ে রিভিউ (ESLint সব ভুল ধরে না)।
5. ডক্স+কমিট আলাদা প্রম্পট (SQL লাইভ চালানো হলে রেকর্ড ফাইল, প্রথম লাইন `-- already run live on <তারিখ>`); পুশ আলাদা প্রম্পট (git status পরিষ্কার + ahead by 1, কমিট বার্তা দেখানো, push, `git log -1 --oneline`)।
6. কমিট বার্তায় কোনো trailer লাইন নেই (Co-Authored-By, Claude-Session, "Generated with" কিছুই না)।
7. পুশের পর GitHub থেকে `git pull` করে `git log --stat` মিলিয়ে যাচাই।
8. ডক্স সম্পাদনায় Edit টুল (JS `String.replace` নয়, `$` চিহ্নের ঝুঁকি)।
9. SQL: ব্যবহারকারী Supabase SQL Editor-এ চালায়। লাইভ ফাংশনের লাইন CRLF, তাই প্যাচ একটি লাইনে মেলানো, ঠিক ১টা না মিললে exception। ব্যবহারকারী "হ্যাঁ" না বলা পর্যন্ত SQL বা প্রম্পট নয়; আগে আলোচনা, একটা একটা করে।
10. স্ক্রিন সাইজ: ১৩৬৬x৭৬৮, ১৯২০x১০৮০, অ্যান্ড্রয়েড, ম্যাকবুক এয়ার, আইফোন।

## নম্বর → কমিট (যাচাই-করা; কোড + ওই কাজের ডক্স একই কমিটে)
| প্রম্পট | কী | কমিট |
|---|---|---|
| N81–N103 | (আগের তালিকা: Scheduled ধাপ থেকে Presenter নিয়ম পর্যন্ত; শেষ: N102/N103 = f9371c7) | …f9371c7 |
| N104 | ড্রপডাউন পাঠযোগ্য (ডার্ক/লাইট), শেয়ার্ড SelectBox | 8872382 |
| N106 | স্ক্রিপ্ট ছাপা-কাগজ লুক, `script_saved_at` ট্রিগার | a33a0b6 |
| N108 | Production ট্যাবে গোল ছবির টাইল, Presenter Production Crew-এ | 871085e |
| N110 | রানডাউন PC লিস্ট কম্প্যাক্ট, ছবির টাইল | 12ae46a |
| N112 | ড্রয়ার কম্প্যাক্ট হেডার/ফুটার, লাল গোল ক্লোজ | 4676cef |
| N114 | ড্রয়ার হেডারে বড় আইডি + Copy ID | 4a23258 |
| N115 | Details প্যানেল: লম্বা স্ক্রিনে স্বাভাবিক, খাটোতে কম্প্যাক্ট | ff9e712 |
| N116 | প্রকাশিত কনটেন্ট Drop ("Published, later removed") | 32a4131 |
| N117 | A4 স্ক্রিপ্ট প্রিন্ট | c1b1ec5 |
| N118 | নতুন কনটেন্ট আইডি `WAVECON-YYYYMMDD_XXXX` | 5cf3eba |
| N119 | সংযুক্তদের নোটিফিকেশন, জোরালো সাউন্ড + সুইচ | 35f92a1 |
| N121 | চার নতুন ক্রু রোল, `ROLE_LIST` একক উৎস (২১ রোল) | 6638f83 |
| N122 | ড্রয়ারে ৫ ট্যাব, Credits ট্যাব | 23201b4 |
| N123 | Production crew/Shoot নিয়ম, Shoot কার্ড, DB ট্রিগার | d3b840b |
| N124 | Publisher পাহারা, শেয়ার্ড Publisher টাইল | e2c0069 |
| N125 | Files delivered কার্ড, Production notes | de0d2e5 |
| N126 | রানডাউনে কপিযোগ্য আইডি বক্স | b0c4c27 |
| N127 | আইডি বক্স বড়, টাইপ বক্সের ডানে | 9d4b6e8 |
| N128 | বিজ্ঞাপনদাতা তালিকা + টেবিল | ba00d0c |
| N129 | Editorial-এ Sponsors সেকশন, রানডাউনে ব্যাজ | c6b0f51 |
| N130 | লগইনহীন বহিরাগত সদস্য (ম্যানেজমেন্ট উইন্ডো, লেবেল, ডিরেক্টরি, রিপোর্ট) | 4374195 |
| N131 | PersonPicker (খোঁজা যায় এমন নাম বাছাই, ছবিসহ); Owner/Manager শুধু রোল টিক থাকলে তালিকায় | d19b7d5 |
| N132 | ড্রয়ার StepBar + সবুজ গ্লো + Post-production ট্যাব | 8d6b5a0 |
| N133 | Files received/Problem/Problem fixed, ডিফল্ট এডিটিং ক্রু ফিল | 7549b1d |
| N134 | "Did it go out?" ভিত্তি: উত্তরের উইন্ডো, banner, Manager সিদ্ধান্ত, Publisher রিশিডিউল অধিকার | ef8050b |
| N135 (b, c, d) | রানডাউনে প্রতি চ্যানেলে পিন করা সারি + Publisher-এর ঝলকানো পিল | 606d0e0 |
| N136 | ডাটা সংশোধনের রেকর্ড: Owner/Manager-এর ২১ রোল টিক (SQL লাইভ চালানো) | 516a286 |
| N137 | planning notes added to the repo (docs/notes) | 09d708e |
| N138 | design mockups + HANDOVER note | 4948718 |
| N139 | external crew invite: bookings SQL record + docs | 24baef6 |
| N140 (b, c, d) | external crew invite app part (Invite button, WhatsApp message, status badge) | 5493d46 |
| N141 (c, d) | public booking page /b/<token> (confirm or decline, script and print for presenters) | 0af7608 |
| N142 (c, d) | new script print layout (no page 2, logo header, footer) and booking page print fix | 8ddc24b |
| N143 (b, c, d) | print page measuring + automatic line-spacing fit to save paper | a9c58f7 |
| N144 (c, d) | page-end markers and page summary in the script editor | 65c9415 |
| N145 (c, d) | script print fixes (double rule, logo wait, serif font, left ID right page counter) | 7cfcc58 |
| N146 (d) | record content type decisions (Uncut, Photo Card, STORY = PACKAGE) and order of work | 98a7f63 |
| N147 (N147, N147c, N147d) | one content type table (CONTENT_TYPE_CONFIG) so pipeline and credit rules live in one place | 82c0d85 |
| N148 (b, c, d) | Manage Sponsors tick and Sponsors section in drawer left column (+ DB groundwork records) | 63268bc |
| N149 (b, b2, c, d) | Uncut content type and Multimedia Journalist role in the app | b3cd1b3 |
| N150 (c, d) | Shoot location field in the Production tab (suggestions from earlier entries, searchable, in the Excel export) | 7d62abb |
| N151 (c, d) | Photo Card ground work: three new ticks and the Photo Card Templates page (+ DB record for Photo Card tables and rules) | 42b7c58 |
| N152 (b, b2, c, d) | Photo Card step 2: PHOTO CARD type, new-card form (two buttons Save as draft / Submit to design, template fields, source, caption, designer instructions), card drawer tabs (Editorial, Production, Publish), Excel columns | ad37d13 |
| N153 (b, c, d) | Photo Card step 3: step buttons for cards (I'm taking it, Withdraw, Made send for review, Give back, Approve, Request correction with reason, Mark as Scheduled, Publish dialog with optional per-platform links, Confirm Published, Cancel Schedule) | 28d8427 |
| N154 (c, d) | Photo Card step 4: rundown switch Videos | Photo Cards | All (choice remembered per user in the browser) | dcc37a5 |
| N155 (b, c, d) | Photo Card Desk page: menu page for Owner/Managers and people with request/approve/design/publish power; sections Waiting for a designer, My work, Waiting for my review, My requests & drafts, All cards; inline buttons; '+ New Photo Card' | 2d864a1 |
| N156 (c) | Removed Breaking from the app, Photo Card Desk 'Ready to publish' section, publish check off for all photo cards | 8b56892 |
| N157 (c) | Photo Card request form without date/time (time = creation moment), real publish time shown from went_live_at, open cards (Draft..Scheduled) carried over and pinned at the top of their channel from the request day through today in Photo Cards and All views, grey 'Open · Nd' tag | 811239b |
| N158 (c) | Photo Card template tracking SQL recorded (new template columns source_package, source_file_name, current_file_name, designed_by, archive_location, version_no, updated_by, updated_at, last_change_note; unique current file name per organization; history table photo_card_template_history written by a trigger) | 2b51497 |
| N159 (c, d) | Real-time auto-refresh for all users (stable channel, batched row refetch, catch-up, typing protection, script conflict check, contents.updated_at, content_ads in publication) | 5535f3e (verified on GitHub 21 Nov 2026) |
| N160 (c, d) | Templates page: required file-tracking fields (source package, source file, current file, designed by, archive location), change note, version badge, History view, access tick label renamed 'Graphic Template Management' | d3aad53 (verified on GitHub 21 Nov 2026, tested OK by the owner) |
| N161 (c, d) | Photo Card drawer tidy: Production tab hidden for cards, Card folder moved to Publish tab, 'Real upload time' strip removed (side field 'Published at'), compact caption + hashtags with 'Copy caption + hashtags', new card Credits tab (Requested/Designed/Approved/Published/Template by) | 4d5f342 (verified on GitHub 22 Nov 2026, tested OK by the owner) |
| N162 (c, d) | Photo Card own content ID WAVECARD-YYYYMMDD_0001 (SQL run live 22 Nov 2026, recorded), demo-mode ID prefix for cards | 8281f4b (pushed) |
| N163 | Update Next.js 16.4.2 -> 16.4.6 (Nov 2026 security release); dependency bump only; build passes first run; committed | 6a312c2 (pushed, verified on GitHub 22 Nov 2026, tested OK by the owner) |
| N164 | Home 'Today's work' panel, phase 1: own tasks, repeating tasks (daily / weekly / monthly), ticks; new tables personal_tasks + personal_task_done (owner-only RLS), RPC cleanup_my_task_history; SQL run live 22 Nov 2026, recorded in sql/2026-11-22_personal_tasks.sql; panel in a right column next to the Rundown at >= 1536px, collapsible bar above it on smaller screens | 630aec2 (pushed, verified on GitHub 22 Nov 2026, tested OK by the owner 24 Nov 2026) |
| N165 | Home 'Today's work' phase 2, automatic content work ("From contents") | e841c69 (pushed 25 Nov 2026, withdrawn by the owner the same day: the panel filled up with content lines) |
| N166 | Revert of N165, the panel is personal tasks only | ae10478 |
| N167 | Website favicon: new icon file at app/icon.svg (replaces the old red W placeholder; Next.js uses app/icon.svg automatically; the source file in public/logos was removed) | 70572f7 (pushed, verified on GitHub 25 Nov 2026) |
| N168 | Rundown layout tidy: one common page width 1500px for header, filter bar, rundown and the Today's work panel, fixed column widths (Time 110, Staff 290, Action 320, Slug takes the rest), panel 340px at >= 1536px, long slugs wrap to 2 lines, header logo is the website icon (app/icon.svg) | 80b7656 (pushed 25 Nov 2026; owner test: 1920 OK, 1366 too big, status pill overflowed the Time column, rows too tall -> handled in N169) |
| N169 | Rundown list density: Time column 140px, compact status pill (StatusBadge `compact` prop), dense staff tiles (StaffCell `dense` prop), shorter rows, extra density under 1440px via max-[1439px]: variants | 4f9a849 (pushed 26 Nov 2026; owner visual test still to be filled, do NOT write "tested") |
| N170 | Drawer layout: tab bar moved above the right part (Editorial, Production, Post-production, Publish on the left; QC & Audit and Credits right-aligned), folder ID chip moved to the top of the Details column, header about 40px shorter on wide screens, published links chips at the right end of the title row on wide screens; below 1024px the layout is unchanged. Layout only: no data, service or database change. | f3443a2 (pushed 26 Nov 2026; owner visual test still to be filled) |
| N171 | Publisher cover (publish on behalf, take over, did-it-go-out for Publishers); compare-and-set via `services/contentService.js` (`takeOverPublisher`, `fetchContentById`), SQL record `sql/2026-12-12_publisher_cover.sql` | committed (a14b262) |
| N172 | Production page v1 (status-based shoot queue): header-menu page for crew, Owner and Manager; sections Waiting for shoot, Shooting now, Shot today, Files delivered pending, Problem marks, Re-shoot / corrections; own fetch `fetchProductionRows` in `services/contentService.js`, pure logic `lib/production.js`, `components/ui/ProductionPage.js`; N172b: "Only mine" also covers unassigned Ready for Shoot rows for camera operators and Files-pending rows for data wranglers; tests `tests/n172-production.mjs` | committed (73bc65e) |
| N173 | PersonPicker: typing a name now also finds any active member outside the role list (Owner and Managers without the role tick, other roles), shown with a "Not in this role" tag; the role list stays the default; no database change (the DB only checks the person who assigns, not the assignee) | committed (6d076e8) |
| N174 | Theme colour tokens: one warm palette defined once in utils/theme.js and read through CSS variables, so dark and light themes share the same classes; softer dark background (no pure black), warm off-white text, muted accent colours; the old light-theme patch block removed; Noto Sans Bengali for UI text | committed (0ed61fe), on main |
| N175 | DESIGN STYLE 1 (original) and DESIGN STYLE 2 (new, default) switch in the header menu; both styles keep dark and light modes; style 1 code kept in utils/themeStyle1.js; docs/notes/design-styles.md | committed (8ea9d9e), on main |
| N176 | Left sidebar v1: floating rounded sidebar (open or icon rail, saved per browser, rail by default under 1536px, slide-in drawer on phones/tablets) holding Home (Rundown, Production), the Manage and Reports sections, People (Directory), theme, design style, How it works and the user card; the old header menu button is replaced (feature flag sidebar in utils/features.js turns it back); no database change | committed (a73fb06), on main |
| N177 | Sidebar grouping: one rule (daily work first, then people and things the crew works with, then setup, then reports); related items share one expandable button: Photo Cards, People, Setup, Reports, Appearance; a group with one visible item shows as a plain button; icon rail opens a flyout; Production gets a camera icon | committed (ae8acdc), on main |
| N178 | Sidebar bottom fix: the fixed page footer bar covered the bottom of the sidebar (user card hidden); footer now starts after the sidebar; sidebar parts cannot shrink out of view | committed (6447e25), on main |
| N179 | Publish page v1: sidebar page for Publishers, Managers and Owner; four number cards (next 2 hours, Did it go out?, Ready not scheduled, Published today); one Rundown-style table (Time, Slug Name, Platforms, Publisher, Action) with collapsible bands Did it go out?, Next 2 hours, Ready to Publish not scheduled, Scheduled, Photo Cards ready, Published today (with links and who pressed; cards on phones); channel chips and Only mine (default on for non-Managers); inline Mark as Scheduled, Publish, Cancel Schedule, Take over, Answer/Decide; no database change | 01b88ab + c048094, tested on Vercel preview, on main |
| N180 | Work Report page (Reports group, Manager/Owner only): writer report (scripts by submit time, with approval time and approver) and video editor report (work by the time it went to Video Review; Explainer / Uncut / Reel = short clips / Other); date presets or own dates; pick one person, everybody, or several people; A4 print in the script-print style (logo, double rule, serif Bengali, page numbers). SQL: sql/2026-12-21_work_report.sql (read-only function work_report, owner ran it 21 Dec) | 4cd35dd, tested on Vercel preview, on main |
| N181 | New content type PODCAST (step 1): no script approval (the script box holds the discussion topics), Draft -> Ready for Shoot button, then shoot, edit, review, publish like an Explainer; indigo colour; Production page includes it; Work Report editor table groups Show and Podcast together. SQL: sql/2026-12-21_podcast_type.sql (type rule + guard_contents_update patch) | 3b18f52 - tested on Vercel preview, on main, SQL run live 21 Dec |
| N182 | Podcast series (step 2): Setup > Podcasts page (Owner, Managers, Producers) with the list of podcast names and default channel; for a new PODCAST content the Slug name becomes a drop-down, Season and Episode are pre-filled (last + 1, editable), tag 'S2 · E5' on Rundown, Production and Drawer. SQL: sql/2026-12-21_podcast_series.sql (table podcasts, contents.podcast_id/season/episode, unique episode rule, guard trigger, podcast_next_number) | ced0dd4 - tested on Vercel preview, on main, SQL sql/2026-12-21_podcast_series.sql run live 21 Dec |
| N183 | Podcast crew notice (step 3): Planned shoot time on PODCAST (Drawer > Production), in-app message to Set Designer (2 days), Light Designer (1 day), Makeup Artist, and Graphic Designer (7 days, only episode 1 = new podcast / new season); LATE NOTICE red mark, nothing blocked; Production page box 'Crew to tell' with 'Mark as told' for outside crew. SQL: sql/2026-12-22_podcast_crew_notice.sql (shoot_planned_at, crew_notices, 2 triggers) | 822d0f4 - merged to main at the owner's request before the full Preview test; SQL sql/2026-12-22_podcast_crew_notice.sql must be run in Supabase before this version is live; test list still open |
| N184 | Reports page (one page with tabs: Production Report, KPI, Employee Report, Work Report; no more pop-ups) and the new Production Report (shot, audio recorded, scripts submitted: totals, day by day, by channel, by content type). SQL: sql/2026-12-22_production_report.sql (read-only function production_report, Manager/Owner only) | 35b2c90 - merged to main at the owner's request before the Preview test; SQL sql/2026-12-22_production_report.sql run live 22 Dec; test list still open |
| N185 | Clean-up: one "Reports" sidebar button (page tabs: Production Report, Work Report); removed Bulk schedule entry, KPI, Employee Report and How it works; Work Report first-page table now has one column per content type (writers and editors) plus an estimated duration per person and per row (script words at 130 a minute). SQL: sql/2026-12-22_work_report_v3.sql (new column script_words) | 85433e2 - merged to main after the Preview test (22 Dec); SQL sql/2026-12-22_work_report_v3.sql must be run for the duration to show |
| N186 | Drawer: Publish tab rebuilt as a form in upload order (Writer / Uploader / Publisher, facts, connections, title, thumbnail text, description, hashtags, SEO keywords, collaborator, sponsor, published links, note for Publisher; file links and Short Content below); crew box now full width on the Production tab (and wherever a single crew group is shown). SQL: sql/2026-12-22_publish_fields.sql (columns uploader, collaborator, publisher_note, connected_uids) | 40d2d55 - merged to main after the Preview test (22 Dec); SQL sql/2026-12-22_publish_fields.sql run live |
| N187 | Drawer tab rule: every tab starts with a row of its main action buttons (green = done, blue = your turn, grey = not yet; "x of y done"), then what the person needs for the work, then the credits. Production: Production ready? / Start shoot / Play script / Finish shoot / Files delivered, then Main credits (13 roles in three lines), then Shoot, Crew notice, Files. Post-production: Editor assigned / Files received / Send to editing / Submit video / Video approved. Editorial and Publish get their steps too; Editorial ends with the Idea & Script credits. Photo cards keep their own flow. No SQL | 6b615c6 - merged to main after the Preview test (22 Dec); no SQL |
| N188 | Planned shoot time for every content type: Shoot box has Planned start / Planned finish (set before the shoot; only Manager, Producer, Production Manager) and the Actual Started / Finished (filled by the Start / Finish buttons, unchanged). Production page shows "Planned shoot" on waiting shoots and sorts planned shoots first, earliest first. Crew notice card now only shows the planned time. SQL: sql/2026-12-22_planned_shoot.sql (new column shoot_planned_end_at; the guard now allows every content type) | 5c34936 - merged to main after the Preview test (22 Dec); SQL sql/2026-12-22_planned_shoot.sql run live |
| N189 | Production page rebuilt as a day table like the Publish page: day picker (arrows, date, Today), one table in the order of the planned start time, credits first (Presenter, Camera, Makeup, Producer), then location, status chip and the action buttons; bands: No time set (always on top), Planned earlier not shot yet and Still open from earlier days (today only), Shoots on the chosen day. Phone: cards. No SQL | 73b5b7a - merged to main at the owner request before the Preview test (22 Dec); no SQL; test list still open |
| N190 | New Post-Production page (sidebar, under Production): one table of every video waiting for an editor, in editing or in review, in the order of the publish time (no time last). Columns: Publish, Slug Name, Data Wrangler, Video Editor, Files (received state + raw footage link), Script & notes (script length, production notes), Revision (latest request), Title & Thumbnail, Status, Action. Stat cards, channel chips, Only mine; phone cards. No SQL | 4290e47 - merged to main at the owner request (22 Dec); no SQL |
| N191 | Post-Production table slimmed to four columns: Publish time + Status + Duration, Slug Name + ID (like the Rundown), Credits (Writer, Presenter, Voice Artist, Video Editor), Action. Rundown Export and Database Backup moved from the sidebar into a new Reports tab "Export & Backup". No SQL | 0721ebd - merged to main at the owner request (22 Dec); no SQL |
| N192 | New Setup page (one sidebar button) with tabs Channels, Templates, Shows, Platforms, Sponsors, Team & permissions, External people; each tab shows the list and the add/edit forms inside the page (the old pop-ups are drawn as panels). The old sidebar entries (Add channel, Add publish platform, Advertisers, Podcasts, Photo Card Templates, Team & permissions, External people) are removed. Each tab keeps its old permission rule. No SQL | 0721ebd - merged to main at the owner request (22 Dec); no SQL |
| N193 | New Content form drawn as a side drawer (same look and size as the content drawer). The script box is the same script paper and editor as the Editorial tab (ScriptPaperHeader moved to its own file). Pasting from Word or the web keeps bold, underline and highlights; a pasted background colour becomes a highlight (ScriptHighlight in ScriptEditor.js, also helps the drawer). Italic is not supported by the script editor and stays unsupported. No SQL | 46a4a7a - merged to main (22 Dec); no SQL |
| N194 | Rundown page: today's date and the live time in Bangladesh Standard Time (Asia/Dhaka) under the RUNDOWN heading (lib/dhakaClock.js, RundownClock). No SQL | 46a4a7a - merged to main (22 Dec); no SQL |

পরিকল্পিত ক্রম:
- সাইডবার শেল (sidebar shell)
- রিপোর্ট পেজ (reports page)
- ডিপার্টমেন্ট পেজসমূহ (department pages)
- ইন-অ্যাপ কার্ড এডিটর E1 (in-app card editor E1, কোনো নির্দিষ্ট নম্বর এখনো বরাদ্দ নেই; পরে করা হবে)
- Later = Today's work phase 3 (give tasks to others, team tasks, notifications / Telegram reminders, calendar), report page, sample folder structure for the 7 channels, notifications for cards, E2 canvas, E3 export, E4 preview + 7-day cleanup

নোট: প্রগতি লগে N120 নেই। N105, N107, N109, N111, N113 ইত্যাদি বিজোড় নম্বর পুরনো পদ্ধতির ডক্স-প্রম্পট ছিল; এখন ডক্স একই কমিটে বা অক্ষর-ধাপে।

## পরীক্ষা: ব্যবহারকারীর ভাষ্য
N132–N135 পরীক্ষা পাস ("everything okay", ৮ নভেম্বর)। N136-এর পর রোল তালিকায় Owner/Manager ফিরেছে (ব্যবহারকারী নিশ্চিত)।

## খোলা সংশোধন-তালিকা
- Bulk schedule দিয়ে নতুন কনটেন্ট বানালে (INSERT) এডিটিং ক্রুর ডিফল্ট ফিল হয় না। ব্যবহারকারী: "পরে ভেবে করব"।
- On Hold কনটেন্টে `shoot_finished_at` না থাকলে Production ট্যাবের সবুজ গ্লো থাকে না (ছোট ফাঁক)।
- নতুন Owner/Manager তৈরির পর তার রোল টিক Team মডালে হাতে দিতে হবে।
| N195 | Documentation catch-up for the Rust/Django conversion: docs/migration/ (README, business-rules, api-contract, feature-catalog, decisions-log, live-schema export tool), schema-reference update, run-live marks on 16 SQL files, open-tasks and START-HERE refreshed. No code, no SQL | 9e43533 |
| N196 | New Writers page (sidebar, only members with the Research & Script Writer role tick): tabs My scripts and All writers' scripts; stages Returned, Draft, Waiting for approval, Approved (last 14 days); table with stage and publish time, slug and ID, script words and length, return reason or approver, action buttons; New Content button. Script word count now ignores HTML tags. No SQL | 936a6b8 |
| N197 | Rundown type tabs replace the Videos / Photo Cards / All switch: All, Explainer, Live (Live + Recorded Live), Package, Short (UNCUT + SOT + days when a short clip is due), Show / Podcast, Photo Card; each tab shows a count; works together with the channel filter; saved per user in the browser. A row that is on the rundown only because of a short clip shows the clip's On Video Text instead of the slug. No SQL | d8b995a |
| N197b | Documentation consolidation: all Claude Project notes moved into `docs/notes/` (working method, agreed plan N198-N201, decisions of Nov-Dec 2026), HANDOVER and START-HERE refreshed, notes index. No code, no SQL. (no new number used) | 2130fbe |
| N198 | Notices button moves from the page header into the sidebar, right under Rundown, with a red unread count (header button stays only when the sidebar feature is off). No SQL. | e9c08af |
| N199 | Tasks given to another member: "Give to" in the Today's work panel (one person, one time), shows in both lists, receiver ticks done or returns with a reason, giver edits/reassigns/cancels, done stays visible to both; notifications through the bell. SQL `sql/2026-12-23_given_tasks.sql` (run live by the owner on 23 Dec 2026). | d2a1e0b |
| N200 | Notification rules: only your turn, work returned, problems (On Hold, Dropped, Re-Shoot, back from them) and publish time changes; assignments unchanged. SQL `sql/2026-12-23_notification_rules.sql` (run live by the owner on 23 Dec 2026). | 2e19b3d |
| N201 | Android app project in `android/` (WebView around the live site, icon from `app/icon.svg`, README with build and install steps). NOT build-tested (Android tools were blocked in the workspace); the owner builds it in Android Studio. No SQL. | pending |
| N198b | Live database export received (22 Dec 2026): `docs/migration/live/live-schema-public.json` and generated `docs/migration/data-model.md`. No code, no SQL. (no new number used) | d8030f9 |
