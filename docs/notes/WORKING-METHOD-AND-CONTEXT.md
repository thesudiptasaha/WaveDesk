# How the work is done and what a new AI must know (written 22 Dec 2026)

Read this together with `docs/notes/HANDOVER.md` (older, still valid for the owner's habits and SQL rules), `docs/RULES.md` and `docs/notes/task-number-tracker.md`. This file describes the way of working that is in use since December 2026, when the coding agent "Antigravity" was no longer used and the assistant (Claude) wrote the code itself.

## The owner
Non-technical, speaks Bengali (also Banglish, English). Explain in simple Bengali. All app UI text is English. Time zone Asia/Dhaka. He decides every design; the assistant asks questions (with the question tool) until things are clear, then builds ONE thing at a time.

## Standing rules
- Discuss before building big things: real use, problems, honest limits. No SQL and no code until a clear yes (the owner may say "করো", "merge", "মার্জ নাও").
- Never ask for or accept passwords, tokens or API keys in chat. GitHub login is typed only on GitHub's own page. API keys and the Supabase secret are set by the owner himself in Vercel Environment Variables. The assistant cannot push to GitHub; the owner pushes in PowerShell.
- Commits: ONE line, no trailer lines, no Co-Authored-By. Author `Sudipta Shaha <thesudiptasaha@gmail.com>`.
- Docs must not mention rescheduling history. The owner ticks Team Presenter himself. Say NO to any agent "upgrade" offers.
- Code rules: `docs/RULES.md` (Supabase calls only in `services/`, pure logic in `lib/` with 2-3 examples in comments, constants in `utils/constants.js`, features in `utils/features.js`, no new packages without a named exception). Every task ends with `npm run build` and `npx eslint --no-eslintrc -c docs/check-undefined.eslintrc.json app components lib services utils --ext .js` = 0 errors. Tests are `tests/nNNN-*.mjs`, run with `node`.
- SQL: the owner runs it in the Supabase SQL Editor; the assistant writes a `.sql` file in `sql/` (first line `-- already run live ...` once the owner confirms) and ALWAYS hands the file to the owner. Before SQL about triggers or functions, ask for a read-only query of the live definition (live definitions may have CRLF line endings; patch with single-line matches and a match-count check).
- Private documents (business plan, security review, SaaS/pricing plan) are deliberately NOT in this public repo. They stay with the owner (and in the old Claude Project) until the repo is private.

## Standard flow of a task
1. Question round (if needed) -> agreed design written down.
2. Build on a branch (all tasks of a round go on one branch, e.g. `dec22-work`), tests, build, ESLint.
3. Docs in the same commit: tracker row (`docs/notes/task-number-tracker.md`, also the "next usable number" in its header), `docs/progress-log.md` entry, and for behaviour changes `docs/migration/business-rules.md`, `feature-catalog.md`, `api-contract.md`.
4. ONE commit, owner pushes the branch, the assistant verifies on GitHub (hash, author, one-line message, files changed, `package.json` / `package-lock.json` untouched).
5. Owner tests on the Vercel Preview (a test list is given) and says "পরীক্ষা শেষ" (or "merge"). Then merge to main (fast-forward only), tracker hash commit "Docs: tracker - NNN merged to main", owner pushes main, assistant verifies.

## Assistant environment (how the assistant works, may differ with another AI)
- The assistant works in a private Linux workspace with a clone of the repo (`/tmp/wdv`) and PostgreSQL 16 stub for SQL tests; it cannot reach the live site or database.
- It reaches the owner's PC through the Claude desktop app "device bridge": the repo folder on the owner's PC is `D:\WORK - SUDIPTO\GITHUB\WaveDesk` (previous PCs: `I:\WORKING\GITHUB\WaveDesk Development`, earlier `D:\WORK - SUDIPTO\GITHUB\WaveDesk` on another machine). The folder contains an untracked `REFERENCES/` folder that must never be committed.
- Patch flow: edit in the workspace clone, commit there, `git format-patch -1`, copy the patch to the PC folder, `git am --3way --keep-cr <patch>` on the PC branch (conflicts in the tracker/progress-log are solved by keeping both sides), delete the patch and `.git/*.lock` files (file deletion needs the owner's permission on the connected folder).
- Any other AI can simply edit the PC repo directly.

## Current state (22 Dec 2026)
- main on GitHub: N196 (Writers page) and the migration documentation pack N195 are merged. Branch work in progress: N197 and following, see `docs/notes/plan-2026-12-22-next-steps.md`.
- Open for the owner: run `docs/migration/tools/export-live-schema.sql` (read-only) and return the two JSON files so that `docs/migration/data-model.md` can be generated; Preview tests of N189-N197.
- Backlog: QC & Audit and Credits tab insides, Graphic Design page, photo-card tabs on the new flow, Photo Card in-app editor (paused), guest data for PODCAST, YouTube/Facebook views, people-by-id, italic in the script editor, security/SaaS plan, Tasks system phase 3b, moving the direct Supabase calls out of `app/page.js` into `services/` (migration step 1).

## Where things are
| What | Where |
|---|---|
| Rules and business logic for a backend rebuild | `docs/migration/` (README first) |
| Decisions by topic | `docs/notes/*.md` (list in `docs/notes/README.md`) |
| Task numbers and commit hashes | `docs/notes/task-number-tracker.md` |
| Every database change | `sql/*.sql` |
| Mockups | `docs/design/` |
