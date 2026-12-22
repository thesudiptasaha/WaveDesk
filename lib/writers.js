/* Writers page logic (N196). Pure functions: no React, no DOM, no database.
   The page shows the scripts of writers: still being written (Draft), returned by an approver, waiting for approval
   (Script Submitted) and approved in the last PRODUCTION_LOOKBACK_DAYS days. */
import { WRITER_OPEN_STATUSES, WRITER_APPROVED_STATUSES, WRITER_NO_SCRIPT_TYPES, PRODUCTION_LOOKBACK_DAYS } from '../utils/constants.js';
import { wordsToDuration } from './workReport.js';

/* Who may open the Writers page: an active member with the Research & Script Writer role tick (Owner and Managers too, only with the tick).
   Examples: active role_research_script_writer -> true; Manager without the tick -> false; inactive writer -> false; null -> false. */
export function canSeeWritersPage(m) {
  return !!m && m.active !== false && m.role_research_script_writer === true;
}

/* Whether a row can appear on the page at all (it has a script and is in a script step; age is checked later).
   Examples: Draft EXPLAINER -> true; UNCUT Draft -> false; PHOTO CARD -> false; Dropped -> false; Editing -> true. */
export function isWriterRowIncluded(row) {
  if (!row || WRITER_NO_SCRIPT_TYPES.includes(row.content_type)) return false;
  return WRITER_OPEN_STATUSES.includes(row.status) || WRITER_APPROVED_STATUSES.includes(row.status);
}

/* Adds, replaces or removes a row so the list holds only rows that can appear on the page.
   Examples: (list, Draft row) -> added or replaced; (list, row now On Hold) -> removed. */
export function upsertWriterRow(rows, row) {
  const list = Array.isArray(rows) ? rows : [];
  if (!row || row.id == null) return list;
  const without = list.filter((r) => r.id !== row.id);
  if (!isWriterRowIncluded(row)) return without.length === list.length ? list : without;
  const idx = list.findIndex((r) => r.id === row.id);
  if (idx === -1) return [...list, row];
  const next = list.slice();
  next[idx] = row;
  return next;
}

function statusEntries(row) {
  return (Array.isArray(row && row.audit_log) ? row.audit_log : []).filter((e) => e && e.kind === 'status');
}

/* The entry that sent a script back: the newest status entry that moved the content to Draft, when it came from Script Submitted.
   Examples: [... Script Submitted -> Draft 'Too long'] on a Draft row -> that entry; a Draft row that was never submitted -> null. */
export function returnEntry(row) {
  if (!row || row.status !== 'Draft') return null;
  const toDraft = statusEntries(row).filter((e) => e.to === 'Draft');
  const last = toDraft[toDraft.length - 1];
  return last && last.from === 'Script Submitted' ? last : null;
}

/* The entry that approved a script: the newest status entry that left Script Submitted for something other than Draft.
   Example: Script Submitted -> Ready for Shoot by Asha -> that entry; none -> null. */
export function approvalEntry(row) {
  const list = statusEntries(row).filter((e) => e.from === 'Script Submitted' && e.to !== 'Draft');
  return list.length ? list[list.length - 1] : null;
}

/* Stage shown on the page: returned | draft | waiting | approved.
   Examples: Draft sent back -> returned; Draft -> draft; Script Submitted -> waiting; Editing -> approved. */
export function writerStage(row) {
  if (!row) return 'draft';
  if (row.status === 'Script Submitted') return 'waiting';
  if (row.status === 'Draft') return returnEntry(row) ? 'returned' : 'draft';
  return 'approved';
}

/* Words of the script: tags are removed, spaces split the words. Examples: '<p>a b</p><p>c</p>' -> 3; '' -> 0; null -> 0 */
export function writerWordCount(script) {
  const t = String(script || '').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').trim();
  return t ? t.split(/\s+/).length : 0;
}

/* Estimated length m:ss from the words (130 per minute), '' when there is no script. Example: 130 words -> '1:00' */
export function writerLength(row) {
  const n = writerWordCount(row && row.script);
  return n ? wordsToDuration(n).label : '';
}

/* "Mine" = I am the writer of the content. Examples: writer 'Asha' and member Asha -> true; other writer -> false. */
export function isMyScript(member, row) {
  if (!member || !row) return false;
  const me = String(member.full_name || '').trim();
  return !!me && String(row.writer || '').trim() === me;
}

const STAGE_ORDER = { returned: 0, draft: 1, waiting: 2, approved: 3 };

function publishMs(row) {
  const t = row.scheduled_publish_time ? new Date(row.scheduled_publish_time).getTime() : NaN;
  return Number.isNaN(t) ? Number.MAX_SAFE_INTEGER : t;
}

function isRecentApproved(row, nowMs) {
  const t = row.updated_at ? new Date(row.updated_at).getTime() : NaN;
  if (Number.isNaN(t)) return true;
  return nowMs - t <= PRODUCTION_LOOKBACK_DAYS * 24 * 3600 * 1000;
}

/* Builds the table. tab 'mine' keeps my scripts, 'all' keeps every writer's. stage 'all' or one stage.
   Order: returned first, then draft, waiting, approved; inside a stage the earliest publish time first (no time last).
   Approved scripts older than PRODUCTION_LOOKBACK_DAYS days are left out.
   Example: tab 'mine', my Draft + my Script Submitted + another writer's Draft -> 2 rows, counts { all: 2, draft: 1, waiting: 1 }. */
export function buildWriterTable(rows, { actor, tab = 'mine', stage = 'all', channel = 'all', nowMs = Date.now() } = {}) {
  const eligible = (rows || []).filter((r) => isWriterRowIncluded(r) && (writerStage(r) !== 'approved' || isRecentApproved(r, nowMs)));
  const afterTab = tab === 'mine' ? eligible.filter((r) => isMyScript(actor, r)) : eligible;
  const channelMap = new Map();
  afterTab.forEach((r) => {
    const ch = String(r.channel || '').trim() || 'No channel';
    channelMap.set(ch, (channelMap.get(ch) || 0) + 1);
  });
  const channelCounts = Array.from(channelMap.entries()).map(([name, count]) => ({ name, count })).sort((a, b) => a.name.localeCompare(b.name));
  const afterChannel = channel === 'all' ? afterTab : afterTab.filter((r) => (String(r.channel || '').trim() || 'No channel') === channel);
  const counts = { all: afterChannel.length, returned: 0, draft: 0, waiting: 0, approved: 0 };
  afterChannel.forEach((r) => { counts[writerStage(r)] += 1; });
  const picked = stage === 'all' ? afterChannel : afterChannel.filter((r) => writerStage(r) === stage);
  const list = picked.slice().sort((a, b) => STAGE_ORDER[writerStage(a)] - STAGE_ORDER[writerStage(b)] || publishMs(a) - publishMs(b) || (a.id > b.id ? 1 : a.id < b.id ? -1 : 0));
  return { rows: list, channelCounts, totalBeforeChannel: afterTab.length, counts };
}
