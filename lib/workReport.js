/* Work report logic (N180). Pure functions, no database calls (the database call is in services/reportService.js).
   Rows come from the database function work_report(): { kind: 'script' | 'edit', person, content_id, content_uid, slug_name,
   channel, content_type, event_at, event_by, approved_at, approved_by, shorts_count }. */

import { SCRIPT_WORDS_PER_MINUTE } from '../utils/constants.js';

const BN_DIGITS = '০১২৩৪৫৬৭৮৯';
const BN_MONTHS = ['জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর'];

/* Examples: 12 -> '১২'; '3:05' -> '৩:০৫'; null -> '' */
export function toBnDigits(v) {
  if (v === null || v === undefined) return '';
  return String(v).replace(/[0-9]/g, (d) => BN_DIGITS[Number(d)]);
}

function dhakaParts(iso) {
  const d = new Date(iso);
  if (!iso || isNaN(d.getTime())) return null;
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Dhaka',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(d);
  const get = (t) => parts.find((p) => p.type === t)?.value || '';
  return { y: get('year'), m: get('month'), d: get('day'), h: Number(get('hour')), min: get('minute') };
}

/* Day of an instant in Dhaka as YYYY-MM-DD.
   Examples: '2026-12-13T20:30:00Z' (02:30 next day in Dhaka) -> '2026-12-14'; 'bad' -> '' */
export function dayKey(iso) {
  const p = dhakaParts(iso);
  return p ? `${p.y}-${p.m}-${p.d}` : '';
}

/* Examples: '2026-12-13' -> '১৩ ডিসেম্বর ২০২৬'; '' -> '' */
export function formatBnDay(ymd) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd || '');
  if (!m) return '';
  return `${toBnDigits(Number(m[3]))} ${BN_MONTHS[Number(m[2]) - 1]} ${toBnDigits(m[1])}`;
}

function periodOf(h) {
  if (h >= 5 && h < 12) return 'সকাল';
  if (h >= 12 && h < 16) return 'দুপুর';
  if (h >= 16 && h < 18) return 'বিকাল';
  if (h >= 18 && h < 20) return 'সন্ধ্যা';
  return 'রাত';
}

/* Examples: '2026-12-13T11:35:09Z' (17:35 Dhaka) -> 'বিকাল ৫:৩৫'; '2026-12-13T18:05:00Z' (00:05) -> 'রাত ১২:০৫'; '' -> '—' */
export function formatBnTime(iso) {
  const p = dhakaParts(iso);
  if (!p) return '—';
  const h12 = p.h % 12 === 0 ? 12 : p.h % 12;
  return `${periodOf(p.h)} ${toBnDigits(h12)}:${toBnDigits(p.min)}`;
}

/* Time of day, with the date in front when it is not the same day as `sameDayAs` (a YYYY-MM-DD).
   Examples: at 17:35 on 13 Dec, sameDayAs '2026-12-13' -> 'বিকাল ৫:৩৫'; sameDayAs '2026-12-12' -> '১৩ ডিসেম্বর ২০২৬, বিকাল ৫:৩৫' */
export function formatBnWhen(iso, sameDayAs) {
  if (!iso) return '—';
  const day = dayKey(iso);
  const time = formatBnTime(iso);
  return day && sameDayAs && day !== sameDayAs ? `${formatBnDay(day)}, ${time}` : time;
}

/* Range of whole Dhaka days -> ISO bounds [from, to) for the database function.
   Example: ('2026-12-13', '2026-12-14') -> { from: '2026-12-13T00:00:00+06:00', to: '2026-12-15T00:00:00+06:00' } */
export function reportRangeBounds(startYmd, endYmd, addDays) {
  return { from: `${startYmd}T00:00:00+06:00`, to: `${addDays(endYmd, 1)}T00:00:00+06:00` };
}

/* Quick ranges. today is a YYYY-MM-DD (Dhaka). addDays(ymd, n) is addDaysYmd from lib/core.js.
   Examples (today 2026-12-21): 'today' -> 12-21..12-21; 'yesterday' -> 12-20..12-20; 'last7' -> 12-15..12-21;
   'thisMonth' -> 12-01..12-21; 'lastMonth' -> 11-01..11-30 */
export function presetRange(id, today, addDays) {
  const [y, m] = today.split('-').map(Number);
  const pad = (n) => String(n).padStart(2, '0');
  if (id === 'today') return { start: today, end: today };
  if (id === 'yesterday') {
    const d = addDays(today, -1);
    return { start: d, end: d };
  }
  if (id === 'last7') return { start: addDays(today, -6), end: today };
  if (id === 'thisMonth') return { start: `${y}-${pad(m)}-01`, end: today };
  if (id === 'lastMonth') {
    const first = `${y}-${pad(m)}-01`;
    const last = addDays(first, -1);
    return { start: `${last.slice(0, 8)}01`, end: last };
  }
  return { start: today, end: today };
}

/* Estimated length from the script word count (same rule as the script badge: SCRIPT_WORDS_PER_MINUTE words a minute).
   Examples: 130 words -> { seconds: 60, label: '1:00' }; 65 -> '0:30'; 0 -> { seconds: 0, label: '' } (no script, so no estimate) */
export function wordsToDuration(words) {
  const w = Math.max(0, Number(words) || 0);
  if (w === 0) return { seconds: 0, label: '' };
  const seconds = Math.round((w / SCRIPT_WORDS_PER_MINUTE) * 60);
  return { seconds, label: formatClock(seconds) };
}

/* Examples: 60 -> '1:00'; 138 -> '2:18'; 3725 -> '1:02:05' */
export function formatClock(seconds) {
  const t = Math.max(0, Math.round(Number(seconds) || 0));
  const h = Math.floor(t / 3600);
  const m = Math.floor((t % 3600) / 60);
  const sec = t % 60;
  const two = (n) => (n < 10 ? `0${n}` : String(n));
  return h > 0 ? `${h}:${two(m)}:${two(sec)}` : `${m}:${two(sec)}`;
}

/* Examples: 'EXPLAINER' -> 'EXPLAINER'; '' -> 'OTHER' */
function typeKey(t) {
  return (t || '').trim() || 'OTHER';
}

const KIND_OF = { writers: 'script', editors: 'edit' };

function cleanName(v) {
  const s = (v || '').trim();
  return s || 'Unknown';
}

/* People who have work of this kind in the rows, with their count, for the picker chips.
   Example: rows with Rima x2 and Sara x1 (writers) -> [{ name: 'Rima', count: 2 }, { name: 'Sara', count: 1 }] */
export function reportPeople(rows, kind) {
  const want = KIND_OF[kind];
  const map = new Map();
  (rows || []).forEach((r) => {
    if (!r || r.kind !== want) return;
    const n = cleanName(r.person);
    map.set(n, (map.get(n) || 0) + 1);
  });
  return Array.from(map.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

/* Builds the report: one block per person, days in order, items in time order.
   names = [] means everybody. Every person gets a count per content type (types) and an estimated duration; editors also get a reel total (short clips are credited to the content's editor).
   Example: 3 script rows, Rima on 13 Dec (2) and 14 Dec (1) -> people [{ name: 'Rima', total: 3, days: [{ day: '2026-12-13', items: 2 }, { day: '2026-12-14', items: 1 }] }] */
export function buildWorkReport(rows, kind, names = []) {
  const want = KIND_OF[kind];
  const only = names && names.length > 0 ? new Set(names) : null;
  const people = new Map();
  (rows || []).forEach((r) => {
    if (!r || r.kind !== want) return;
    const name = cleanName(r.person);
    if (only && !only.has(name)) return;
    const at = r.event_at;
    const day = dayKey(at);
    if (!day) return;
    const shorts = Math.max(0, Number(r.shorts_count) || 0);
    const item = {
      id: r.content_id,
      uid: r.content_uid || '',
      slug: r.slug_name || '',
      channel: r.channel || '',
      type: r.content_type || '',
      at,
      by: r.event_by || '',
      approvedAt: r.approved_at || null,
      approvedBy: r.approved_by || '',
      reels: kind === 'editors' ? shorts : 0,
      seconds: wordsToDuration(r.script_words).seconds,
      durationLabel: wordsToDuration(r.script_words).label,
      day,
    };
    if (!people.has(name)) people.set(name, { name, total: 0, reels: 0, seconds: 0, types: {}, dayMap: new Map() });
    const p = people.get(name);
    p.total += 1;
    p.reels += item.reels;
    p.seconds += item.seconds;
    p.types[typeKey(item.type)] = (p.types[typeKey(item.type)] || 0) + 1;
    if (!p.dayMap.has(day)) p.dayMap.set(day, []);
    p.dayMap.get(day).push(item);
  });
  const list = Array.from(people.values())
    .map((p) => ({
      name: p.name,
      total: p.total,
      reels: p.reels,
      seconds: p.seconds,
      types: p.types,
      days: Array.from(p.dayMap.entries())
        .sort((a, b) => a[0].localeCompare(b[0]))
        .map(([day, items]) => ({ day, items: items.sort((a, b) => new Date(a.at) - new Date(b.at)), reels: items.reduce((s, i) => s + i.reels, 0) })),
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
  const totals = { total: 0, reels: 0, seconds: 0, types: {} };
  list.forEach((p) => {
    totals.total += p.total;
    totals.reels += p.reels;
    totals.seconds += p.seconds;
    Object.entries(p.types).forEach(([k, n]) => {
      totals.types[k] = (totals.types[k] || 0) + n;
    });
  });
  /* Every content type that appears, most used first (then A-Z), so the summary table has one column per type. */
  const typeKeys = Object.keys(totals.types).sort((a, b) => totals.types[b] - totals.types[a] || a.localeCompare(b));
  return { people: list, totals, typeKeys };
}
