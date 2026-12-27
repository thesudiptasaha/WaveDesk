/* Presenter "Screen Name" (N207): the name shown on the video graphics, written in Bangla and in English.
   It is NOT the nickname (the nickname is the name used inside the app). Pure logic, no database calls. */

export const SCREEN_NAME_MAX = 80;

/* The presenter names of a content. presenter_name holds one name; a list written with commas, semicolons, "&" or new lines gives several.
   Examples: 'Rina Akter' -> ['Rina Akter']; 'Rina Akter, Karim Uddin' -> ['Rina Akter','Karim Uddin']; '' -> [] */
export function presenterNamesOf(row) {
  const raw = row && row.presenter_name ? String(row.presenter_name) : '';
  const seen = new Set();
  return raw
    .split(/[,;&\n]/)
    .map((s) => s.trim())
    .filter((s) => {
      if (!s || seen.has(s.toLowerCase())) return false;
      seen.add(s.toLowerCase());
      return true;
    });
}

/* The team member with that full name (credits are stored as full names). Examples: ('rina akter') finds 'Rina Akter'; unknown name -> null */
export function findPresenter(team, name) {
  const key = String(name || '').trim().toLowerCase();
  if (!key) return null;
  return (team || []).find((m) => String(m.full_name || '').trim().toLowerCase() === key) || null;
}

/* The lines of the copy popup, in the order a video editor needs them. member may be null (name not in the team).
   Example: { screen_name_bn:'রিনা', screen_name_en:'Rina A.', full_name:'Rina Akter', nickname:'Rina' } ->
   [{key:'bn',value:'রিনা'},{key:'en',value:'Rina A.'},{key:'full',value:'Rina Akter'},{key:'nick',value:'Rina'}]; a missing value gives value '' */
export function screenNameLines(member, fallbackName = '') {
  const m = member || {};
  return [
    { key: 'bn', value: (m.screen_name_bn || '').trim() },
    { key: 'en', value: (m.screen_name_en || '').trim() },
    { key: 'full', value: (m.full_name || fallbackName || '').trim() },
    { key: 'nick', value: (m.nickname || '').trim() },
  ];
}

/* Clean and check the two screen names before saving. Returns { bn, en, error } (empty text becomes null).
   Examples: ('  রিনা ', 'Rina') -> { bn:'রিনা', en:'Rina', error:'' }; ('', '') -> { bn:null, en:null, error:'' }; 81 letters -> error */
export function cleanScreenNames(bn, en) {
  const b = String(bn == null ? '' : bn).trim();
  const e = String(en == null ? '' : en).trim();
  let error = '';
  if (/[\n\r]/.test(b) || /[\n\r]/.test(e)) error = 'A screen name must be on one line';
  else if (b.length > SCREEN_NAME_MAX || e.length > SCREEN_NAME_MAX) error = `A screen name can be up to ${SCREEN_NAME_MAX} characters`;
  return { bn: b || null, en: e || null, error };
}
