# Short clips move to Post-Production - decisions (N216, 28 Dec 2026)

- Same data as before (`contents.shorts`), no SQL. Shown by `components/ui/ShortsPanel.js` in two views.
- Post-Production tab (editors): add a short with Title, Description and Text on the video; change them; delete a short.
- Publish tab (publisher): sees every short; may fix Title and Description; chooses platforms; pastes one link per platform; sets the publish date and time; marks Published. The Publish tab no longer has the add form.
- Link storage: `links` = { platformId: url } inside each short. The old single `url` and `platform` are still read, so old shorts keep their link.
- Description is stored in the old `caption` key, so old shorts show correctly.
- Rundown: a short's line shows its Title once at least one link is set; before that the plain note ("Short clip 2 of 3, cut from the main video").
- Not changed: report counts (shorts_count = number of shorts), the "+ Add platform" shortcut that lived in the old short form (platforms are added in Setup).
- Tests: `tests/n216-shorts.mjs`. The Drawer needs the database, so the real check is after merge to main.
