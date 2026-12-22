-- already run live (confirmed by the owner on 2026-12-22; the exact run date was not recorded)
-- Podcast series list, season and episode (21 Dec 2026): run once in the Supabase SQL Editor.
-- (1) Table podcasts: the list of podcast names (name = what goes into Slug name, default channel, active).
--     Everyone active in the organization can read it; only the Owner, Managers and Producers can add or change it.
-- (2) contents gets podcast_id, season, episode. The same podcast cannot have the same season + episode twice
--     (Dropped contents are ignored, so a dropped episode number can be used again).
-- (3) A guard trigger: podcast fields only on PODCAST contents of the same organization; changing them later needs
--     the "Edit Content Details" permission or a Manager.
-- (4) Function podcast_next_number(podcast_id): last season/episode + 1 (season 1, episode 1 when nothing exists yet).
-- Nothing is removed. Rollback: drop trigger contents_podcast_guard_trg on public.contents; drop function public.contents_podcast_guard();
--   drop function public.podcast_next_number(uuid); drop index public.contents_podcast_episode_uq;
--   alter table public.contents drop column podcast_id, drop column season, drop column episode; drop table public.podcasts;
begin;

create table if not exists public.podcasts (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 24),
  default_channel text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create unique index if not exists podcasts_org_name_uq on public.podcasts (organization_id, lower(name));

alter table public.podcasts enable row level security;
drop policy if exists "podcasts_select" on public.podcasts;
drop policy if exists "podcasts_insert" on public.podcasts;
drop policy if exists "podcasts_update" on public.podcasts;
drop policy if exists "podcasts_delete" on public.podcasts;
create policy "podcasts_select" on public.podcasts for select to authenticated
  using (organization_id = my_org_id() and i_am_active());
create policy "podcasts_insert" on public.podcasts for insert to authenticated
  with check (organization_id = my_org_id() and (is_manager() or i_am_producer()));
create policy "podcasts_update" on public.podcasts for update to authenticated
  using (organization_id = my_org_id() and (is_manager() or i_am_producer()))
  with check (organization_id = my_org_id() and (is_manager() or i_am_producer()));
create policy "podcasts_delete" on public.podcasts for delete to authenticated
  using (organization_id = my_org_id() and is_manager());

alter table public.contents add column if not exists podcast_id uuid references public.podcasts(id) on delete restrict;
alter table public.contents add column if not exists season integer check (season is null or season >= 1);
alter table public.contents add column if not exists episode integer check (episode is null or episode >= 1);

create unique index if not exists contents_podcast_episode_uq
  on public.contents (podcast_id, season, episode)
  where podcast_id is not null and status <> 'Dropped';

create or replace function public.contents_podcast_guard()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  me public.team_members;
  changed boolean;
begin
  if new.podcast_id is null and new.season is null and new.episode is null then
    return new;
  end if;
  if new.podcast_id is null or new.season is null or new.episode is null then
    raise exception 'Podcast, season and episode must all be filled';
  end if;
  if new.content_type is distinct from 'PODCAST' then
    raise exception 'Podcast, season and episode are only for PODCAST content';
  end if;
  if not exists (select 1 from public.podcasts p where p.id = new.podcast_id and p.organization_id is not distinct from new.organization_id) then
    raise exception 'This podcast does not belong to your organization';
  end if;
  if tg_op = 'UPDATE' then
    changed := new.podcast_id is distinct from old.podcast_id
            or new.season is distinct from old.season
            or new.episode is distinct from old.episode;
    if changed and auth.uid() is not null then
      select * into me from public.my_member_row();
      if me.id is null or not (me.role in ('owner', 'manager') or public.perm_of(me, 'can_edit_content_details')) then
        raise exception 'You need the "Edit Content Details" access to change the podcast, season or episode';
      end if;
    end if;
  end if;
  return new;
end $$;
drop trigger if exists contents_podcast_guard_trg on public.contents;
create trigger contents_podcast_guard_trg before insert or update on public.contents
  for each row execute function public.contents_podcast_guard();

create or replace function public.podcast_next_number(p_podcast_id uuid)
returns table (season integer, episode integer)
language sql stable security definer set search_path = public as $$
  select coalesce(last.season, 1), case when last.season is null then 1 else last.episode + 1 end
  from (select 1) x
  left join lateral (
    select c.season, c.episode
    from public.contents c
    where c.podcast_id = p_podcast_id
      and c.status <> 'Dropped'
      and exists (select 1 from public.podcasts p where p.id = p_podcast_id and p.organization_id = (select my_org_id()))
    order by c.season desc, c.episode desc
    limit 1
  ) last on true;
$$;
revoke all on function public.podcast_next_number(uuid) from public;
grant execute on function public.podcast_next_number(uuid) to authenticated;

commit;
