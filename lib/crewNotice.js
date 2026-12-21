/* Pure rules for podcast crew notices (no React, no database).
   The database trigger (sql/2026-12-22_podcast_crew_notice.sql) sends the in-app message and writes crew_notices rows;
   this file decides what the screens show: who still needs to be told, and whether a notice is late. */

export const CREW_NOTICE_RULES = [
  { key: 'set_designer', label: 'Set Designer', leadHours: 48 },
  { key: 'light_designer', label: 'Light Designer', leadHours: 24 },
  { key: 'makeup_artist', label: 'Makeup Artist', leadHours: 0 },
  { key: 'graphic_designer', label: 'Graphic Designer', leadHours: 168, newPodcastOnly: true },
];

const HOUR = 3600 * 1000;

/* A podcast is "new" for the graphic designer when this is episode 1 (first episode, or first of a new season).
   Examples: { episode: 1 } -> true; { episode: 3 } -> false; {} -> false. */
export function isNewPodcastEpisode(row) {
  return !!row && Number(row.episode) === 1;
}

/* The rules that apply to this content (Graphic Designer only for a new podcast).
   Example: episode 1 -> 4 rules; episode 2 -> 3 rules. */
export function rulesFor(row) {
  return CREW_NOTICE_RULES.filter((r) => !r.newPodcastOnly || isNewPodcastEpisode(row));
}

/* True when the shoot is closer than the lead time.
   Examples (now = 1 Jan 12:00): shoot 1 Jan 18:00, lead 24 h -> true; shoot 5 Jan, lead 24 h -> false; lead 0 -> false. */
export function isLateNotice(plannedIso, leadHours, nowMs = Date.now()) {
  if (!plannedIso) return false;
  const t = new Date(plannedIso).getTime();
  if (Number.isNaN(t)) return false;
  return t - nowMs < leadHours * HOUR;
}

const sameTime = (a, b) => !!a && !!b && new Date(a).getTime() === new Date(b).getTime();

/* Status of every crew notice of one PODCAST content.
   state: 'unassigned' (nobody set) | 'no_date' (person set, no planned shoot time) | 'told' (a notice exists for this
   person and this shoot time) | 'phone' (person is not a team member: tell by phone) | 'waiting' (should have been sent).
   late: the notice was (or would be) later than the lead time. */
export function crewNoticeStatus(row, notices, team, nowMs = Date.now()) {
  const names = new Set((team || []).filter((m) => m.active !== false).map((m) => m.full_name));
  return rulesFor(row).map((rule) => {
    const person = (row[rule.key] || '').trim();
    const base = { key: rule.key, label: rule.label, person, leadHours: rule.leadHours };
    if (!person) return { ...base, state: 'unassigned', late: false };
    if (!row.shoot_planned_at) return { ...base, state: 'no_date', late: false };
    const found = (notices || []).find(
      (n) => n.content_id === String(row.id) && n.role_key === rule.key && n.person_name === person && sameTime(n.shoot_planned_at, row.shoot_planned_at)
    );
    if (found) return { ...base, state: 'told', late: found.late === true, source: found.source, at: found.created_at };
    const late = isLateNotice(row.shoot_planned_at, rule.leadHours, nowMs);
    return { ...base, state: names.has(person) ? 'waiting' : 'phone', late };
  });
}

/* Items for the Production page "Crew to tell" box: every notice still open on a PODCAST that has a shoot time
   in the future (or no time yet but crew set), earliest shoot first.
   Example: one Light Designer 'phone' item on a podcast shooting tomorrow -> [{ row, ...status }]. */
export function crewToTell(rows, notices, team, nowMs = Date.now()) {
  const out = [];
  for (const row of rows || []) {
    if (row.content_type !== 'PODCAST' || row.shoot_started_at) continue;
    if (row.shoot_planned_at && new Date(row.shoot_planned_at).getTime() < nowMs - 12 * HOUR) continue;
    for (const s of crewNoticeStatus(row, notices, team, nowMs)) {
      if (s.state === 'waiting' || s.state === 'phone' || (s.state === 'unassigned' && row.shoot_planned_at) || s.state === 'no_date') out.push({ row, ...s });
    }
  }
  const when = (i) => (i.row.shoot_planned_at ? new Date(i.row.shoot_planned_at).getTime() : Infinity);
  return out.sort((a, b) => when(a) - when(b));
}
