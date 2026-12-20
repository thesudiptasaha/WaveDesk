// lib/publish.js
// Pure business logic for the Publish page (no React, no DOM, no Supabase).

import { typeIsCard, publishCheckState, todayDhaka } from './core.js';
import { dhakaDayStartIso } from './production.js';
import { PUBLISH_STATUSES, PUBLISH_NEXT_WINDOW_MS } from '../utils/constants.js';

/* The moment a Published row went out (the real time when known).
   Examples: { went_live_at: 'A', published_at: 'B' } -> 'A'; { published_at: 'B' } -> 'B'; {} -> null. */
export function publishedMoment(row) {
  if (!row) return null;
  return row.went_live_at || row.published_at || null;
}

/* Whether a row belongs in the Publish page dataset.
   Examples: Scheduled -> true; Ready to Publish -> true; Published today (Dhaka) -> true;
   Published yesterday -> false; Editing -> false. */
export function isPublishRowIncluded(row, now = new Date()) {
  if (!row) return false;
  if (PUBLISH_STATUSES.includes(row.status)) return true;
  if (row.status !== 'Published') return false;
  const moment = publishedMoment(row);
  if (!moment) return false;
  const startIso = dhakaDayStartIso(todayDhaka(now));
  return !!startIso && new Date(moment).getTime() >= new Date(startIso).getTime();
}

/* Adds, replaces or removes a row so the list always holds only rows that belong on the Publish page.
   Examples: (list, Scheduled row) -> row added or replaced; (list, Editing row) -> row removed. */
export function upsertPublishRow(rows, row, now = new Date()) {
  const list = Array.isArray(rows) ? rows : [];
  if (!row || row.id == null) return list;
  const without = list.filter((r) => r.id !== row.id);
  if (!isPublishRowIncluded(row, now)) return without.length === list.length ? list : without;
  const idx = list.findIndex((r) => r.id === row.id);
  if (idx === -1) return [...list, row];
  const next = list.slice();
  next[idx] = row;
  return next;
}

/* Whether a row is "mine" for the Only mine filter: assigned to me, or nobody is assigned and I am a Publisher.
   Examples: publisher 'Asha' and actor Asha -> true; empty publisher and actor with role_publisher -> true; publisher 'Ravi' and actor Asha -> false. */
export function isMyPublishContent(row, actor) {
  if (!row || !actor) return false;
  const pub = String(row.publisher || '').trim();
  if (pub) return pub === String(actor.full_name || '').trim();
  return actor.role_publisher === true;
}

function timeMs(row) {
  const t = row.scheduled_publish_time ? new Date(row.scheduled_publish_time).getTime() : NaN;
  return Number.isNaN(t) ? Infinity : t;
}

/* Which section a row is shown in (first match wins):
   check (publish check waiting) -> cards (Photo Card waiting to go out) -> today (Published)
   -> next (due within 2 hours, or already late but not yet asked) -> attention (Ready to Publish) -> scheduled.
   Examples: Scheduled 40 min from now -> 'next'; Ready to Publish 5 h from now -> 'attention';
   Scheduled 5 h from now -> 'scheduled'; Scheduled 30 min late -> 'check'. */
export function publishSectionOf(row, nowMs = Date.now()) {
  if (row.status === 'Published') return 'today';
  if (publishCheckState(row, nowMs) !== null) return 'check';
  if (typeIsCard(row.content_type)) return 'cards';
  if (timeMs(row) <= nowMs + PUBLISH_NEXT_WINDOW_MS) return 'next';
  if (row.status === 'Ready to Publish') return 'attention';
  return 'scheduled';
}

/* Groups rows into sections with counts, channel chips and the Only mine / channel filters.
   Returns { sections: {check,next,attention,scheduled,cards,today}, counts, channelCounts, totalBeforeChannel }. */
export function groupPublishRows(rows, { actor, onlyMine = false, channel = 'all', now = new Date() } = {}) {
  const nowMs = now.getTime();
  const sections = { check: [], next: [], attention: [], scheduled: [], cards: [], today: [] };
  const afterMine = (rows || []).filter((r) => r && (!onlyMine || isMyPublishContent(r, actor)));
  const chan = {};
  afterMine.forEach((r) => {
    const name = r.channel || 'No channel';
    chan[name] = (chan[name] || 0) + 1;
  });
  afterMine.forEach((r) => {
    if (channel !== 'all' && (r.channel || 'No channel') !== channel) return;
    sections[publishSectionOf(r, nowMs)].push(r);
  });
  ['check', 'next', 'attention', 'scheduled', 'cards'].forEach((k) => sections[k].sort((a, b) => timeMs(a) - timeMs(b)));
  sections.today.sort((a, b) => new Date(publishedMoment(b) || 0).getTime() - new Date(publishedMoment(a) || 0).getTime());
  const channelCounts = Object.keys(chan)
    .sort((a, b) => a.localeCompare(b))
    .map((name) => ({ name, count: chan[name] }));
  return {
    sections,
    counts: {
      next: sections.next.length,
      check: sections.check.length,
      attention: sections.attention.length,
      today: sections.today.length,
    },
    channelCounts,
    totalBeforeChannel: afterMine.length,
  };
}

/* Short relative time for a scheduled time.
   Examples: (+35 min) -> 'in 35 min'; (-12 min) -> '12 min late'; (+3 h) -> 'in 3 h'; no time -> ''. */
export function formatRelativePublishTime(iso, nowMs = Date.now()) {
  if (!iso) return '';
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return '';
  const diffMin = Math.round((t - nowMs) / 60000);
  const abs = Math.abs(diffMin);
  const label = abs >= 120 ? `${Math.round(abs / 60)} h` : `${abs} min`;
  if (diffMin >= 0) return `in ${label}`;
  return `${label} late`;
}
