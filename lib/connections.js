/* Connected contents (N186): a content can point at other contents by their Content ID (for example Part 1 / Part 2).
   Pure functions, no database calls. */

/* Adds one Content ID to the list. Returns { list, error }. Blank, itself and duplicates are refused.
   Examples: (['CON-0001'], ' con-0002 ', 'CON-0009') -> { list: ['CON-0001', 'CON-0002'], error: '' };
             ([], 'CON-0009', 'CON-0009') -> { list: [], error: 'A content cannot be connected to itself' };
             (['CON-0001'], 'CON-0001', 'CON-0009') -> { list: ['CON-0001'], error: 'Already connected' };
             ([], '   ', 'CON-0009') -> { list: [], error: 'Type a Content ID' } */
export function addConnection(list, input, ownUid) {
  const cur = Array.isArray(list) ? list : [];
  const id = String(input || '').trim().toUpperCase();
  if (!id) return { list: cur, error: 'Type a Content ID' };
  if (id === String(ownUid || '').trim().toUpperCase()) return { list: cur, error: 'A content cannot be connected to itself' };
  if (cur.some((x) => String(x).toUpperCase() === id)) return { list: cur, error: 'Already connected' };
  return { list: [...cur, id], error: '' };
}

/* Examples: (['A', 'B'], 'A') -> ['B']; ([], 'A') -> [] */
export function removeConnection(list, id) {
  return (Array.isArray(list) ? list : []).filter((x) => x !== id);
}
