# Production page - decisions (26 Dec 2026, N203)

Owner's request (summary): make the Production page table simpler; the 5 buttons of the Drawer's Production tab must be in the table rows; what is still to be shot stays at the top (no matter how old or how far in the future), what is shot moves to another section below; a number column in "Today's production" so one glance tells what and which type was shot or recorded today or in a time range; the Daily Production Report on the same page; columns Production Manager, Producer, Writer, Presenter; a way to add shoots that have no content (audition, own video, test shoot) so a content can be made from them easily; a Producer who opens the page sees all shooting data. Every page now gets its own git branch (this one: `production`).

Decisions (owner answered the questions):
- Shoot entries are a separate light list (table `shoot_entries`), not contents. Later a "Make content" button makes a content from one.
- To shoot order: today first, then older days, then future days.
- Time range of the production log: today by default, plus Yesterday, Last 7 days and a custom from-to.
- Daily Production Report: in Reports and also on the Production page.

Design choices made while building (change if the owner wants otherwise):
- The table has 4 columns (Time, Shoot, Crew, Steps); the Makeup column and the separate Status column were dropped (a small chip under the time shows the state).
- The order of the sections: To shoot, Today's production, Files follow-up (only when there is something), Daily Production Report (button to open).
- Camera Operators may add and run entries, but only Owner, Manager, Producer and Production Manager see "Make content".
