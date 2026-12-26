# Work report in four kinds - decisions (N205, 26 Dec 2026)

- Writers, Video Editors, Production, Publishing are four kinds of one Work Report. Each page (Production, Writers, Post-Production, Publish) shows only its own kind; Reports shows all four.
- Production report = list of all shoots day by day (no per-person grouping). Shoot entries (audition, test shoot) are counted.
- Publishing report = what went out per day: time, platforms, type, name, slug, length.
- Viewers and printers: Owner, Manager, Producer, Production Manager. Export & Backup stays Manager only.
- The old Production Report tab was replaced by the new reports (code deleted).
- Honest limits: real video length is not stored (estimate from script words); only one `published_at` exists, so platforms shown are the planned target platforms.
- SQL `sql/2026-12-26_work_report_v4.sql` must be run before the new kinds work. Rollback: restore the `work_report` guard to `is_manager()` and drop the two new functions and `can_view_work_reports()`.
