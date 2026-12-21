/* Production report logic (N184). Pure functions, no database calls (the call is in services/reportService.js).
   Rows come from the database function production_report(): { kind: 'shot' | 'audio' | 'script', person, content_id,
   content_uid, slug_name, channel, content_type, event_at }. Each content appears at most once per kind. */
import { dayKey } from './workReport.js';

export const PRODUCTION_KINDS = ['shot', 'audio', 'script'];

const zero = () => ({ shot: 0, audio: 0, script: 0 });
const total = (o) => o.shot + o.audio + o.script;

/* Totals plus the three breakdowns. Days run from the first to the last day of the range (days without work show zeros),
   channels and types are sorted by their total, biggest first.
   Example: rows [shot A on 12-10, script B on 12-10, shot C on 12-12], range 12-10..12-12 ->
     totals { shot: 2, audio: 0, script: 1 }; days [12-10 {1,0,1}, 12-11 {0,0,0}, 12-12 {1,0,0}] */
export function buildProductionReport(rows, startYmd, endYmd, addDays) {
  const totals = zero();
  const dayMap = new Map();
  const chMap = new Map();
  const tyMap = new Map();
  const bump = (map, key, kind) => {
    if (!map.has(key)) map.set(key, zero());
    map.get(key)[kind] += 1;
  };
  for (const r of rows || []) {
    if (!PRODUCTION_KINDS.includes(r.kind)) continue;
    totals[r.kind] += 1;
    bump(dayMap, dayKey(r.event_at), r.kind);
    bump(chMap, r.channel || '(no channel)', r.kind);
    bump(tyMap, r.content_type || '(no type)', r.kind);
  }
  const days = [];
  if (startYmd && endYmd && startYmd <= endYmd) {
    for (let d = startYmd, guard = 0; d <= endYmd && guard < 400; d = addDays(d, 1), guard += 1) {
      days.push({ day: d, ...(dayMap.get(d) || zero()) });
    }
  }
  const sorted = (map) =>
    [...map.entries()]
      .map(([name, v]) => ({ name, ...v }))
      .sort((a, b) => total(b) - total(a) || a.name.localeCompare(b.name));
  return { totals, days, channels: sorted(chMap), types: sorted(tyMap) };
}

/* Examples: ('2026-12-21') -> 'Mon 21 Dec'; ('') -> '' */
export function formatDayShort(ymd) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd || '');
  if (!m) return '';
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  return d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }).replace(',', '');
}
