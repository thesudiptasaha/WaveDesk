# Script editor: fixed header, live count, Focus mode, View script - decisions (N213, 28 Dec 2026)

- While writing (Script tab and New Content), a small paper header (channel, title, writer, date, ID) and the toolbar (B, U, H) stay fixed on top while only the text scrolls (`.script-sticky` in `app/layout.js`). The big printed-look header is still used for reading and printing.
- The toolbar shows "N words · m:ss on air" and it changes with every key (130 words a minute, same rule as the rest of the app).
- "Focus mode" (toolbar button, Esc to leave): the editor opens on a full screen paper. Top: channel, title, slug, writer, date, ID, and the word count and time. Nothing else but the editor. It is the same editor, so nothing is lost when going in or out. It works in a portal on the page body, so the drawer animation cannot break it.
- Post-Production tab: "View script" button (with word count and time) opens the script on paper, read only. The button is disabled when there is no script.
- Script is mandatory only for Explainer and Package: this is a pipeline rule, it comes with the pipeline step (not part of this one).
- No SQL.
