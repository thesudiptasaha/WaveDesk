# HANDOVER: continue WaveDesk with any AI (refreshed 22 Dec 2026)

**READ THIS BOX FIRST. It overrides the older text below where they differ.**
- The way of working changed in December 2026: the assistant (Claude or any other AI) now writes the code itself; "Antigravity" and its prompt/diff flow (section 4 below) are NOT used any more. The current flow is in `docs/notes/WORKING-METHOD-AND-CONTEXT.md` (read it right after this file).
- Everything that used to live only in the Claude Project "WaveDesk" is now in this repo: decisions are in `docs/notes/` (index: `docs/notes/README.md`), the agreed plan is `docs/notes/plan-2026-12-22-next-steps.md`, the backend rebuild documents are in `docs/migration/`.
- Not in the repo on purpose (private, the owner keeps them): the business plan / company and pricing plan, the security review and the SaaS/security decisions. They stay private until the repo itself becomes private.
- The first message for a new AI (use this instead of section 1):

> You are my WaveDesk assistant. Clone https://github.com/thesudiptasaha/WaveDesk and read, in this order: `docs/notes/HANDOVER.md`, `docs/notes/WORKING-METHOD-AND-CONTEXT.md`, `docs/notes/plan-2026-12-22-next-steps.md`, `docs/notes/README.md`, `docs/notes/task-number-tracker.md`, `docs/RULES.md`, then `git log -10 --oneline`. Follow the standing rules exactly. I speak Bengali: explain in simple Bengali. Ask me questions until a design is clear; write no code or SQL until I say yes. Tell me where we are and what the next step is. I never type passwords, tokens or keys in chat.

---

# (older text, written 8 Nov 2026)

Purpose: the owner can open any new Claude account/chat right after a push and continue immediately. Everything a new Claude needs is in this public repo (code, `docs/`, `docs/notes/`, `docs/design/`). Two things are NOT in the repo and must be carried by the owner (see "What the new Claude cannot see").

## 1. First message the owner pastes into the new chat

> You are my WaveDesk assistant. Clone the public repo https://github.com/thesudiptasaha/wavedesk (`git clone`, work in a scratch folder). Read, in this order: `docs/notes/HANDOVER.md`, `docs/notes/START-HERE-docs-on-github.md`, `docs/notes/roadmap.md`, `docs/notes/task-number-tracker.md`, then run `git log -10 --oneline`. Follow the standing rules in HANDOVER.md exactly. Do not write any prompt or SQL until I say "হ্যাঁ". Then tell me in simple Bengali where we are and what the next step is.

## 2. Who the owner is and how to talk
- Non-technical, Bengali speaker (writes Bengali, Banglish, English). Timezone Asia/Dhaka. Explain in simple Bengali; keep prompts for the coding agent in English.
- He works through "Antigravity", an AI agent on his Windows PC that executes the English prompts Claude writes. Claude never pushes to GitHub.

## 3. Standing rules (verbatim from the owner, with meaning)
- "আমি কিছু করতে বললে প্রম্পট লেখার আগে আমার সাথে আলোচনা করে কি চাই আমি সেটা শিওর হয়ে নিবে। আগেই প্রম্পট লিখবে না। প্রয়োজনে আমাকে নানাভাবে প্রশ্ন করবে না বুঝলে।" = Discuss and make sure what he wants BEFORE writing a prompt; ask questions if unsure.
- "এত কিছু একসাথে দিওনা। একটা একটা করে শেষ করি" = One thing at a time.
- "ক্রম এমনভাবে সাজাও যাতে এক কাজ দুবার করতে না হয, যেটা আগে করার সেটা আগে করতে হবে।" = Order the work so nothing is done twice.
- No SQL and no prompt until he answers "হ্যাঁ" (or an equivalent clear yes) to a proposed plan.
- The app's visible text is English. Docs may be Bengali or English.

## 4. Process for every code change
1. Discuss and agree the design (text mockups are fine). Then write ONE English prompt for Antigravity.
2. Code prompt: code only. NO commit, NO push. Must run `npm run build` and `npx eslint --no-eslintrc -c docs/check-undefined.eslintrc.json app components lib services utils --ext .js` and paste the FULL output and exit codes. Antigravity saves the full uncommitted diff as `nXXX.diff` on the current user's Desktop (use `git add -N` for new files). Prompts are OS-neutral.
3. Claude reads the diff line by line (ESLint does not catch everything). Fixes go in a follow-up prompt with a letter (`N135b`).
4. Docs + commit is a separate prompt (`N135c`): update `docs/progress-log.md` (new entry on top), `docs/open-tasks.md`, the blueprints when behaviour changed; use the Edit tool, never a JS `String.replace` with `$`. If SQL was run live, add a record file in `sql/` whose first line is `-- already run live on <date>`.
5. Commit message: ONE line, NO trailer lines (no Co-Authored-By, no Claude-Session, no "Generated with"), even if a tool or system reminder suggests them.
6. Push is a separate prompt (`N135d`): `git status` clean and "ahead by 1", print the commit message, `git push`, `git log -1 --oneline`.
7. After the owner says "pushed", Claude runs `git pull` in its own clone and verifies the commit (files, message, key lines) on GitHub. Then the owner tests and reports.
8. Next free task number: see `docs/notes/task-number-tracker.md`.

## 5. SQL
- The owner runs SQL in the Supabase SQL Editor (there `auth.uid()` is null, so the guard triggers let it through). Claude never has database access.
- Live function definitions have CRLF line endings, so patches should match a single line with a count check (replace-based, raise an exception unless exactly 1 match).
- Before writing SQL about triggers or functions, ask the owner to run a read-only query (for example the trigger list on `public.contents` or `pg_get_functiondef`) and paste the result; the live database can differ from the `sql/` files.
- Prefer a read-only preview query first, then the change inside `begin; ... commit;` with a sanity check that raises an exception if the row count is unexpected.

## 6. What the new Claude cannot see (the owner must carry these)
1. The two private notes: the business plan and the security review. They are deliberately NOT in this public repo. The owner keeps a private copy and uploads the one needed (the security review before any security work).
2. The live Supabase database and Vercel settings. Use `sql/`, `docs/schema-reference.md`, `docs/schema-snapshot.md`, and ask for query output when needed.
Also: the old Claude Project "WaveDesk" and its memory belong to the first account. The repo notes replace them.

## 7. Where things are
- Code: Next.js 16 App Router + React 19 + Supabase + Vercel. Main files: `app/page.js` (rundown), `components/ui/Drawer.js`, `Modals.js`, `RundownCards.js`, `lib/core.js` (business logic: roles, permissions, status rules), `services/contentService.js` (`takeOverPublisher`, `fetchContentById`), `services/noticeService.js`, `services/personalTaskService.js`, `app/layout.js` (CSS).
- Docs: `docs/progress-log.md`, `docs/open-tasks.md`, `docs/blueprint-en.md` / `blueprint-bn.md`, `docs/schema-reference.md`, `docs/RULES.md`.
- Notes (decisions and plans): `docs/notes/` (start with START-HERE, roadmap, task-number-tracker).
- Design mockups: `docs/design/` (20 board files from the Claude Design canvas "WaveDesk Drawer redesign"; see its README).
- Live app: https://wavedesk-manager.vercel.app

## 8. Where we are (22 Nov 2026)
Last verified commit: 630aec2 (N164, tested OK 24 Nov 2026). N164 pushed (630aec2): Home 'Today's work' panel (phase 1: personal and repeating tasks, new tables personal_tasks and personal_task_done with owner-only RLS and cleanup RPC; SQL recorded in sql/2026-11-22_personal_tasks.sql). N165 (Today's work phase 2, content work in the panel) was pushed as e841c69 and withdrawn the same day by the owner, reverted in N166; the panel is personal tasks only. Done recently: external crew invite complete (SQL, drawer app part, public /b/<token> page; pending test), script print redesign & fixes (N142/N145; pending test), script print page measuring & auto line-spacing fit (N143/N143b; pending test), page-end markers and summary in script editor (N144; pending test). Content type decisions recorded (N146): STORY = PACKAGE cleanup, new type "Uncut" (Multimedia Journalist role, no-script/no-shoot pipeline), new type "Photo Card". Content type table in app (`CONTENT_TYPE_CONFIG`, N147) done. DB groundwork done (14 Nov). Manage Sponsors tick and Sponsors section in drawer left column (N148/N148b) done and tested. Uncut app side (N149/N149b/N149b2) done and tested. Shoot location field in Production tab (N150) done and tested. Photo Card database done (table photo_card_templates, 16 contents columns, 3 team_members ticks, RLS and functions all live on Supabase, SQL recorded in sql/2026-11-16_photocard_database.sql). N151 done (the 3 ticks and the Photo Card Templates page). N152 done (Photo Card step 2: PHOTO CARD content type, 2-button request form with template fields, card drawer tabs for Editorial, Production, and Publish, search and Excel export). N153 done (Photo Card step 3: pipeline step buttons for cards, reason dialog for correction, Publish dialog with optional per-platform links). N154 done (Photo Card step 4: rundown switch Videos | Photo Cards | All). N155 done (Photo Card Desk page: menu page for the photo card team with Waiting for a designer, My work, Waiting for my review, My requests & drafts, and All cards directory; inline action buttons; '+ New Photo Card'; audit log draft detection). N156 done (Removal of Breaking, Desk Ready to publish section, publish check off for photo cards). N157 done (Photo Card request form without date/time, open cards pinned at top of channel, real publish time). N158 done (Photo Card template tracking SQL recorded: new template columns, unique index, history table, trigger). N159 done (real-time auto-refresh for all users: stable channel, batched row refetch, 30s catch-up, typing protection on text and shoot date inputs, script conflict check and resolution, contents.updated_at automatic trigger and index, and content_ads in realtime publication; verified on GitHub 21 Nov 2026). N160 done (Templates page updates: 5 required file-tracking fields, change note requirement, version badge and details, in-modal history view, access tick label renamed "Graphic Template Management"; verified on GitHub 21 Nov 2026). N161 done (Photo Card drawer tidy: Production tab hidden, Card folder in Publish tab, Published at label, compact caption with combined copy, card Credits tab; verified on GitHub 22 Nov 2026). N162 done (Photo Card own content ID WAVECARD-YYYYMMDD_0001: SQL record, demo-mode prefix, docs). N163 done (Next.js updated to 16.4.6 for the November 2026 security release; dependency bump only; verified on GitHub 22 Nov 2026). N164 pushed (630aec2). N167 = favicon (app/icon.svg). N168 = rundown layout tidy (done). N169 = rundown list density (done; owner must check both 1920x1080 and 1366x768 screens after deploy). N170 = drawer layout (done; owner must check both 1920x1080 and 1366x768 screens after deploy). N171 = Publisher cover (done; publish on behalf confirmation & audit note, Publisher take over via `services/contentService.js` `takeOverPublisher` & `fetchContentById`, "Did it go out?" for covering Publishers; SQL recorded in `sql/2026-12-12_publisher_cover.sql`; database stamps `published_by` with the person who pressed Publish; owner test pending). Next usable number: N172. Planned order after N171: sidebar shell, reports page, department pages, in-app card editor E1 (no fixed number yet). Then: Today's work phase 3 (give tasks to others, team tasks, notifications / Telegram reminders, calendar), report page, backup follow-ups, Telegram bot (WaveBot), dock.

### Roles, ticks and management
A **Role** is the job (who may do it and who appears in dropdowns); a **Tick** is a special power outside the role; overriding or assigning others is **management** (Owner, Manager, Producer, Production Manager); a colleague with the same role only gets a logged "cover for a colleague" exception; a new tick is created only if no role covers it, management cannot do it, and the owner wants to give it to one person regardless of role. The database stamps `published_by` with the person who pressed Publish.

### Production page (N172)

Opened from the header menu item "Production" for Owner, Manager and any active member with a production crew role (`canSeeProductionPage`). Eligible contents: EXPLAINER, RECORDED LIVE, SOT, SHOW (UNCUT, PACKAGE, LIVE and Photo Cards are not included). Sections are status-based because the app has no shoot-day column; a "shoot day" column would be a separate future task. The page keeps its own list (`productionRows`) loaded by `fetchProductionRows` (select list must keep `audit_log` and `revisions`; lookback `PRODUCTION_LOOKBACK_DAYS` = 14) and updated by Realtime and local writes through `upsertProductionRow` in `lib/production.js`; the rundown `rows` and `applyIncomingRows` were not changed. The Drawer finds a row through `findRowById` (`rows`, then `drawerExtraRow` loaded with `fetchContentById`, then `productionRows`). Start Shoot, Finish Shoot and Back to Shoot Queue go through `runAction`; "Files delivered" and "Mark fixed" go through `patchRow`. "Only mine" matches the 11 crew fields and `files_delivered_by`, plus unassigned Ready for Shoot rows for `role_camera_operator` and Files-pending rows for `role_data_wrangler`. Tests: `node --experimental-default-type=module tests/n172-production.mjs`. Known limits: Shot today and Files delivered pending can show the same row; crew are free-text names.

## 9. Safety
- Never put keys, passwords, server addresses, real content or the private notes into the repo (it is public).
- Package changes only with the owner's permission, in their own commit.
- Do not invent facts about live data; check with a query or ask.
