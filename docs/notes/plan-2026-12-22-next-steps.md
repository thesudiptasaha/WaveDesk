# Agreed plan after N196 (owner answers, 22 Dec 2026)

All of this is decided. Work is done one task at a time. All tasks of this round go on ONE git branch (`dec22-work`); the owner pushes it, tests it on the Vercel Preview, then it is merged to main. Each task has its own N-number and tracker row. The owner runs the SQL himself in the Supabase SQL Editor; Claude writes the SQL files.

## Order of work
1. **N197 Rundown type tabs** (built, see tracker)
2. **N198 Notice button to the sidebar**
3. **N199 Task assign** (needs SQL)
4. **N200 Notification rules** (needs SQL)
5. **Android APK** (wrap the live website)

## 1. N197 Rundown type tabs
Replace the old Videos | Photo Cards | All switch above the Rundown. Tabs: All | Explainer | Live (Live + Recorded Live in one button) | Package | Short | Show / Podcast (Show + Podcast in one button) | Photo Card. Each tab shows a count; type tabs and the channel filter work together.
- "Short video" is NOT a new content type. Short tab = UNCUT + SOT contents, plus any content that has a short clip due on the chosen days. Short clips are the existing "Shorts" feature: a main video's Publish tab can hold several short clips (each with its own On Video Text and publish time).
- On the Rundown, a row that is there only because of a short clip (the main video is on another day) shows the clip's On Video Text instead of the slug. UNCUT/SOT rows keep their slug (they have no On Video Text of their own).
- The choice is saved per user in the browser.

## 2. N198 Notice button to the sidebar
The Notices button moves to the sidebar next to the Home items (under Rundown) with a red unread count; it opens the same notice window. Remove it from the old place.

## 3. N199 Task assign
- Any active member can give a task to any other active member (not external people, not himself).
- The task shows in BOTH task lists. The giver may change or cancel it. The receiver gets a notification. A task has a date and time limit (due).
- A task can optionally be linked to a content (shown as a content ID chip that opens the drawer). (The owner also said "assigned contents can be seen in the task list": this is done by linking, not by automatic listing. The automatic listing of all content work was tried in N165 and withdrawn.)
- When the task is done it stays as "Done" in both lists and both see who did it and when.
- Replaces the older "Phase 3a" in `home-todo-panel-decisions-2026-11-22.md`. Needs SQL (new columns/rules on personal_tasks or a new table, RLS so the giver can read it, triggers, notifications). Before the SQL: read-only queries of the live definitions.

## 4. N200 Notification rules
Today everyone named on a content gets a message for EVERY status move. New rule: a notification only for
1. you were assigned a role on a content;
2. it is your turn (script submitted for approvers, ready for shoot, assign editor, video review, ready to publish);
3. work came back to you (Send Back, revision request);
4. a problem: On Hold, Dropped, Re-Shoot, publish time changed (to every crew person of the content);
5. a task was given to you;
6. a new notice.
All other step news stops. Changes the DB triggers notify_content_update / notify_content_insert (SQL, run by the owner).

## 5. Android APK
Wrap the live website as an APK (Capacitor or a Trusted Web Activity) that the owner gives to every user; they sign in and use it. It opens the live site, so web updates are also app updates. Limits to explain at that step: push notifications are limited in this kind of wrapper; the APK needs a signing key that the owner must keep safe (never in the repo or in chat); the app depends on the website being online.

## Documentation rule (22 Dec 2026)
Everything lives in this repo (docs/, docs/notes/, docs/migration/, sql/). Nothing must exist only in the Claude Project or in a chat. Each task ends with: tracker row, progress-log entry, and (when behaviour changed) `docs/migration/business-rules.md`, `feature-catalog.md` and `api-contract.md` updates.
