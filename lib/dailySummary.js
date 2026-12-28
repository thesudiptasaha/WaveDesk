/* Daily Summary report logic (N221). Pure functions, no database calls (the calls are in services/reportService.js).
   Input rows are tagged with where they came from:
     { _src: 'work', kind: 'script' | 'edit', person, content_type, ... }   from work_report()          (scripts submitted, videos edited)
     { _src: 'shot', content_type, finished_at, ... }                        from work_report_daily_shots() (shoots / recordings / lives finished)
     { _src: 'pub', content_type, published_at, ... }                        from work_report_publishing()  (published)
   The range is already applied by the database. */

import { rowTypeKey } from './reportTypes.js';

/* Content types of table 2, in the order of the paper. Package is the AUDIO recording (a voice artist records it, N220); the others are video.
   Examples: 'EXPLAINER' -> video; 'PACKAGE' -> audio */
export const SHOT_VIDEO_TYPES = ['EXPLAINER', 'LIVE', 'RECORDED LIVE'];
export const SHOT_AUDIO_TYPES = ['PACKAGE'];

function cleanName(v) {
  const s = String(v || '').trim();
  return s || 'Unknown';
}

/* Counts per type and per person for one list of rows.
   Example: 3 rows (Rima SOT, Rima EXPLAINER, Sara SOT) -> { total: 3, typeKeys: ['SOT','EXPLAINER'], types: {SOT:2, EXPLAINER:1},
   people: [{ name:'Rima', total:2, types:{SOT:1, EXPLAINER:1} }, { name:'Sara', total:1, types:{SOT:1} }] } (people sorted by total, then name; types by count) */
function tally(rows, withPeople) {
  const types = {};
  const people = new Map();
  rows.forEach((r) => {
    const t = rowTypeKey(r);
    types[t] = (types[t] || 0) + 1;
    if (withPeople) {
      const n = cleanName(r.person);
      if (!people.has(n)) people.set(n, { name: n, total: 0, types: {} });
      const p = people.get(n);
      p.total += 1;
      p.types[t] = (p.types[t] || 0) + 1;
    }
  });
  const typeKeys = Object.keys(types).sort((a, b) => types[b] - types[a] || a.localeCompare(b));
  return {
    total: rows.length,
    typeKeys,
    types,
    people: Array.from(people.values()).sort((a, b) => b.total - a.total || a.name.localeCompare(b.name)),
  };
}

/* The four tables.
   Example: rows = [script x2 (Rima: SOT, EXPLAINER), edit x1 (Joy: SOT), shot x2 (EXPLAINER, PACKAGE), pub x1 (SOT)] ->
   { scripts: { total: 2, ... }, shots: { video: [{key:'EXPLAINER',count:1},{key:'LIVE',count:0},{key:'RECORDED LIVE',count:0}], videoTotal: 1, audio: 1 },
     edits: { total: 1, ... }, published: { total: 1, ... }, empty: false }
   An empty input gives empty: true (the page then shows "No work found"). */
export function buildDailySummary(rows) {
  const all = (rows || []).filter(Boolean);
  const scripts = tally(all.filter((r) => r._src === 'work' && r.kind === 'script'), true);
  const edits = tally(all.filter((r) => r._src === 'work' && r.kind === 'edit'), true);
  const published = tally(all.filter((r) => r._src === 'pub'), false);
  const shotRows = all.filter((r) => r._src === 'shot');
  const countOf = (key) => shotRows.filter((r) => rowTypeKey(r) === key).length;
  const video = SHOT_VIDEO_TYPES.map((key) => ({ key, count: countOf(key) }));
  const shots = {
    video,
    videoTotal: video.reduce((s, x) => s + x.count, 0),
    audio: SHOT_AUDIO_TYPES.reduce((s, k) => s + countOf(k), 0),
  };
  const empty = scripts.total + edits.total + published.total + shots.videoTotal + shots.audio === 0;
  return { scripts, shots, edits, published, empty };
}
