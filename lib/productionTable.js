/* Production page as a day table (N189). Pure functions, no database calls (the day fetch is in services/contentService.js).
   A "day" is a Dhaka calendar day (YYYY-MM-DD). The table lists the shoots of that day in the order of their planned start time. */
import { PRODUCTION_WAITING_STATUSES, PRODUCTION_POST_SHOOT_STATUSES } from '../utils/constants.js';
import { isMyProductionContent } from './production.js';

/* Dhaka day of an instant. Examples: '2026-12-22T20:00:00Z' (02:00 on 23 Dec in Dhaka) -> '2026-12-23'; '' -> '' */
export function dhakaDay(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Dhaka', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
}

/* The status shown in the table.
   Examples: Ready for Shoot -> waiting; Shooting -> shooting; Editing with files delivered -> shot; Editing, no files -> files;
   any content with an open file problem -> problem; Re-Shoot -> reshoot; Draft -> notready. */
export function shootStatus(row) {
  if (!row) return 'notready';
  if (row.files_problem_at && row.status !== 'Dropped') return 'problem';
  if (row.status === 'Re-Shoot') return 'reshoot';
  if (row.status === 'Shooting') return 'shooting';
  if (PRODUCTION_WAITING_STATUSES.includes(row.status)) return 'waiting';
  if (PRODUCTION_POST_SHOOT_STATUSES.includes(row.status) || row.status === 'Published' || row.status === 'Scheduled' || row.status === 'Ready to Publish') {
    return row.files_delivered_at ? 'shot' : 'files';
  }
  return 'notready';
}

function sortKey(row) {
  const t = row.shoot_planned_at || row.shoot_started_at;
  const v = t ? new Date(t).getTime() : NaN;
  return Number.isNaN(v) ? Number.MAX_SAFE_INTEGER : v;
}

/* Builds the table for one day.
   bands (only the ones that have rows): notime (waiting, no planned time), overdue (today only: planned on an earlier day, still waiting),
   followup (today only: still shooting, files pending or a file problem, from an earlier day), day (planned or shot on this day, by planned time).
   A content is in one band only.
   Example: today 2026-12-22; A planned 10:00 today, B waiting without time, C planned yesterday still waiting
   -> bands [notime: B, overdue: C, day: A]. */
export function buildDayTable(rows, { day, today, actor, onlyMine = false, channel = 'all' }) {
  const eligible = (rows || []).filter((r) => r && r.status !== 'Dropped' && r.status !== 'On Hold');
  const afterMine = onlyMine ? eligible.filter((r) => isMyProductionContent(actor, r)) : eligible;
  const isToday = day === today;
  const inDay = (r) => dhakaDay(r.shoot_planned_at) === day || dhakaDay(r.shoot_started_at) === day;
  const relevant = afterMine.filter((r) => {
    if (inDay(r)) return true;
    const s = shootStatus(r);
    if (s === 'waiting' && !r.shoot_planned_at) return true;
    if (!isToday) return false;
    if (s === 'waiting' && r.shoot_planned_at && dhakaDay(r.shoot_planned_at) < today) return true;
    return s === 'shooting' || s === 'files' || s === 'problem' || s === 'reshoot';
  });

  const channelMap = new Map();
  relevant.forEach((r) => {
    const ch = String(r.channel || '').trim() || 'No channel';
    channelMap.set(ch, (channelMap.get(ch) || 0) + 1);
  });
  const channelCounts = Array.from(channelMap.entries()).map(([name, count]) => ({ name, count })).sort((a, b) => a.name.localeCompare(b.name));

  const picked = channel === 'all' ? relevant : relevant.filter((r) => (String(r.channel || '').trim() || 'No channel') === channel);
  const bands = { notime: [], overdue: [], followup: [], day: [] };
  picked.forEach((r) => {
    const s = shootStatus(r);
    if (inDay(r)) bands.day.push(r);
    else if (s === 'waiting' && !r.shoot_planned_at) bands.notime.push(r);
    else if (s === 'waiting') bands.overdue.push(r);
    else bands.followup.push(r);
  });
  Object.values(bands).forEach((list) => list.sort((a, b) => sortKey(a) - sortKey(b)));
  const all = picked;
  const count = (k) => all.filter((r) => shootStatus(r) === k).length;
  return {
    bands,
    channelCounts,
    totalBeforeChannel: relevant.length,
    counts: { total: all.length, waiting: count('waiting'), shooting: count('shooting'), shot: count('shot'), files: count('files'), problem: count('problem') },
  };
}
