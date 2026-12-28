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

## Update (2026-12-28, same day, after the first test)
- Scripts table: only Explainer and Package (no Live, Recorded Live, SOT ...).
- Table 2 is now called "Productions": rows Explainer (video shot), Package (audio recorded) and Live + Recorded Live counted together (Live finished / video shot), one table with a total.
- Videos edited: Recorded Live and Uncut are not counted.
- Published: one row per page (the 7 channels of the studio; any other channel name found is added at the end), each row = Explainer + Package + Live + Recorded Live together, header says "(Explainer, Package, Live and Recorded Live)".
- Print layout: at most 2 tables on one page, so tables 1-2 are on page 1 and tables 3-4 on page 2. A very long table can still run onto the next page.
