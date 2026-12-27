# Presenter Screen Name - decisions (N207, 27 Dec 2026)

- Screen Name = the name on the video graphics. Nickname = the name used inside the app. Two separate things.
- Stored in Bangla and English (two fields). Only for people with the Presenter role, staff or external.
- Edited by the presenter himself and by the Owner / Manager (staff) or Owner / Manager / Producer / Production Manager (external).
- Content drawer, Post-Production tab: a chip per presenter; the popup lists Bangla screen name, English screen name, full name, nickname, each with Copy. Empty -> "Screen name not given".
- Also shown on the Team page cards.
- A content has one presenter slot today; the chip code also splits several names written in the field, so it keeps working if more are added later.
- SQL: `sql/2026-12-27_presenter_screen_name.sql`. Rollback is in its header.
