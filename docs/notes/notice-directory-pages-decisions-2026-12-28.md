# Notice and Directory pages + Digital Asset Directory - decisions (N214, 28 Dec 2026)

- Notices and Directory are no longer floating windows. They are pages (`activePage` 'notices' and 'directory') with a "Rundown" back button, opened from the sidebar (and from the header menu when the sidebar is off). The old `NoticeModal` and `DirectoryModal` are removed; the content is the same.
- Notices: the sidebar number (unread) goes to zero while the page is open, also when a new notice arrives meanwhile.
- Directory has two tabs: Staff (the old people list, with external people) and Digital Assets.
- Digital Asset Directory = table `digital_assets` (`sql/2026-12-28_digital_assets.sql`): title, category (Graphics assets, Archive footage, Software & repositories, Fonts, Music & sound, Templates, Other), place (a folder path or a link) and a note. Each card has a Copy button for the place and an Open button when the place is a web link.
- Who: every active staff member reads (external people do not). Only Owner and Managers add, change or delete (RLS `is_manager()`). `updated_at` and `updated_by` are set by a trigger.
- Deleting an entry only removes the line in the directory; the files themselves are not touched.
- Tested on the PostgreSQL stub: manager writes; writer reads but cannot write; external and another organisation see nothing; wrong category, empty title and a row for another organisation are refused.
