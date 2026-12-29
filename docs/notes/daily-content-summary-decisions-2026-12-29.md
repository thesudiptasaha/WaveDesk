# Daily Content Summary (N227), 29 Dec 2026

Owner request: a custom report for management, named "Daily Content Summary". It has to be easy to read at a glance, all on ONE page. The Daily Summary stays as it is.

Decisions
- New report kind `content` next to the other kinds on the Reports page (button label "Daily Content Summary").
- ONE day only, never a range. Chips Today (default), Yesterday and a date picker (no future dates).
- Published data is ONLY the previous day (day before the chosen day). The chosen day's own published data is not shown and is not read.
- Layout (one A4 page, `.wr-onepage` in `app/layout.js`): header (day, published data of, generated), four big number tiles (Scripts submitted, Productions, Videos edited, Published on the previous day), then two columns. Left: scripts by writer, productions, presenters and voice artists. Right: published on the previous day (per channel and type), videos edited by editor.
- Counted types are the same as in the Daily Summary; the Published table counts Explainer, Package, Live and Recorded Live.
- Type chips are hidden for this report.
- No SQL: the previous day uses the existing `work_report_publishing` RPC; rows are tagged `_src: 'prev'`.
- Limit: about 20 people per table fit on the page; more would flow to a second page.
