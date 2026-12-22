/* Pure logic for tasks that one member gives to another (N199, no React, no database).
   A given task is ONE row in personal_tasks: member_id = the receiver, given_by = the giver.
   Example: tasks [own, from-boss, gave-to-ali] with myId 'me' -> splitTasks gives
   { mine: [own, from-boss], given: [gave-to-ali] }. */

export const GIVEN_REASON_MAX = 500;

/* Returned tasks vanish from the receiver's list; the giver sees them with the reason. */
export function splitTasks(tasks, myId) {
  const mine = [];
  const given = [];
  (tasks || []).forEach((t) => {
    if (t.member_id === myId) {
      if (!t.returned_at) mine.push(t);
    } else if (t.given_by === myId) {
      given.push(t);
    }
  });
  return { mine, given };
}

/* 'returned' | 'done' | 'open'
   Example: { returned_at: '2026-12-23T01:00:00Z', status: 'open' } -> 'returned' */
export function givenState(task) {
  if (task.returned_at) return 'returned';
  return task.status === 'done' ? 'done' : 'open';
}

/* Who the giver can pick: active staff (not external), not himself, sorted by name.
   Example: team [me, ali(active), bob(external), cy(inactive)] -> [ali] */
export function giveTargets(team, myId) {
  return (team || [])
    .filter((m) => m.id !== myId && m.active !== false && m.member_type !== 'external')
    .sort((a, b) => String(a.full_name || a.name || '').localeCompare(String(b.full_name || b.name || '')));
}

/* Open and returned tasks first (the giver must act on returned ones), then open, then done (newest first). */
export function sortGiven(given) {
  const rank = { returned: 0, open: 1, done: 2 };
  return [...(given || [])].sort((a, b) => {
    const ra = rank[givenState(a)];
    const rb = rank[givenState(b)];
    if (ra !== rb) return ra - rb;
    return String(b.updated_at || '').localeCompare(String(a.updated_at || ''));
  });
}
