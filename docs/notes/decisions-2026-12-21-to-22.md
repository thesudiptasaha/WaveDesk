# Decisions 21-22 Dec 2026 (N180-N196)

(Moved from the Claude Project into the repo on 22 Dec 2026.)

## Work Report (N180, 21 Dec)
- Page "Work Report" in the Reports group; Manager/Owner only; flag `work_report`. Writers and Video Editors reports. Quick ranges (Today, Yesterday, Last 7 days, This month, Last month) or own Dhaka dates. Person chips. Live A4 preview + Print.
- Numbers come from each content's status log: script submitted = FIRST "Script Submitted" step; approval = first step leaving Script Submitted for a real status, with approver name; editor work = FIRST "Editing -> Video Review" step. Person = content's Writer / Video Editor field (fallback: who pressed the button).
- Editor buckets: Explainer, Uncut, Reel (= number of short clips, credited to the content's editor), Other. Work Report later got one column per type, estimated duration (words/130 per minute), working days (v3, N185).
- Database: `sql/2026-12-21_work_report.sql` (later v2, v3; v3 current): read-only function work_report(p_from, p_to), manager only. Read-only check before: 661/661 script contents had a submit entry; 582/601 contents at/after Video Review had an Editing -> Video Review entry.
- Ideas not built: saved named teams, Facebook/YouTube view counts (YouTube plan: daily snapshot, Manager/Owner only, Drawer first; postponed), more report types.

## Podcast and reports (21-22 Dec)
- Reports as pages (not pop-ups); new Production Report (shot, audio recorded, scripts submitted). Done in N184-N185.
- PODCAST: always a video podcast; NO script and NO script approval (the script box holds the "Discussion topics"); Draft -> Ready for Shoot with one button for Managers/Owner and people with Write & Edit Scripts; Work Report groups Show and Podcast. Podcast list in Setup > Shows (Owner, Managers, Producers); slug is a drop-down of active podcasts; Season and Episode prefilled with last + 1; same podcast + season + episode cannot repeat; tag "S2 · E5". Guest data (guest name, phone) NOT built yet.
- Crew notices (N183): Planned shoot (PODCAST) set by Owner/Manager/Producer/Production Manager; in-app message when the time is set or a crew person set/changed: Set Designer (2 days), Light Designer (1 day), Makeup Artist (no lead), Graphic Designer (7 days, only episode 1). Late = red mark + "LATE NOTICE", nothing blocked; outside crew: "Tell by phone" + "Mark as told". No automatic second reminder (no scheduler).
- Limits: renaming a podcast does not change old slugs; two people creating the next episode at the same moment get the same number and the second save is refused; season/episode cannot be edited in the Drawer; "Crew to tell" lists only podcasts on the Production page.

## N185-N192
- N185 one Reports button (tabs Production Report, Work Report); removed Bulk schedule, KPI, Employee Report, How it works; Work Report one column per type, Reel count, estimated duration, working days.
- N186 Drawer Publish tab as a form in the uploader's order: Writer / Uploader / Publisher; Content type, Slug, ID; Channel, Time, Platform, Connections; Title, Thumbnail text; Description; Hashtags, SEO; Collaborator, Sponsor, Sponsor type; Published links; Note for Publisher. Uploader is a separate field; Connections link to other contents; Sponsor and Sponsor type are read-only here.
- N187 tab principle: every Drawer tab: (1) a row of step buttons that turn green when done; (2) the information the responsible person needs; (3) last, the credits of the people of this tab. Production steps: Production ready?, Start shoot, Play script, Finish shoot, Files delivered.
- N188 planned shoot start/finish for every type, separate from actual times; only Owner, Manager, Producer, Production Manager edit them (one box would make the app think the shoot had started).
- N189 Production page day table. N190 Post-Production page: Assign Editor, Editing, Video Review, ordered by publish time (no time last, late in red); duration = estimate from script length; visible to Owner, Manager, post roles and people who may assign/review videos. N191 four columns: Publish time + Status + Duration, Slug Name + ID, Credits (Writer, Presenter, Voice Artist, Video Editor), Action; Rundown Export and Database Backup moved into Reports > Export & Backup. N192 one Setup page with tabs Channels, Templates, Shows, Platforms, Sponsors, Team & permissions, External people.
- N193 New Content as a side drawer with the same script paper and editor (italic stays unsupported). N194 Rundown shows today's date and the live Bangladesh time. N195 migration documentation pack (`docs/migration/`). N196 Writers page (see below).

## N196 Writers page (22 Dec)
Sidebar page only for active members with the Research & Script Writer role tick (Owner/Managers only with the tick). Tabs My scripts / All writers' scripts. Stages Returned (with the reason), Draft, Waiting for approval, Approved (last 14 days). Table with stage and publish time, Slug + ID, script words and length, return reason or approver, actions; New Content button. UNCUT and PHOTO CARD are left out.
