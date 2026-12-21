/* Post-Production page logic (N190). Pure functions: no React, no DOM, no database.
   The page lists every video that waits for an editor, is being edited or waits for review, in the order of its publish time. */
import { POST_STATUSES } from '../utils/constants.js';
import { wordsToDuration } from './workReport.js';

/* Whether a row belongs on the Post-Production page.
   Examples: Editing -> true; Assign Editor -> true; Ready to Publish -> false; Draft -> false. */
export function isPostRowIncluded(row) {
  return !!row && POST_STATUSES.includes(row.status);
}

/* Adds, replaces or removes a row so the list holds only rows that belong on the page.
   Examples: (list, Editing row) -> added or replaced; (list, Ready to Publish row) -> removed. */
export function upsertPostRow(rows, row) {
  const list = Array.isArray(rows) ? rows : [];
  if (!row || row.id == null) return list;
  const without = list.filter((r) => r.id !== row.id);
  if (!isPostRowIncluded(row)) return without.length === list.length ? list : without;
  const idx = list.findIndex((r) => r.id === row.id);
  if (idx === -1) return [...list, row];
  const next = list.slice();
  next[idx] = row;
  return next;
}

/* The status shown in the table.
   Examples: Assign Editor -> assign; Editing -> editing; Editing after a revision request -> revision; Video Review -> review. */
export function postStatus(row) {
  if (!row) return 'editing';
  if (row.status === 'Assign Editor') return 'assign';
  if (row.status === 'Video Review') return 'review';
  return Array.isArray(row.revisions) && row.revisions.length > 0 ? 'revision' : 'editing';
}

/* Words of a script (spaces split the words). Examples: 'a b  c' -> 3; '' -> 0; null -> 0 */
export function scriptWordCount(script) {
  const t = String(script || '').trim();
  return t ? t.split(/\s+/).length : 0;
}

/* The estimated length of the script as m:ss, or '' when there is no script. Example: 130 words -> '1:00' */
export function scriptLength(row) {
  return wordsToDuration(scriptWordCount(row && row.script)).label;
}

/* The latest revision request: { note, actor, time } or null. Example: revisions [{note:'A'},{note:'B'}] -> { note: 'B' } */
export function latestRevision(row) {
  const list = row && Array.isArray(row.revisions) ? row.revisions : [];
  return list.length ? list[list.length - 1] : null;
}

/* The state of the files for the editor.
   Examples: files_problem_at set -> problem; received -> received; delivered but not received -> delivered; else -> missing. */
export function postFilesState(row) {
  if (!row) return 'missing';
  if (row.files_problem_at) return 'problem';
  if (row.files_received_at) return 'received';
  if (row.files_delivered_at) return 'delivered';
  return 'missing';
}

const MINE_FIELDS = ['video_editor', 'data_wrangler', 'multimedia_journalist', 'motion_graphics_designer', 'graphic_designer', 'colorist', 'audio_mixer'];

/* "Only mine": my name is on the content, or it still needs an editor and I am a Video Editor.
   Examples: video_editor 'Asha' and member Asha -> true; Assign Editor with no editor and role_video_editor -> true; other -> false. */
export function isMyPostContent(member, row) {
  if (!member || !row) return false;
  const me = String(member.full_name || '').trim();
  if (me && MINE_FIELDS.some((f) => String(row[f] || '').trim() === me)) return true;
  return member.role_video_editor === true && row.status === 'Assign Editor' && !String(row.video_editor || '').trim();
}

function publishMs(row) {
  const t = row.scheduled_publish_time ? new Date(row.scheduled_publish_time).getTime() : NaN;
  return Number.isNaN(t) ? Number.MAX_SAFE_INTEGER : t;
}

/* Builds the table: rows in the order of the publish time (earliest first, no time last), channel chips and counts.
   Example: A publishes 18:00, B 10:00, C no time -> order B, A, C; counts { total: 3, assign: .., editing: .., review: .. }. */
export function buildPostTable(rows, { actor, onlyMine = false, channel = 'all' } = {}) {
  const eligible = (rows || []).filter(isPostRowIncluded);
  const afterMine = onlyMine ? eligible.filter((r) => isMyPostContent(actor, r)) : eligible;
  const channelMap = new Map();
  afterMine.forEach((r) => {
    const ch = String(r.channel || '').trim() || 'No channel';
    channelMap.set(ch, (channelMap.get(ch) || 0) + 1);
  });
  const channelCounts = Array.from(channelMap.entries()).map(([name, count]) => ({ name, count })).sort((a, b) => a.name.localeCompare(b.name));
  const picked = channel === 'all' ? afterMine : afterMine.filter((r) => (String(r.channel || '').trim() || 'No channel') === channel);
  const list = picked.slice().sort((a, b) => publishMs(a) - publishMs(b) || (a.id > b.id ? 1 : a.id < b.id ? -1 : 0));
  const count = (st) => picked.filter((r) => r.status === st).length;
  return {
    rows: list,
    channelCounts,
    totalBeforeChannel: afterMine.length,
    counts: { total: picked.length, assign: count('Assign Editor'), editing: count('Editing'), review: count('Video Review') },
  };
}
