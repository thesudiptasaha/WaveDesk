/* Production page board (N203). Pure functions, no database calls.
   Three lists, a shoot appears in only one of them:
   - toShoot: contents waiting / shooting / re-shoot + planned or running shoot entries. Order: TODAY first (by time), then OLDER days
     (earliest first), then FUTURE days (nearest first), then the ones with no time.
   - log ("Today's production"): everything shot in the chosen day range, numbered 1, 2, 3 ... with a count per type.
   - followup: shot BEFORE the range start, but the files are still pending or have a problem.
   A day is a Dhaka calendar day (YYYY-MM-DD). */
import { shootStatus, dhakaDay } from './productionTable.js';
import { isMyProductionContent } from './production.js';
import { SHOOT_ENTRY_NO_TYPE, PRODUCTION_LOG_TYPES } from '../utils/constants.js';

const NO_TIME = Number.MAX_SAFE_INTEGER;

function ms(iso) {
  const v = iso ? new Date(iso).getTime() : NaN;
  return Number.isNaN(v) ? NaN : v;
}

function nameOf(team, id) {
  if (!id) return '';
  const m = (team || []).find((t) => t.id === id);
  return m ? m.full_name || '' : '';
}

/* Which group a to-shoot item belongs to, from its time.
   Examples (today 2026-12-26): planned 2026-12-26T10:00+06 -> 'today'; 2026-12-20 -> 'older'; 2026-12-30 -> 'future'; no time -> 'notime'. */
export function shootGroup(timeIso, today) {
  const d = dhakaDay(timeIso);
  if (!d) return 'notime';
  if (d === today) return 'today';
  return d < today ? 'older' : 'future';
}

const GROUP_ORDER = { today: 0, older: 1, future: 2, notime: 3 };

/* One shape for a content and for a shoot entry, so the table can show both.
   team is only used for the shoot entries (they keep member ids, a content keeps names). */
export function itemFromContent(row) {
  return {
    key: `c:${row.id}`,
    source: 'content',
    id: row.id,
    row,
    title: row.slug_name || row.title || 'UNTITLED',
    typeLabel: row.content_type || '',
    uid: row.content_uid || '',
    channel: String(row.channel || '').trim(),
    plannedAt: row.shoot_planned_at || '',
    plannedEndAt: row.shoot_planned_end_at || '',
    startedAt: row.shoot_started_at || '',
    finishedAt: row.shoot_finished_at || '',
    location: row.shoot_location || '',
    crew: {
      production_manager: row.production_manager || '',
      producer: row.producer || '',
      writer: row.writer || '',
      presenter: row.presenter_name || '',
      voice_over_artist: row.voice_over_artist || '',
    },
  };
}

/* A Live content as a log item: it has live times, not shoot times (start = On Air pressed, end = Finish Live).
   Example: live_started_at 14:00, live_finished_at 15:00 -> startedAt 14:00, finishedAt 15:00 */
function itemFromLive(row) {
  const item = itemFromContent(row);
  return { ...item, startedAt: row.live_started_at || '', finishedAt: row.live_finished_at || '' };
}

export function itemFromEntry(entry, team) {
  return {
    key: `e:${entry.id}`,
    source: 'entry',
    id: entry.id,
    entry,
    title: entry.title || 'UNTITLED',
    typeLabel: SHOOT_ENTRY_NO_TYPE,
    uid: entry.content_uid || '',
    channel: '',
    plannedAt: entry.planned_at || '',
    plannedEndAt: entry.planned_end_at || '',
    startedAt: entry.started_at || '',
    finishedAt: entry.finished_at || '',
    location: entry.location || '',
    crew: {
      production_manager: nameOf(team, entry.production_manager_id),
      producer: nameOf(team, entry.producer_id),
      writer: '',
      presenter: nameOf(team, entry.presenter_id),
      voice_over_artist: '',
    },
  };
}

function sortTime(item) {
  const v = ms(item.plannedAt || item.startedAt);
  return Number.isNaN(v) ? NO_TIME : v;
}

/* Shot time of an item (when it was really shot): start, else finish. */
export function shotAt(item) {
  return item.startedAt || item.finishedAt || '';
}

function entryIsMine(actor, entry) {
  if (!actor || !actor.id) return false;
  return [entry.presenter_id, entry.camera_operator_id, entry.producer_id, entry.production_manager_id, entry.created_by].includes(actor.id);
}

/* Builds the board.
   Example: today 2026-12-26, range today..today.
   A = waiting, planned 26 Dec 10:00; B = waiting, planned 20 Dec; C = waiting, planned 30 Dec; D = shot 26 Dec 09:00 (files delivered);
   E = shot 25 Dec, files not delivered -> toShoot [A, B, C], log [D (no. 1)], followup [E]. */
export function buildBoard(rows, entries, { range, today, actor, team = [], onlyMine = false, channel = 'all' }) {
  const { start, end } = range;
  const contents = (rows || []).filter((r) => r && r.status !== 'Dropped' && r.status !== 'On Hold');
  const mineContents = onlyMine ? contents.filter((r) => isMyProductionContent(actor, r)) : contents;
  const chOf = (r) => String(r.channel || '').trim() || 'No channel';

  const channelMap = new Map();
  mineContents.forEach((r) => channelMap.set(chOf(r), (channelMap.get(chOf(r)) || 0) + 1));
  const channelCounts = Array.from(channelMap.entries()).map(([name, count]) => ({ name, count })).sort((a, b) => a.name.localeCompare(b.name));

  const pickedContents = channel === 'all' ? mineContents : mineContents.filter((r) => chOf(r) === channel);
  /* an entry that was made into a content is shown as that content, not twice */
  const liveEntries = (entries || []).filter((e) => e && e.status !== 'cancelled' && !e.converted_content_id);
  const pickedEntries = channel !== 'all' ? [] : onlyMine ? liveEntries.filter((e) => entryIsMine(actor, e)) : liveEntries;

  const toShoot = [];
  const log = [];
  const followup = [];
  const inRange = (iso) => {
    const d = dhakaDay(iso);
    return !!d && d >= start && d <= end;
  };

  pickedContents.forEach((r) => {
    /* the log counts only Explainer, Package, Live and Recorded Live; a Live is on the log from the moment it goes on air */
    if (r.content_type === 'LIVE') {
      const live = itemFromLive(r);
      if (live.startedAt && inRange(live.startedAt)) log.push({ ...live, state: 'shot' });
      return;
    }
    const s = shootStatus(r);
    const item = itemFromContent(r);
    if (s === 'waiting' || s === 'shooting' || s === 'reshoot') {
      toShoot.push({ ...item, state: s, group: shootGroup(r.shoot_planned_at || r.shoot_started_at, today) });
    } else if (s === 'shot' || s === 'files' || s === 'problem') {
      const when = shotAt(item);
      if (inRange(when) && PRODUCTION_LOG_TYPES.includes(r.content_type)) log.push({ ...item, state: s });
      /* a file follow-up of any type stays visible; the other types (SOT, Show, Podcast) are not in the log, so they wait here whatever the day */
      else if ((s === 'files' || s === 'problem') && (!PRODUCTION_LOG_TYPES.includes(r.content_type) || !when || dhakaDay(when) < start)) followup.push({ ...item, state: s });
    }
  });

  pickedEntries.forEach((e) => {
    const item = itemFromEntry(e, team);
    if (e.status === 'planned' || e.status === 'shooting') {
      toShoot.push({ ...item, state: e.status === 'shooting' ? 'shooting' : 'waiting', group: shootGroup(e.planned_at || e.started_at, today) });
    } else if (e.status === 'shot' && inRange(shotAt(item) || e.planned_at)) {
      log.push({ ...item, state: 'shot' });
    }
  });

  toShoot.sort((a, b) => {
    if (a.group !== b.group) return GROUP_ORDER[a.group] - GROUP_ORDER[b.group];
    return sortTime(a) - sortTime(b);
  });
  log.sort((a, b) => (ms(shotAt(a)) || 0) - (ms(shotAt(b)) || 0));
  log.forEach((it, i) => { it.no = i + 1; });
  followup.sort((a, b) => (ms(shotAt(a)) || 0) - (ms(shotAt(b)) || 0));

  /* A count per type for the log: "SHOW 2, SOT 3, Audition 1" (biggest first). */
  const typeMap = new Map();
  log.forEach((it) => typeMap.set(it.typeLabel || 'Other', (typeMap.get(it.typeLabel || 'Other') || 0) + 1));
  const typeCounts = Array.from(typeMap.entries()).map(([label, count]) => ({ label, count })).sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));

  return {
    toShoot,
    log,
    followup,
    typeCounts,
    channelCounts,
    totalBeforeChannel: mineContents.length,
    counts: {
      toShoot: toShoot.length,
      shootingNow: toShoot.filter((i) => i.state === 'shooting').length,
      log: log.length,
      followup: followup.length,
    },
  };
}

/* The day range of a preset. Examples (today 2026-12-26): 'today' -> {start:'2026-12-26', end:'2026-12-26'};
   'yesterday' -> {start:'2026-12-25', end:'2026-12-25'}; 'last7' -> {start:'2026-12-20', end:'2026-12-26'}. */
export function boardRange(preset, today, custom, addDays) {
  if (preset === 'yesterday') return { start: addDays(today, -1), end: addDays(today, -1) };
  if (preset === 'last7') return { start: addDays(today, -6), end: today };
  if (preset === 'custom' && custom && custom.start && custom.end) return { start: custom.start, end: custom.end };
  return { start: today, end: today };
}

/* Who may add and run shoot entries (same as the database function can_manage_shoots()):
   Owner, Manager, Producer, Production Manager, Camera Operator.
   Examples: { role: 'manager' } -> true; { role_producer: true } -> true; { role_writer: true } -> false; inactive -> false. */
export function canManageShoots(m) {
  return !!m && m.active !== false && (m.role === 'owner' || m.role === 'manager' || m.role_producer === true || m.role_production_manager === true || m.role_camera_operator === true);
}

/* Which content types "Make content" offers (the ones shot in the studio; same list as the database check in link_content_to_shoot).
   Example: SHOOT_MAKE_TYPES includes 'SHOW' and 'SOT', not 'PHOTO CARD' or 'LIVE'. */
export const SHOOT_MAKE_TYPES = ['EXPLAINER', 'RECORDED LIVE', 'SOT', 'SHOW', 'PODCAST'];

/* The values to pre-fill a New Content form from a shoot entry ("Make content"). Example: entry {title:'Test with Rina', planned_at, location:'Studio 2',
   presenter_id} -> { slug_name: 'Test with Rina', shoot_location: 'Studio 2', presenter_name: 'Rina...' , ... }. */
export function contentPrefillFromEntry(entry, team) {
  return {
    title: entry.title || '',
    slug_name: entry.title || '',
    shoot_location: entry.location || '',
    shoot_planned_at: entry.planned_at || '',
    shoot_planned_end_at: entry.planned_end_at || '',
    presenter_name: nameOf(team, entry.presenter_id),
    camera_operator: nameOf(team, entry.camera_operator_id),
    producer: nameOf(team, entry.producer_id),
    production_manager: nameOf(team, entry.production_manager_id),
  };
}
