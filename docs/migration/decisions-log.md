# WaveDesk decisions log (consolidated, 22 Dec 2026)

Why the product is the way it is. Each line: decision, reason, where to read more. Newest areas first. A rebuilt backend must not silently change any of these.
Detailed per-feature notes: `docs/notes/*.md` and `docs/progress-log.md`. Task numbers: `docs/notes/task-number-tracker.md`.

## Working method (owner and Claude)
* One thing at a time; discuss big design questions first; no code or SQL before a clear yes. App text is English; docs may be Bengali or English.
* Every change is a numbered task (N-number), one-line commit (no trailer lines), pushed by the owner, verified on GitHub, tested on a Vercel Preview, then merged to main (fast-forward only) and the tracker gets the hash.
* Code rules in `docs/RULES.md`: Supabase calls only in `services/`, pure logic in `lib/` with examples in comments, constants in `utils/constants.js`, features registered in `utils/features.js`, no new packages without a named exception, build + undefined-name ESLint must pass.
* SQL is run by the owner in the Supabase SQL Editor; each run is recorded as a file in `sql/` with the first line "already run live ...". Claude never holds database credentials, tokens or keys; secrets are set by the owner in Vercel.
* The owner ticks the Team Presenter field himself. Docs must not mention rescheduling history.

## Product decisions
| Area | Decision | Reason | More |
|---|---|---|---|
| Stack | Next.js App Router, React, JavaScript only, Supabase, Vercel, Tailwind via CDN | owner is non-technical; few moving parts; no own backend yet | `docs/blueprint-en.md` |
| Future backend | Rust and/or Django with the same React frontend; Postgres stays | speed, control, SaaS | `docs/architecture-django-transition.md`, `docs/migration/` |
| Multi-tenant | organisation_id on every row, RLS | sell to other channels later | `blueprint-auth-multitenancy.md`, security notes |
| Content ID | `WAVECON-YYYYMMDD_NNNN` (cards `WAVECARD-`) by Dhaka date | readable, sortable, unique | N118, N162 |
| Types | one table `CONTENT_TYPE_CONFIG`; STORY = PACKAGE; Breaking removed; UNCUT, PODCAST, PHOTO CARD added | pipeline differs by type | N146–N149, N156, N181 |
| Roles | 22 role ticks (credit lists) separate from 12 access ticks (powers) separate from authority owner/manager/general | people hold many jobs | N121, N131, N136 |
| Owner/Manager in role lists | only when the role tick is on | avoids false credits | N131, N136 |
| Credits stored as names | known weakness; plan to store member ids | renames cascade today | `people-by-id-plan.md` |
| External crew | no login; WhatsApp invite; public confirm/decline page; hash of secret stored | freelancers | N130, N139–N143 |
| Script | HTML from TipTap; italic disabled; 130 words/min; A4 print with auto line spacing; no page 2 | newsroom print practice | N106, N117, N142–N145, N193 |
| Script approval | Manager approves; return needs a reason; PODCAST skips it; UNCUT has no script | per-type flow | N147 |
| Planned vs actual shoot | separate fields; planned only by Owner/Manager/Producer/Production Manager; actual only by buttons or crew edit | one box made the app think the shoot had started | N188 |
| Production page | day table by planned start; credits first; "No time set" on top | crew plans the day | N189 |
| Post-Production page | table of Assign Editor/Editing/Video Review by publish time, four columns, duration = estimate | editor queue | N190–N191 |
| Publish | publisher assigned per content; cover/take-over; 10-minute grace then "Did it go out?"; Manager decides on help | no silent missed uploads | N124, N134, N171, N179 |
| Publish tab | order of the uploader work; uploader, collaborator, note, connections | easier upload | N186 |
| Tab principle | every drawer tab: step buttons first (green done / blue your turn / grey not yet), then info, then credits of that tab | consistent screens | N187 |
| Reports | one Reports button with tabs; removed KPI, Employee Report, Bulk schedule, How it works | simplicity | N184–N185, N191 |
| Setup | one Setup page with tabs (Channels, Templates, Shows, Platforms, Sponsors, Team & permissions, External people); list + add/edit inline | one place for setup | N192 |
| New Content | side drawer, same script paper as Editorial | one editing experience | N193 |
| Time zone | everything Asia/Dhaka, shown as BST; live clock on Rundown | Bangladesh newsroom | N194 |
| Home panel | personal tasks only (automatic content tasks withdrawn) | panel filled up with noise | N164–N166 |
| Notifications | only people connected to the content; sound switch; created by DB triggers | less noise | N119, `notify_connected_only.sql` |
| Photo cards | own ID series, no publish check, designer cannot approve own card, template fields required, version history | design workflow | N151–N162, `photocard-*` notes |
| Podcasts | series list, season/episode auto number, crew notices 48/24/0/168 h | studio preparation | N181–N183 |
| Realtime | auto refresh for everyone, typing protection, catch-up | many people on one rundown | N159, `realtime-sync-note` |
| Design | DESIGN STYLE 2 default, style 1 kept; dark + light | owner taste | N174–N175, `design-styles.md` |
| Sidebar | floating, grouped by daily work → people/things → setup → reports | fast navigation | N176–N178 |
| Dependencies | Next 16.4.6 (Nov 2026 security release) | security | N163 |
| Security and SaaS | private security review and business plan are NOT in the public repo; repo to go private | protect plans | `docs/notes/HANDOVER.md` §6 |

## Ideas decided "later" (not rejected)
Tasks system, Telegram bot, YouTube/Facebook view counts, Graphic Design page, QC & Audit and Credits tab insides, Photo Card editor, italic text in scripts, file sharing, chat, professional newsroom ideas, account shift preparation. See `docs/notes/roadmap.md`, `future-ideas.md`, `docs/open-tasks.md`.
