/* Daily Summary report logic (N221). Pure functions, no database calls (the calls are in services/reportService.js).
   Input rows are tagged with where they came from:
     { _src: 'work', kind: 'script' | 'edit', person, content_type, ... }   from work_report()          (scripts submitted, videos edited)
     { _src: 'shot', content_type, finished_at, ... }                        from work_report_daily_shots() (shoots / recordings / lives finished)
     { _src: 'pub', content_type, published_at, ... }                        from work_report_publishing()  (published)
   The range is already applied by the database. */

import { rowTypeKey } from './reportTypes.js';
import { DEFAULT_CHANNELS } from './core.js';

/* Which content types each table counts (owner, 2026-12-28).
   scripts: Explainer and Package only. edits: every type except Recorded Live and Uncut. published: Explainer, Package, Live and Recorded Live.
   Production table: Explainer, Package (audio recording), and Live together with Recorded Live. */
export const SCRIPT_TYPES = ['EXPLAINER', 'PACKAGE'];
export const EDIT_EXCLUDED_TYPES = ['RECORDED LIVE', 'UNCUT', 'VOX POP'];
export const PUBLISHED_TYPES = ['EXPLAINER', 'PACKAGE', 'LIVE', 'RECORDED LIVE'];
/* Type columns that are NOT shown in a table (their numbers are only inside the Total). The names are written in brackets above the Total column.
   Scripts: Explainer, Package. Videos edited: Explainer, Package, Podcast. */
export const SCRIPT_HIDDEN_COLUMNS = ['EXPLAINER', 'PACKAGE'];
export const EDIT_HIDDEN_COLUMNS = ['EXPLAINER', 'PACKAGE', 'PODCAST'];
/* Presenter work is counted on these types (owner, 2026-12-29). Voice artist work is counted on Package. */
export const PRESENTER_TYPES = ['EXPLAINER', 'LIVE', 'RECORDED LIVE', 'SHOW', 'PODCAST'];
export const PUBLISHED_TYPES_TEXT = '(Explainer, Package, Live and Recorded Live)';

function cleanName(v) {
  const s = String(v || '').trim();
  return s || 'Unknown';
}

/* Counts per type and per person for one list of rows.
   Example: 3 rows (Rima SOT, Rima EXPLAINER, Sara SOT) -> { total: 3, typeKeys: ['SOT','EXPLAINER'], types: {SOT:2, EXPLAINER:1},
   people: [{ name:'Rima', total:2, types:{SOT:1, EXPLAINER:1} }, { name:'Sara', total:1, types:{SOT:1} }] } (people sorted by total, then name; types by count) */
function tally(rows, hidden = []) {
  const types = {};
  const people = new Map();
  rows.forEach((r) => {
    const t = rowTypeKey(r);
    types[t] = (types[t] || 0) + 1;
    const n = cleanName(r.person);
    if (!people.has(n)) people.set(n, { name: n, total: 0, types: {} });
    const p = people.get(n);
    p.total += 1;
    p.types[t] = (p.types[t] || 0) + 1;
  });
  const typeKeys = Object.keys(types).sort((a, b) => types[b] - types[a] || a.localeCompare(b));
  return {
    total: rows.length,
    typeKeys: typeKeys.filter((k) => !hidden.includes(k)),
    hiddenKeys: typeKeys.filter((k) => hidden.includes(k)),
    types,
    people: Array.from(people.values()).sort((a, b) => b.total - a.total || a.name.localeCompare(b.name)),
  };
}

/* The four tables. channels = the channel (page) names of table 4, in order; other channel names found in the rows are added at the end.
   Example: scripts: 1 SOT + 1 EXPLAINER + 1 LIVE row -> only the EXPLAINER one is counted (total 1).
   people: presenters (Explainer, Live, Recorded Live videos) and voice artists (Package) with counts.
   shots: { rows: [Explainer, Package (audio), Live and Recorded Live together, Show, Podcast], total }
   edits: a RECORDED LIVE, UNCUT or VOX POP edit is not counted here (Uncut and Vox Pop edits are counted only in the Video Editors work report).
   published: { channels: [{ name:'The Wave 24', count: 3 }, ... 7 rows], total } counting only Explainer, Package, Live, Recorded Live. */
export function buildDailySummary(rows, channels = DEFAULT_CHANNELS) {
  const all = (rows || []).filter(Boolean);
  const scripts = tally(all.filter((r) => r._src === 'work' && r.kind === 'script' && SCRIPT_TYPES.includes(rowTypeKey(r))), SCRIPT_HIDDEN_COLUMNS);
  const edits = tally(all.filter((r) => r._src === 'work' && r.kind === 'edit' && !EDIT_EXCLUDED_TYPES.includes(rowTypeKey(r))), EDIT_HIDDEN_COLUMNS);

  const shotRows = all.filter((r) => r._src === 'shot');
  const countOf = (keys) => shotRows.filter((r) => keys.includes(rowTypeKey(r))).length;
  const shotLines = [
    { key: 'EXPLAINER', label: 'Explainer', note: 'Video shot', count: countOf(['EXPLAINER']) },
    { key: 'PACKAGE', label: 'Package', note: 'Audio recorded', count: countOf(['PACKAGE']) },
    { key: 'LIVE', label: 'Live and Recorded Live', note: 'Live finished / video shot', count: countOf(['LIVE', 'RECORDED LIVE']) },
    { key: 'SHOW', label: 'Show', note: 'Video shot', count: countOf(['SHOW']) },
    { key: 'PODCAST', label: 'Podcast', note: 'Recorded', count: countOf(['PODCAST']) },
  ];
  const shots = { rows: shotLines, total: shotLines.reduce((s, x) => s + x.count, 0) };

  /* presenters (Explainer, Live, Recorded Live) and voice artists (Package) of the finished shoots; one name per content, a list like 'A, B' counts for both */
  const crew = new Map();
  const addCrew = (raw, field) => {
    const seen = new Set();
    String(raw || '').split(',').map((x) => x.trim()).filter(Boolean).forEach((name) => {
      if (seen.has(name)) return;
      seen.add(name);
      if (!crew.has(name)) crew.set(name, { name, presenter: 0, voice: 0 });
      crew.get(name)[field] += 1;
    });
  };
  shotRows.forEach((r) => {
    const k = rowTypeKey(r);
    if (k === 'PACKAGE') addCrew(r.voice_artist, 'voice');
    else if (PRESENTER_TYPES.includes(k)) addCrew(r.presenter, 'presenter');
  });
  const crewRows = Array.from(crew.values()).sort((a, b) => b.presenter + b.voice - (a.presenter + a.voice) || a.name.localeCompare(b.name));
  const people = { rows: crewRows, presenterTotal: crewRows.reduce((s, x) => s + x.presenter, 0), voiceTotal: crewRows.reduce((s, x) => s + x.voice, 0) };

  const pubRows = all.filter((r) => r._src === 'pub' && PUBLISHED_TYPES.includes(rowTypeKey(r)));
  const byChannel = new Map((channels || []).map((c) => [c, 0]));
  pubRows.forEach((r) => {
    const c = String(r.channel || '').trim() || 'No channel';
    byChannel.set(c, (byChannel.get(c) || 0) + 1);
  });
  const published = { total: pubRows.length, channels: Array.from(byChannel.entries()).map(([name, count]) => ({ name, count })) };

  const empty = scripts.total + edits.total + shots.total + published.total === 0;
  return { scripts, shots, people, edits, published, empty };
}

/* N227: the Daily Content Summary (for management) = the whole Daily Summary on ONE page + the published summary of the PREVIOUS day.
   Rows tagged _src 'prev' are the publishing rows of the day before the range start; they are only used for the last table.
   previous: { total, typeKeys: ['EXPLAINER','PACKAGE','LIVE','RECORDED LIVE'], channels: [{ name, count, types: { EXPLAINER: 2 } }, ... 7 rows] }
   Example: 2 prev rows (Wave 24 EXPLAINER, Wave 24 LIVE) + 1 SOT row -> Wave 24: count 2, types { EXPLAINER: 1, LIVE: 1 }; the SOT row is not counted; total 2. */
export function buildContentSummary(rows, channels = DEFAULT_CHANNELS) {
  const base = buildDailySummary(rows, channels);
  const prevRows = (rows || []).filter((r) => r && r._src === 'prev' && PUBLISHED_TYPES.includes(rowTypeKey(r)));
  const byChannel = new Map((channels || []).map((c) => [c, { name: c, count: 0, types: {} }]));
  prevRows.forEach((r) => {
    const c = String(r.channel || '').trim() || 'No channel';
    if (!byChannel.has(c)) byChannel.set(c, { name: c, count: 0, types: {} });
    const e = byChannel.get(c);
    const t = rowTypeKey(r);
    e.count += 1;
    e.types[t] = (e.types[t] || 0) + 1;
  });
  const previous = { total: prevRows.length, typeKeys: PUBLISHED_TYPES, channels: Array.from(byChannel.values()) };
  return { ...base, previous, empty: base.empty && previous.total === 0 };
}
