-- already run live (confirmed by the owner on 2026-12-22; the exact run date was not recorded)
-- Publish tab fields (22 Dec 2026): run once in the Supabase SQL Editor. Adds four plain columns to public.contents.
--   uploader        text   : who uploads the content (a team member's full name, like publisher/writer)
--   collaborator    text   : free text (outside guest, channel, partner)
--   publisher_note  text   : note from the team to the Publisher
--   connected_uids  jsonb  : list of other content IDs this content is connected to (for example Part 1 / Part 2)
-- Nothing existing changes. Existing rows get empty values. Row security and the update guard are untouched.
-- Rollback: alter table public.contents drop column uploader, drop column collaborator, drop column publisher_note, drop column connected_uids;

alter table public.contents add column if not exists uploader text;
alter table public.contents add column if not exists collaborator text;
alter table public.contents add column if not exists publisher_note text;
alter table public.contents add column if not exists connected_uids jsonb not null default '[]'::jsonb;

comment on column public.contents.uploader is 'Team member who uploads the content.';
comment on column public.contents.collaborator is 'Collaborator (free text).';
comment on column public.contents.publisher_note is 'Note for the Publisher.';
comment on column public.contents.connected_uids is 'Array of content_uid values of connected contents.';
