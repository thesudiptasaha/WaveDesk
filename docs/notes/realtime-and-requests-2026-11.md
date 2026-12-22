# Realtime request (17 Nov 2026) and owner requests of 14 Nov 2026

(Moved from the Claude Project into the repo on 22 Dec 2026. Status: realtime was built as N159; the sponsor tick as N148; the Photo Card workflow as N151-N162. See the tracker.)

## Realtime auto-refresh for everyone (noted 17 Nov 2026), URGENT at that time
### What the user wanted
When anyone submits a new script or changes anything (script text, status, assignments, cards...), every other logged-in user's screen should update by itself, in real time. Nobody should need to press refresh.
### Hard requirement
Script writing/editing must never be disturbed: no cursor jump, no lost typing, no overwritten text while someone is typing. Incoming changes must not overwrite a field the user is editing right now.
### Ideas discussed (decided later in N159)
- Supabase Realtime on the `contents` table (postgres_changes); other tables later (team_members, notifications, photo_card_templates...).
- Database work: add tables to the `supabase_realtime` publication; check REPLICA IDENTITY for deletes/old values; RLS limits who sees which rows.
- App side: apply incoming insert/update/delete to the `rows` state (normalizeRow); ignore echoes of our own saves.
- Script text: if the open script is being edited by me, do not replace it; show a small "X changed this script" notice.
- Reconnect handling: after a lost connection or sleeping laptop, refetch to catch up.
- Rate/cost: Supabase plan limits on realtime connections and messages.

## Owner requests, 14 Nov 2026
### 1) Sponsor access tick
- New tick in Team & Access: who may add sponsor ads to a content (pick advertiser from the list, set ad type, set status). Owner can then give it to any user.
- Facts then: only Managers/Owner and Producers (role_producer) could add/edit/delete content_ads (RLS policies content_ads_insert/update/delete use is_manager() or i_am_producer()). Advertisers list itself stays Manager-only.
- Needs: new boolean column on team_members, ACCESS_LIST entry, guard_team_members self-change list, team_members_external_rules constraint list, RLS function/policies for content_ads, canEditAds in lib/core.js.
### 2) Graphic Designer
- Role already exists (role_graphic_designer, credit column graphic_designer, group Post-Production, added 22 Oct 2026). Photo card designers use it.
### 3) Photo Card workflow
- Writers submit a photo card request with: channel, template to use, publish time, breaking (emergency) yes/no (breaking was removed later), the text(s) on the card, source of the information, notes.
- Designers see the request, make the card (outside the app), then mark in the app: made, published.
- Tracking wanted: who gave the text and when, who designed, when uploaded/published, which page got which cards through the whole day, how many cards each designer made.
- Earlier notes assumed in-browser generation; that became a later optional phase (the in-app editor, paused).
