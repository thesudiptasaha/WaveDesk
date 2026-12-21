/* Pure logic for podcast series (no React, no database). The list of podcast names lives in the table podcasts
   (sql/2026-12-21_podcast_series.sql); a PODCAST content carries podcast_id, season and episode. */
import { isManager, normalizeSlugInput, SLUG_MAX } from './core.js';

/* Who may add or change the podcast list: Owner, Managers and Producers (the database enforces the same rule).
   Examples: Manager -> true; active Producer -> true; plain member -> false; inactive Producer -> false. */
export function canManagePodcasts(m) {
  return !!m && m.active !== false && (isManager(m) || m.role_producer === true);
}

/* The podcast name is used as the Slug name, so it follows the slug rule (English, upper case, max 24).
   Examples: 'talk show!' -> 'TALK SHOW'; '  late night  ' -> 'LATE NIGHT'; 'বাংলা' -> ''. */
export function cleanPodcastName(v) {
  return normalizeSlugInput(v).slice(0, SLUG_MAX).trim();
}

/* True when another podcast already uses this name (case does not matter).
   Examples: (list [TALK SHOW], 'talk show') -> true; (list [TALK SHOW] with that id as exceptId) -> false. */
export function podcastNameTaken(list, name, exceptId = null) {
  const n = cleanPodcastName(name).toLowerCase();
  return (list || []).some((p) => p.id !== exceptId && String(p.name || '').toLowerCase() === n);
}

/* Active podcasts first, then stopped ones, each group A to Z.
   Example: [B(active), A(stopped), A2(active)] -> [A2, B, A]. */
export function sortPodcasts(list) {
  const byName = (a, b) => String(a.name || '').localeCompare(String(b.name || ''));
  const all = [...(list || [])];
  return [...all.filter((p) => p.active !== false).sort(byName), ...all.filter((p) => p.active === false).sort(byName)];
}

/* A whole number of 1 or more, or null. Examples: '3' -> 3; ' 12 ' -> 12; '0' -> null; '2.5' -> null; '' -> null. */
export function parseSeasonEpisode(v) {
  const s = String(v == null ? '' : v).trim();
  if (!/^\d{1,4}$/.test(s)) return null;
  const n = Number(s);
  return n >= 1 ? n : null;
}

/* Short label for a content: 'S2 · E5', or '' when it has no season/episode.
   Examples: { season: 2, episode: 5 } -> 'S2 · E5'; { season: 1 } -> ''; {} -> ''. */
export function episodeTag(row) {
  if (!row || !row.season || !row.episode) return '';
  return `S${row.season} · E${row.episode}`;
}
