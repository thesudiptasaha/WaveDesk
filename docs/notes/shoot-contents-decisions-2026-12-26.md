# Shoot entries with their own content ID - decisions (N206, 26 Dec 2026)

- A shoot added on the Production page is "a shoot with no type". It gets a WAVECON- content ID at once. No pipeline steps. Start shoot / Finish shoot are always available (with or without a script) and save the times.
- Make content: any time. The type is chosen then (studio types only). The same ID, shoot times, place and notes move into the content. Start step: Assign Editor if already shot, Shooting if shooting, Ready for Shoot if planned.
- Why the entry stays in `shoot_entries` until Make content: a type-less row in `contents` would show up in the Rundown, "needs attention" lists, realtime and exports. The ID is the same either way, so the user sees one content.
- The Kind field (audition, own video, test shoot) is gone; old values stay in the table but are not shown.
- Known limit: the Draft made by Make content uses one counter number first, so a number is skipped.
- SQL: `sql/2026-12-26_shoot_entry_id.sql`. Rollback is in its header.
