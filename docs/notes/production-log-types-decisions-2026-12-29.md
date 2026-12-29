# N224 - Production log and report types (2026-12-29)

One commit with N224 to N226, pushed straight to main. SQL: `sql/2026-12-29_production_and_summary_types.sql` (run BEFORE the code is pushed).

## Owner request
- Production page log counts Explainer, Package, Live, Recorded Live. No Type column. Time column: start and end time. Credit column: Writer, Presenter, Voice artist.
- Production report counts the same four types.
- Daily Summary: a presenter's work counts Explainer, Live, Recorded Live; a voice artist's total work counts Package. (Already how N223 works.)

## How
- `PRODUCTION_LOG_TYPES` in `utils/constants.js`. `buildBoard` (lib/productionBoard.js) puts only those types in the log; a LIVE content enters the log by `live_started_at` (end `live_finished_at`).
- `fetchProductionRange` also fetches LIVE contents whose live start is in the range (an OR of the shoot range and the live range).
- Files follow-up is unchanged for every type: SOT, Show and Podcast with files pending or a file problem stay in "follow-up" whatever day they were shot (they are just not counted in the log).
- Report: SQL function work_report_production returns only the four types plus shoot entries, Live by live times, and `voice_artist`; the printed report has a Voice artist column.

## Limits
- SOT, Show and Podcast shoots no longer appear in the log or the Production report (by decision).
- A Live that has not gone on air has no start time, so it is not in the log or the report.

## Update (N225, same day)
- The log also counts SHOW and PODCAST (`PRODUCTION_LOG_TYPES`). SOT stays out of the log (its files follow-up still shows).
- Daily Summary presenter table: presenters counted on Explainer, Live, Recorded Live, Show and Podcast (`PRESENTER_TYPES` in `lib/dailySummary.js`); work_report_daily_shots now also returns SHOW and PODCAST (`sql/2026-12-29_production_and_summary_types.sql`). The Productions table of the Daily Summary still counts only Explainer, Package, and Live with Recorded Live.
- The Production report (SQL work_report_production) still counts the four types only; the owner did not ask to add Show and Podcast there.

## Update (N226, same day)
- Owner: the Daily Summary Productions table gets Show and Podcast rows, and the Production report counts them too. Now the log, the report and the Productions table all count Explainer, Package, Live, Recorded Live, Show and Podcast (Live and Recorded Live are one row in the Daily Summary). SOT is not counted anywhere here.
- SQL `sql/2026-12-29_production_and_summary_types.sql` replaces work_report_production in place .
