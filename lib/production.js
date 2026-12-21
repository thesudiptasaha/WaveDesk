// lib/production.js
// Pure business logic for the Production page (no React, no DOM, no Supabase).

import {
  typeIsCard,
  typeSkipsShoot,
  rolesInDrawerGroup,
  todayDhaka,
  addDaysYmd,
} from './core.js';
import {
  PRODUCTION_LOOKBACK_DAYS,
  PRODUCTION_EXCLUDED_STATUSES,
  PRODUCTION_WAITING_STATUSES,
  PRODUCTION_POST_SHOOT_STATUSES,
} from '../utils/constants.js';

const CREW_FIELDS = rolesInDrawerGroup('crew').map((r) => r.field);

/* Whether a content type is a video type that has a shooting step.
   Examples: 'EXPLAINER' -> true; 'SHOW' -> true; 'UNCUT' -> false; 'PHOTO CARD' -> false. */
export function isProductionEligibleType(type) {
  if (!type) return false;
  return !typeIsCard(type) && !typeSkipsShoot(type);
}

/* Converts a YYYY-MM-DD date string in Asia/Dhaka (UTC+06:00) to a UTC ISO start-of-day timestamp.
   Examples: '2026-12-19' -> '2026-12-18T18:00:00.000Z'; '' -> null. */
export function dhakaDayStartIso(ymd) {
  if (!ymd || typeof ymd !== 'string') return null;
  const d = new Date(`${ymd}T00:00:00+06:00`);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

/* Computes UTC ISO timestamps for today start and lookback start in Asia/Dhaka.
   Examples: (new Date('2026-12-19T10:00:00Z'), 14) -> { todayStr: '2026-12-19', todayStartIso: '2026-12-18T18:00:00.000Z', lookbackStartIso: '2026-12-04T18:00:00.000Z' }. */
export function getProductionWindowBounds(now = new Date(), lookbackDays = PRODUCTION_LOOKBACK_DAYS) {
  const todayStr = todayDhaka(now);
  const lookbackYmd = addDaysYmd(todayStr, -lookbackDays);
  return {
    todayStr,
    todayStartIso: dhakaDayStartIso(todayStr),
    lookbackStartIso: dhakaDayStartIso(lookbackYmd),
  };
}

/* Whether a content row belongs in the Production page dataset.
   Examples: Ready for Shoot EXPLAINER -> true; Published EXPLAINER -> false; Ready for Shoot UNCUT -> false;
   Editing SOT without files_delivered_at shot 5 days ago -> true. */
export function isProductionRowIncluded(row, now = new Date(), lookbackDays = PRODUCTION_LOOKBACK_DAYS) {
  if (!row || !isProductionEligibleType(row.content_type)) return false;
  if (PRODUCTION_EXCLUDED_STATUSES.includes(row.status)) return false;

  if (PRODUCTION_WAITING_STATUSES.includes(row.status)) return true;
  if (row.files_problem_at) return true;

  const { todayStartIso, lookbackStartIso } = getProductionWindowBounds(now, lookbackDays);
  const startedMs = row.shoot_started_at ? new Date(row.shoot_started_at).getTime() : NaN;
  const todayStartMs = todayStartIso ? new Date(todayStartIso).getTime() : NaN;
  const lookbackStartMs = lookbackStartIso ? new Date(lookbackStartIso).getTime() : NaN;

  if (!Number.isNaN(startedMs) && !Number.isNaN(todayStartMs) && startedMs >= todayStartMs) {
    return true;
  }

  if (
    PRODUCTION_POST_SHOOT_STATUSES.includes(row.status) &&
    !row.files_delivered_at &&
    !Number.isNaN(startedMs) &&
    !Number.isNaN(lookbackStartMs) &&
    startedMs >= lookbackStartMs
  ) {
    return true;
  }

  return false;
}

/* Whether a content row is "mine" for a crew member under the "Only mine" filter:
   1) any of the 11 crew fields or files_delivered_by equals member.full_name (trimmed);
   2) Ready for Shoot with empty camera_operator when member.role_camera_operator === true;
   3) post-shoot status with empty files_delivered_at and empty files_problem_at when member.role_data_wrangler === true.
   Examples: ({ full_name: 'Karim' }, { camera_operator: 'Karim' }) -> true;
   ({ full_name: 'Karim', role_camera_operator: true }, { status: 'Ready for Shoot', camera_operator: '' }) -> true;
   ({ full_name: 'Rafi', role_data_wrangler: true }, { status: 'Assign Editor', files_delivered_at: null, files_problem_at: null }) -> true;
   ({ full_name: 'Karim' }, { writer: 'Karim' }) -> false. */
export function isMyProductionContent(member, row) {
  if (!member || !row) return false;
  const meName = String(member.full_name || '').trim();
  if (meName) {
    for (const field of CREW_FIELDS) {
      if (String(row[field] || '').trim() === meName) return true;
    }
    if (String(row.files_delivered_by || '').trim() === meName) return true;
  }
  if (
    member.role_camera_operator === true &&
    row.status === 'Ready for Shoot' &&
    !String(row.camera_operator || '').trim()
  ) {
    return true;
  }
  if (
    member.role_data_wrangler === true &&
    PRODUCTION_POST_SHOOT_STATUSES.includes(row.status) &&
    !row.files_delivered_at &&
    !row.files_problem_at
  ) {
    return true;
  }
  return false;
}

/* Formats shoot duration from start and finish ISO timestamps.
   Examples: ('...10:00Z', '...11:25Z') -> '1 h 25 min'; ('...10:00Z', '...10:40Z') -> '40 min'; (null, null) -> null. */
export function formatShootDuration(startIso, endIso) {
  if (!startIso || !endIso) return null;
  const start = new Date(startIso).getTime();
  const end = new Date(endIso).getTime();
  if (Number.isNaN(start) || Number.isNaN(end) || end <= start) return null;
  const totalMins = Math.round((end - start) / 60000);
  const h = Math.floor(totalMins / 60);
  const m = totalMins % 60;
  if (h > 0) return `${h} h ${m} min`;
  return `${m} min`;
}

/* Upserts or removes a single row in the Production list using eligibility rules (no rundown range eviction).
   Examples: eligible new row -> appended; row changed to Published -> removed; older updated_at -> ignored. */
export function upsertProductionRow(list, row, now = new Date(), lookbackDays = PRODUCTION_LOOKBACK_DAYS) {
  const prev = Array.isArray(list) ? list : [];
  if (!row || row.id == null) return prev;
  const existingIdx = prev.findIndex((r) => r.id === row.id);
  const existing = existingIdx >= 0 ? prev[existingIdx] : null;

  if (existing && existing.updated_at && row.updated_at) {
    const existingTime = new Date(existing.updated_at).getTime();
    const incomingTime = new Date(row.updated_at).getTime();
    if (!Number.isNaN(existingTime) && !Number.isNaN(incomingTime) && incomingTime < existingTime) {
      return prev;
    }
  }

  const included = isProductionRowIncluded(row, now, lookbackDays);
  if (!included) {
    if (existingIdx < 0) return prev;
    return prev.filter((r) => r.id !== row.id);
  }

  if (existingIdx >= 0) {
    const next = [...prev];
    next[existingIdx] = row;
    return next;
  }
  return [...prev, row];
}

function timeVal(iso, fallback = Number.MAX_SAFE_INTEGER) {
  if (!iso) return fallback;
  const t = new Date(iso).getTime();
  return Number.isNaN(t) ? fallback : t;
}

/* Filters and groups Production rows into the 6 status-based sections, channel counts, and top stat counts.
   Examples: Ready for Shoot -> sections.waiting; Shooting -> sections.shooting;
   Assign Editor shot today with no files_delivered_at -> in both sections.shotToday and sections.filesPending. */
export function groupProductionRows(
  rows = [],
  { actor = null, onlyMine = false, channel = 'all', now = new Date(), lookbackDays = PRODUCTION_LOOKBACK_DAYS } = {}
) {
  const { todayStr, lookbackStartIso } = getProductionWindowBounds(now, lookbackDays);
  const lookbackStartMs = lookbackStartIso ? new Date(lookbackStartIso).getTime() : NaN;

  const eligible = (rows || []).filter((r) => isProductionRowIncluded(r, now, lookbackDays));
  const afterMine = onlyMine ? eligible.filter((r) => isMyProductionContent(actor, r)) : eligible;

  const channelMap = new Map();
  for (const r of afterMine) {
    const ch = String(r.channel || '').trim() || 'No channel';
    channelMap.set(ch, (channelMap.get(ch) || 0) + 1);
  }
  const channelCounts = Array.from(channelMap.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => a.name.localeCompare(b.name));

  const filtered =
    channel === 'all'
      ? afterMine
      : afterMine.filter((r) => (String(r.channel || '').trim() || 'No channel') === channel);

  const waiting = [];
  const shooting = [];
  const shotToday = [];
  const filesPending = [];
  const problems = [];
  const reshoot = [];

  for (const r of filtered) {
    if (r.status === 'Ready for Shoot') {
      waiting.push(r);
    } else if (r.status === 'Shooting') {
      shooting.push(r);
    } else if (r.status === 'Re-Shoot') {
      reshoot.push(r);
    }

    if (
      r.shoot_started_at &&
      todayDhaka(r.shoot_started_at) === todayStr &&
      !PRODUCTION_WAITING_STATUSES.includes(r.status)
    ) {
      shotToday.push(r);
    }

    if (
      PRODUCTION_POST_SHOOT_STATUSES.includes(r.status) &&
      !r.files_delivered_at &&
      !r.files_problem_at &&
      r.shoot_started_at &&
      !Number.isNaN(lookbackStartMs) &&
      new Date(r.shoot_started_at).getTime() >= lookbackStartMs
    ) {
      filesPending.push(r);
    }

    if (r.files_problem_at) {
      problems.push(r);
    }
  }

  /* Planned shoots first (earliest first), then the ones without a plan by their publish time. */
  waiting.sort((a, b) => {
    if (a.shoot_planned_at && b.shoot_planned_at) return timeVal(a.shoot_planned_at) - timeVal(b.shoot_planned_at);
    if (a.shoot_planned_at) return -1;
    if (b.shoot_planned_at) return 1;
    return timeVal(a.scheduled_publish_time) - timeVal(b.scheduled_publish_time);
  });
  shooting.sort((a, b) => timeVal(a.shoot_started_at) - timeVal(b.shoot_started_at));
  shotToday.sort((a, b) => timeVal(a.shoot_started_at) - timeVal(b.shoot_started_at));
  filesPending.sort((a, b) => timeVal(a.shoot_started_at) - timeVal(b.shoot_started_at));
  problems.sort((a, b) => timeVal(b.files_problem_at, 0) - timeVal(a.files_problem_at, 0));
  reshoot.sort((a, b) => timeVal(a.scheduled_publish_time) - timeVal(b.scheduled_publish_time));

  return {
    totalBeforeChannel: afterMine.length,
    channelCounts,
    sections: {
      waiting,
      shooting,
      shotToday,
      filesPending,
      problems,
      reshoot,
    },
    counts: {
      waiting: waiting.length,
      shotToday: shotToday.length,
      filesPending: filesPending.length,
      problems: problems.length,
    },
  };
}

/* Planned shoot text for the Production page. fmtStamp(iso) -> '23 Dec, 10:00 AM'; fmtTime(iso) -> '12:00 PM'.
   Examples: start only -> '23 Dec, 10:00 AM'; start and finish on the same day -> '23 Dec, 10:00 AM – 12:00 PM'; none -> ''. */
export function plannedShootText(row, fmtStamp, fmtTime) {
  if (!row || !row.shoot_planned_at) return '';
  const start = fmtStamp(row.shoot_planned_at);
  if (!row.shoot_planned_end_at) return start;
  const sameDay = new Date(row.shoot_planned_at).toDateString() === new Date(row.shoot_planned_end_at).toDateString();
  return `${start} – ${sameDay ? fmtTime(row.shoot_planned_end_at) : fmtStamp(row.shoot_planned_end_at)}`;
}
