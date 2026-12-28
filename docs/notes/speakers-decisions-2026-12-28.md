# Speakers of Uncut and SOT - decisions (N218, 28 Dec 2026)

Agreed with the owner on 28 Dec 2026.

- Uncut and SOT contents have a list of speakers: Name (required), Identity, Designation, Political designation (all three optional). Up to 20 speakers.
- Stored in the new column `contents.speakers` (jsonb list). SQL: `sql/2026-12-28_speakers.sql`; trigger `contents_speakers_guard_trg` checks the shape and who may change it.
- Place and date/time of the shoot are NOT new fields: the existing Location and planned/started shoot times are used (once per content).
- Where: Production tab, under the shoot card (Location and times). Post-Production tab shows a read-only list with a Copy button per speaker ("Name, identity, designation, political designation" in one line) for lower thirds.
- Who may change the list = who may change shoot times: Owner, Managers, Producer, Production Manager, Camera Operator, the camera operator named on the content (database only), and the Multimedia Journalist on an Uncut.
- A speaker is added with the "+ Add speaker" form (name required); existing speakers are edited field by field; a name cannot be emptied (remove the speaker instead).
- Not done here: speakers are not shown on the Rundown card or the printed script paper.
