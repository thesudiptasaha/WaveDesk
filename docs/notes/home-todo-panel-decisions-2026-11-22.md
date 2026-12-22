# Home "Today's work" panel (to-do list) - decisions (owner, 22-25 Nov 2026)

(Moved from the Claude Project into the repo on 22 Dec 2026. Later change: on 22 Dec 2026 the owner asked for tasks that any member can give to any other member, see `docs/notes/plan-2026-12-22-next-steps.md` item 3; that replaces the "Phase 3a" below.)

Phase 1 is BUILT and live (commit 630aec2, N164, tested OK by the owner 24 Nov 2026). Phase 2 (automatic content work in the panel) was built (N165, e841c69), then WITHDRAWN by the owner on 25 Nov 2026 and reverted (N166, ae10478). Phase 3a (tasks given by someone, recorded by the receiver) was decided on 25 Nov 2026; phase 3b is still open.

First real step of the Tasks system (see tasks-system-notes.md) and the Home page idea (home-and-print-notes-2026-11-02.md).

## Request
Every user sees on the Home page, in the empty space to the RIGHT of the Rundown, a "Today's work" list: what is pending today, what is done. Users add their own tasks. Some tasks repeat daily, weekly or monthly. Goal: no work is missed.

## What phase 1 does (built, stays)
- Panel: right column (now 340 px, sticky) at screens >= 1536 px; collapsible bar above the Rundown on smaller screens (collapsed by default on phones, choice remembered). Only one panel is mounted at a time. Page width is one common 1500 px for header, filter bar, rundown and panel (N168).
- Sections: Pending now (overdue red first, then today, undated last) / Later (one-time tasks in the next 7 days, "+N more later") / Done today.
- Own tasks: title (200), note (1000), date, time, content ID chip, tick and un-tick, edit, delete, stop repeating.
- Repeating: daily (option skip Fridays; a missed daily task is not shown the next day), weekly (weeks run Saturday to Friday; a missed day stays red until the week ends), monthly (day 31 falls on the last day of shorter months; a missed one stays red until the month ends). A tick on a missed occurrence records that occurrence's own date.
- Data: tables personal_tasks and personal_task_done, owner-only RLS (Owner and Managers do NOT see other people's own tasks), max 200 tasks per person, cleanup RPC cleanup_my_task_history. Not in the realtime publication; refresh on open, tab visible, every 5 minutes and at midnight (Asia/Dhaka). Hidden for external members. SQL record: sql/2026-11-22_personal_tasks.sql.

## Phase 2 (automatic content work) - tried and withdrawn, 25 Nov 2026
- The panel filled up with content lines; the owner decided the panel is for personal tasks only. Content work is already visible in the Rundown and in My Work. Do NOT show content-derived work here. If ever wanted again, only a much narrower version (lines where the person's own name is in a slot), only on request.

## Phase 3a (decided 25 Nov 2026, not built; superseded by the 22 Dec 2026 request): tasks given by someone, recorded by the receiver
Real case: user 1 gives user 2 a task verbally and does not record it in the app. User 2 records it himself and names who gave it. It then shows in both people's lists.
- Add-task form gets an OPTIONAL dropdown "Given by" (no toggle). Default "- Myself -". Empty = own task. Filled = a task given by that person. The list has active internal members only (no external crew, not myself).
- Receiver's list: normal task (tick, date, time) with a small chip "From <name>".
- Giver's panel: new section "Given to others" (read-only): receiver name, title, due, Open / Done with time. The giver cannot edit anything, only "Not mine". "Not mine" removes the giver link, the task stays as the receiver's own task, the receiver is told.
- Notifications through the existing bell: giver is told when a task is recorded from him and when it is done; the receiver is told on "Not mine".
- Given tasks are ONE-TIME only. While open, the receiver may change or clear "Given by"; not after Done. Manager/Owner do NOT see given tasks in 3a.
- Needs new SQL: columns on personal_tasks for the giver (member id, not the name) and an assignment state; RLS so the giver can read tasks that name him; trigger rules; notification inserts. Before SQL: ask for read-only queries of the live definitions. The 200-task cap stays per receiver.

### Honest limits
- A verbal instruction has no proof; this is a record, not evidence.
- Reminders at a due time do NOT exist yet: the app has no server timer. Today people see tasks when they open the app; event notifications (given, done) are possible now.

## Phase 3b (not decided)
Time-based reminders (Telegram bot or a scheduled job), team tasks (taken by one person from a group), tasks for several people, Manager/Owner view of given tasks, calendar.
