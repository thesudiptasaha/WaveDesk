# Uncut and Vox Pop: Vox Pop type and field entries (N228), 31 Dec 2026

Owner's words (30 Dec): the person who adds an Uncut is the Multimedia Journalist. Footage shot -> straight to video editing; one editor trims, adds graphics and submits the video. People: Multimedia Journalist (normally also records sound and runs the camera), Video Editor group, Uploader, Publisher. The editor also does the rest of post production (sound mixing, colour). New type Vox Pop with the same steps as Uncut. One entry holds many Uncut / Vox Pop contents: a journalist collects several at one place or event in a day and hands them in together; one editor edits them all and prepares them to be published at different times. Easy input from outdoors.

Owner's answers (31 Dec)
1. Rundown shows only the clips (separate rows), not an entry card.
2. One entry may mix Uncut and Vox Pop.
3. The entry's editor is the default for its clips; a clip can have another editor.
4. Uncut and Vox Pop are not counted in the Daily Summary or the Daily Content Summary Videos Edited table, nor in the Production log or report (owner's correction, 31 Dec: the first answer said "count in Videos Edited"). They are counted only in the Video Editors work report.
5. Slug name is not mandatory for either type; the Rundown shows the title line by default; with no title it shows "Uncut" / "Vox Pop" plus the event, location or person.

Built
- VOX POP = same configuration as UNCUT (`CONTENT_TYPE_CONFIG`), amber colour, in the Short Rundown tab, speakers list, report labels. `isUncutLike(type)` replaces every `=== 'UNCUT'`.
- Database: type rule, `field_entries` (RLS like podcasts, plus Multimedia Journalist), `contents.field_entry_id` with a type check, and the three live functions now say `in ('UNCUT', 'VOX POP')`.
- Field entry form (`FieldEntryModal`): place or event, channel, journalist (defaults to the creator), optional default editor, note, many clips (type, optional title, optional person), "Footage is shot" sends all clips to editing. Publish time stays empty (Parking Zone) and is set clip by clip.
- The creator becomes the Multimedia Journalist when he has that role (already so in the New Content form; the entry form does the same). A Manager who is not a journalist picks one.
- Post production: the Video Editor does sound mixing and colour; those credit fields stay hidden for both types.

Defaults taken (owner did not decide; change on request)
- The Uploader is the existing Publisher role, no new role.
- Entry form is a normal responsive form (works on a phone); no separate mobile screen.
- Published table of the Daily Summary still counts only Explainer, Package, Live and Recorded Live (owner's earlier rule).

Built in N229 (31 Dec): the Entries tab (list with counts), change the editor of a whole entry (only clips not editing yet and still on the old editor follow), edit place and note, delete an entry (Owner and Managers; the clips stay, only the link is removed; owner's answer: the list lives inside the Field entry window), the entry line in the drawer.

Not built yet
- Moving a clip from one entry to another, adding clips to an existing entry.
