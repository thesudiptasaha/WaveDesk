/* Rundown type tabs (N197). Pure functions: no React, no DOM, no database.
   The tabs replace the old Videos | Photo Cards | All switch. A tab shows one content type or a group of types.
   The Short tab shows UNCUT, VOX POP and SOT contents and also the days when a short clip (added in the Publish tab of a main video) is due. */

export const RUNDOWN_TABS = [
  { key: 'all', label: 'All', types: null },
  { key: 'explainer', label: 'Explainer', types: ['EXPLAINER'] },
  { key: 'live', label: 'Live', types: ['LIVE', 'RECORDED LIVE'] },
  { key: 'package', label: 'Package', types: ['PACKAGE'] },
  { key: 'short', label: 'Short', types: ['UNCUT', 'VOX POP', 'SOT'] },
  { key: 'show', label: 'Show / Podcast', types: ['SHOW', 'PODCAST'] },
  { key: 'card', label: 'Photo Card', types: ['PHOTO CARD'] },
];

const TAB_KEYS = RUNDOWN_TABS.map((t) => t.key);

/* Turns a saved choice into a valid tab key; the old switch values are mapped.
   Examples: 'short' -> 'short'; 'videos' -> 'all'; 'cards' -> 'card'; 'all' -> 'all'; 'zzz' -> 'all'; null -> 'all' */
export function normalizeTabKey(k) {
  if (k === 'cards') return 'card';
  return TAB_KEYS.includes(k) ? k : 'all';
}

const tabOf = (key) => RUNDOWN_TABS.find((t) => t.key === key) || RUNDOWN_TABS[0];

/* Whether the type of the row belongs to the tab (the day is not looked at).
   Examples: (EXPLAINER row, 'explainer') -> true; (RECORDED LIVE, 'live') -> true; (SOT, 'short') -> true; (SOT, 'explainer') -> false; (anything, 'all') -> true. */
export function typeInTab(row, key) {
  const tab = tabOf(key);
  if (!tab.types) return true;
  return !!row && tab.types.includes(row.content_type);
}

function clipsDue(row, start, endEx) {
  return (Array.isArray(row && row.shorts) ? row.shorts : []).filter((s) => s && s.publish_at && new Date(s.publish_at) >= start && new Date(s.publish_at) < endEx);
}

function mainIn(row, start, endEx) {
  const t = row && row.scheduled_publish_time ? new Date(row.scheduled_publish_time) : null;
  return !!t && t >= start && t < endEx;
}

/* Whether the row shows under the tab on the chosen days.
   Short tab: UNCUT / SOT contents, plus any content that has a short clip due on these days.
   Other type tabs: contents of that type whose own publish time is inside the days (a row that is only there because of a short clip belongs to the Short tab).
   Examples (day = 23 Dec): EXPLAINER published 23 Dec -> 'explainer' true, 'short' false;
   EXPLAINER published 1 Dec with a clip due 23 Dec -> 'explainer' false, 'short' true, 'all' true; PHOTO CARD -> 'card' true. */
export function rowInTab(row, key, start, endEx) {
  if (!row) return false;
  if (key === 'all') return true;
  if (key === 'short') return typeInTab(row, 'short') || clipsDue(row, start, endEx).length > 0;
  if (key === 'card') return typeInTab(row, 'card');
  if (!typeInTab(row, key)) return false;
  return mainIn(row, start, endEx);
}

/* Counts for every tab from the rows of the chosen days (before the tab is applied).
   Example: [EXPLAINER, SOT, PHOTO CARD] -> { all: 3, explainer: 1, live: 0, package: 0, short: 1, show: 0, card: 1 } */
export function tabCounts(rows, start, endEx) {
  const out = {};
  RUNDOWN_TABS.forEach((t) => {
    out[t.key] = (rows || []).filter((r) => rowInTab(r, t.key, start, endEx)).length;
  });
  return out;
}

/* The big line of a rundown row. A row that is on the rundown only because of short clips shows the On Video Text of the clip(s), not the slug.
   When the main video is also due the slug stays. Examples (day = 23 Dec):
   main 1 Dec, clip due 23 Dec with text 'WOW' -> { text: 'WOW', fromClip: true };
   main 23 Dec, clip due 23 Dec -> { text: slug, fromClip: false }; clip without text -> slug; no clip -> slug. */
export function rundownHeadline(row, start, endEx) {
  const slug = (row && row.slug_name) || '';
  if (!row || mainIn(row, start, endEx)) return { text: slug, fromClip: false };
  const texts = clipsDue(row, start, endEx).map((s) => String(s.on_video_text || '').trim()).filter(Boolean);
  if (texts.length === 0) return { text: slug, fromClip: false };
  return { text: texts.join(' / '), fromClip: true };
}
