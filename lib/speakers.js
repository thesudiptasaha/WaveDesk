/* Speakers of an Uncut or SOT content (N218). Pure functions: no React, no DOM, no database.
   contents.speakers = list of { id, name, identity, designation, political_designation }. Only the name is required.
   The shoot place and date/time are the content's existing Location and shoot times (shown once, not per speaker). */

export const SPEAKER_TYPES = ['UNCUT', 'VOX POP', 'SOT'];
export const MAX_SPEAKERS = 20;

/* Which types have a speakers list. Examples: 'UNCUT' -> true; 'VOX POP' -> true; 'SOT' -> true; 'EXPLAINER' -> false */
export const typeHasSpeakers = (type) => SPEAKER_TYPES.includes(type);

/* A new empty speaker row. Example: newSpeaker('s1') -> { id:'s1', name:'', identity:'', designation:'', political_designation:'' } */
export const newSpeaker = (id) => ({ id, name: '', identity: '', designation: '', political_designation: '' });

/* The list as stored, cleaned (text trimmed, rows without an id or name text kept as they are for editing).
   Examples: (null) -> []; ([{id:'a', name:' Rahim '}]) -> [{id:'a', name:'Rahim', identity:'', designation:'', political_designation:''}] */
export function normalizeSpeakers(list) {
  if (!Array.isArray(list)) return [];
  return list
    .filter((s) => s && typeof s === 'object')
    .map((s, i) => ({
      id: s.id || `sp-${i + 1}`,
      name: String(s.name || '').trim(),
      identity: String(s.identity || '').trim(),
      designation: String(s.designation || '').trim(),
      political_designation: String(s.political_designation || '').trim(),
    }));
}

/* Why the list cannot be saved, or ''. Examples: ([{name:' '}]) -> 'Every speaker needs a name'; ([{name:'A'}]) -> '' */
export function speakersError(list) {
  const l = Array.isArray(list) ? list : [];
  if (l.length > MAX_SPEAKERS) return `A content can have up to ${MAX_SPEAKERS} speakers`;
  if (l.some((s) => !String((s && s.name) || '').trim())) return 'Every speaker needs a name';
  return '';
}

/* One speaker as plain text for copying into a lower third.
   Example: ({name:'Rahim', identity:'Resident', designation:'', political_designation:'MP'}) -> 'Rahim, Resident, MP' */
export function speakerLine(s) {
  return [s && s.name, s && s.identity, s && s.designation, s && s.political_designation]
    .map((x) => String(x || '').trim())
    .filter(Boolean)
    .join(', ');
}
