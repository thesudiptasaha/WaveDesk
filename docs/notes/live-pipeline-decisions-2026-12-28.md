# Live, Recorded Live and the script rule - decisions (N217, 28 Dec 2026)

Agreed with the owner on 28 Dec 2026.

- **Script is a required step only for Explainer and Package.** SOT, SHOW, RECORDED LIVE (and PODCAST, as before) go Draft -> Ready for Shoot with one button, no Submit Script / Approve Script. The script can still be written (Script tab stays). Contents already waiting in "Script Submitted" are still approved the old way.
- **LIVE:** Draft -> Ready for Live -> Start Live (status On Air) -> Finish Live (Published). No script approval. "Undo Start Live" returns to Ready for Live. Hold and Drop are not offered while On Air.
- **RECORDED LIVE:** Ready for Shoot -> Shooting -> Assign Editor -> Editing -> Video Review -> (approve) Ready for Live -> Start Live -> On Air -> Finish Live -> Published.
- **Who presses Start Live / Finish Live / Undo:** Owner, Managers, Producer, Production Manager, Live Video Switcher (`canRunLive`).
- **Who presses "Ready for Live" from Draft (LIVE):** Manager/Owner, "Write & Edit Scripts", Producer, Production Manager.
- Finish Live goes straight to Published (no Ready to Publish, no Scheduled). `went_live_at` = the Start Live time; the publisher can still add links on the Publish tab afterwards.
- New columns `contents.live_started_at`, `contents.live_finished_at`. New statuses are plain text (no database rule lists statuses).
- Where the buttons are: Publish tab steps for LIVE and RECORDED LIVE (Ready for live, Start live, Finish live); the Script tab step for LIVE says "Ready for Live".
- Notification: "Ready for Live" tells the Producer, Production Manager, Live Video Switcher and Owner/Managers (skipped with a notice by the SQL if the live function text differs).
- Not changed: the Writers page still lists Drafts of every type; reports are not changed for the new statuses.
- Database part: `sql/2026-12-28_live_pipeline.sql` patches `guard_contents_update` (strict, rolls back if the anchor text is not found exactly once) and `notify_content_update` (tolerant). Tested on the stub for patching and re-running; the real status checks are tested by the owner after the SQL is run.
