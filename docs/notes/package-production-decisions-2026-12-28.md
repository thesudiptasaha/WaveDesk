# N219 - Package shoot step and content-type picker in reports (2026-12-28)

Branch: `package-production`. SQL: `sql/2026-12-28_package_shoot.sql` (must be run BEFORE the code is pushed/deployed).

## Decisions (owner)
- Package gets Start Shoot / Finish Shoot like the other video types (owner chose this over a report-only workaround).
- The Production page and the Production report include Package.
- Every report (Writers, Video Editors, Production, Publishing) lets the user choose which content types to include before generating/printing.

## How
- `CONTENT_TYPE_CONFIG.PACKAGE`: `skipsShoot:false`, `afterScript:'Ready for Shoot'`; crew columns camera operator, production manager, sound recordist, data wrangler are no longer hidden (teleprompter, light, set, makeup, multimedia journalist stay hidden).
- DB: the only hard-coded place is `guard_contents_update` (approval target status); patched with an exact-once anchor replace, marker `package shoot (2026-12-28)`.
- `PRODUCTION_CONTENT_TYPES` adds PACKAGE. Old Packages that were never shot have no shoot time, so they do not flood the Production page.
- `lib/reportTypes.js` (pure): `reportTypesIn`, `filterByTypes`, `typesText`; `WorkReportPage` filters loaded rows by the picked types, so the people chips, tables and printed paper all follow. Empty pick = all types.

## Limits
- Packages already in Assign Editor / later stages are not moved back.
- The chips list only types that exist in the loaded period.

## Update N220 (same day): Package is recorded, not shot
- Owner: a Package is normally an audio recording by a voice artist; only some Packages need a video shoot of a part with a separate presenter. So Start/Finish Shoot became Start/Finish Recording for PACKAGE (same statuses and times in the database; `statusLabel` in `lib/core.js` shows Ready for Recording / Recording).
- Allowed: Voice Over Artist (named in the column or with the role), Sound Recordist, Producer, Production Manager, Manager/Owner. No Camera Operator needed.
- SQL `sql/2026-12-28_package_recording.sql`.
- Owner chose: after Recording, an OPTIONAL Video Shoot stage. Not built yet; needs its own design (how it is switched on, who, which times).
