# Studio locations list - decisions (N215, 28 Dec 2026)

- Setup has a new Locations tab (Owner and Managers): add a place, remove a place. Names are unique ignoring letter case, up to 120 characters.
- Table `studio_locations` (`sql/2026-12-28_studio_locations.sql`): everybody active reads, only Owner/Managers add and delete.
- The Drawer shoot Location field: when the list has places it is a picker with the list plus "Other..." (then a text box). Old free-text values that are not in the list show as "Other" with the text filled in. When the list is empty the old text box with suggestions from past contents stays.
- `contents.shoot_location` is still free text. Removing a place from the list changes no content.
- Not done here: the Shoot entry form (Production page) still has its own free text place box; it can use the same list later.
- Tested on the PostgreSQL stub: manager adds, a duplicate with other letter case is refused, a blank name is refused, a writer reads but cannot add or delete, another organisation sees nothing.
