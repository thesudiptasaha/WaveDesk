/* Studio locations (N215). Pure functions: no React, no DOM, no database.
   Setup > Locations keeps the list of places where the station shoots. A shoot location picker shows that list plus "Other".
   contents.shoot_location stays free text, so old values and "Other" values keep working. */

export const OTHER_LOCATION = '__other__';

/* The list sorted by name, blank names dropped.
   Examples: [{name:'Studio 2'},{name:'Outdoor'}] -> ['Outdoor','Studio 2']; [{name:' '}] -> [] */
export function locationNames(list) {
  return (list || [])
    .map((x) => (typeof x === 'string' ? x : (x && x.name) || '').trim())
    .filter(Boolean)
    .sort((a, b) => a.localeCompare(b, undefined, { sensitivity: 'base' }));
}

/* What the picker shows for the saved text.
   Examples: ('studio 1', ['Studio 1']) -> { choice: 'Studio 1', other: '' }  (list entry, saved spelling wins)
             ('Mirpur Stadium', ['Studio 1']) -> { choice: '__other__', other: 'Mirpur Stadium' }
             ('', ['Studio 1']) -> { choice: '', other: '' } */
export function locationChoice(value, names) {
  const v = (value || '').trim();
  if (!v) return { choice: '', other: '' };
  const hit = (names || []).find((n) => n.toLowerCase() === v.toLowerCase());
  if (hit) return { choice: hit, other: '' };
  return { choice: OTHER_LOCATION, other: v };
}

/* Why a new list entry is not allowed, or ''.
   Examples: ('', []) -> 'Write a location name'; ('studio 1', ['Studio 1']) -> 'This location is already in the list'; ('Studio 3', ['Studio 1']) -> '' */
export function locationError(name, names) {
  const n = (name || '').trim();
  if (!n) return 'Write a location name';
  if (n.length > 120) return 'Location name can be up to 120 characters';
  if ((names || []).some((x) => x.toLowerCase() === n.toLowerCase())) return 'This location is already in the list';
  return '';
}
