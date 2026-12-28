# One Credit column + Rundown photos - decisions (N212, 28 Dec 2026)

- Cause of the double photo: the person cell drew a photo and then `PersonName` (which draws its own photo) again. Now one component, `CreditList` (components/ui/Shared.js), draws each person once.
- ONE "Credit" column on three pages. Only people that belong to the page's work are shown:
  - Production (shoot log): Prod. Manager, Producer, Writer, Presenter. Production "To shoot" table: Presenter, Camera, Producer.
  - Writers: Writer (always, "Unassigned" when empty), Presenter, Voice Artist. The writer moved out of the Script column.
  - Post-Production: Writer, Presenter, Voice Artist, Video Editor (always, "Unassigned" when empty).
  - A line with no name is hidden unless it is "required".
- One slot can hold several names (comma, semicolon, & or new line) - `lib/credits.js` (`creditNames`, `creditLines`). Several names show one under the other in the Credit column.
- Rundown: up to 3 round photos side by side and "+N" for the rest (`AvatarStack`). The picker still chooses one person; choosing several in the dropdown comes in the multi-presenter step.
- Rundown, Package: the slot shows the Voice Artist (photo + name) instead of the Presenter. Who can change it: same rule as the crew in the content drawer (Producer, Production Manager, Manager).
- No SQL.
