# N221 - Daily Summary report (2026-12-28)

Branch: `daily-summary`. SQL: `sql/2026-12-28_daily_summary.sql` (run BEFORE the code is pushed).

## What the owner asked
One PDF a day for management, at most 2 pages, 4 tables: (1) scripts submitted today, by type and by writer; (2) contents shot and audio recorded (Explainer, Package, Live, Recorded Live only); (3) videos edited by type and by editor; (4) how much was published, by type. Today or a date range. English.

## Decisions (owner)
- Audio recording = only the Package Recording step (N220). Other types are not audio.
- Shot = day of Finish Shoot (Explainer, Recorded Live), Finish Recording (Package, shown as audio), Finish Live (Live).
- Script submitted = first Submit Script press (a returned and resubmitted script is counted once).
- Edited = day of Submit Video (Editing to Video Review, first time); range: today or picked dates.

## How
- Rows come from work_report() (scripts, edits), work_report_publishing() (published) and the new work_report_daily_shots() (shot). `lib/dailySummary.js` (pure) builds the tables; `WorkReportPage` has the new kind `daily` and prints with the same A4 paper as the other reports.
- Permission: same as the other work reports (Owner, Managers, Producers, Production Managers).

## Limits
- A shoot is counted by its finish time only; a shoot that started yesterday and finished today counts today.
- Package optional video shoot (not built yet) is not counted anywhere.
- Page count depends on the number of writers and editors; a normal day fits on one page.
