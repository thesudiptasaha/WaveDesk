# MASTER CORRECTION - agreed list (N209, 27 Dec 2026)

Branch: `master-correction`. Every item below was discussed with the owner and agreed. Work goes category by category, one commit and one patch per step. The owner checks everything on the Vercel preview, then it is merged to main.
Explainer pipeline is already correct. The pipelines of the other content types will be corrected one type at a time (details come from the owner later); Live and Recorded Live are below.

## A. Shorts / reels
1. Video editors enter their shorts on the Post-Production tab (on-video text, title, description). Many shorts per content.
2. The Publish tab shows those shorts. The publisher adds links and may edit title and description.
3. One short has one link per platform (YouTube, Facebook ...). A short is shown on the Rundown when a link is set for a platform, at that platform's publish time.
4. Rundown shows the short's own title (as much as fits the column), not the original content slug. Same for reels and uncut.

## B. Script and writing screen
5. Post-Production tab gets a "View script" button.
6. Script is mandatory only for Explainer and Package. Other types: no Script / Approve Script step in the pipeline, but writing is still possible.
7. Word count and on-air minutes update live while writing. Toolbar and script header are sticky; only the body scrolls.
8. "Focus mode" button: full screen writing area with word count, time, writer, ID, title, slug, channel and nothing else.

## C. Pipelines
9. Live: no Approve Script. Start Live and Finish Live (like Start/Finish shoot). After Start Live the status is "On Air" until Finish Live.
10. Recorded Live: Shoot -> Edit -> Video Review -> Start Live -> Finish Live.
11. Other types: owner gives the steps later.

## D. Input forms
12. Uncut and SOT: one or more speakers ("+ Add speaker"): name, identity, designation, political designation. Plus place and date/time of the shoot (once per content).
13. More than one presenter or voice-over artist can be chosen in the same dropdown. Stored in the same name column, separated by commas (no SQL). Rundown shows up to 3 photos side by side, then +N.
14. Publish date/time stays empty on create. Contents without a time go to an "Unscheduled" section of the Rundown.

## E. Tables and Rundown
15. Production, Writers, Post-Production tables: ONE "Credit" column (photo + name) with the people that belong to that page's work. No double photos.
16. Rundown, Package: the voice artist's photo, not the presenter's.

## F. Drawer clean-up
17. Publish tab: remove "File links", remove research and script-writer name cards, add the video editor card, compact so all fits in one view.
18. Post-Production tab: remove "Files from Production" (the "Files received" button stays). Data columns stay in the database.

## G. Pages and Setup
19. Notice and Directory become pages (sidebar entries) instead of floating windows.
20. Directory = Staff Directory + "Digital Asset Directory": title, category (graphics assets, archive footage, software repository ...), path or link, note, Copy button. Owner and Manager write, everyone sees.
21. Setup: studio locations list. The shoot location dropdown shows the list plus "Other" (free text for outside shoots). Old free-text values stay.
22. Remove the "My Work" button from every profile.

## H. Reports
23. All reports in English: headings, text, dates and digits. The script print paper stays as it is (it is not a report).
24. Production report keeps showing the count per content type per day (already so).

## Build order (one commit + patch per step)
1 small no-SQL fixes (drawer clean-up 17-18, My Work 22, English reports 23, Publish date 14 UI part) -> 2 Credit column + Rundown photos (15-16, 13) -> 3 script editor (5-8) -> 4 Notice / Directory pages + Asset Directory (19-20, SQL) -> 5 Setup locations (21, SQL) -> 6 shorts (1-4) -> 7 pipelines Live / Recorded Live / script rule (6, 9-10, SQL) -> 8 Uncut/SOT speakers (12, SQL) -> remaining types.
