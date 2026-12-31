/* Uncut and Vox Pop field entries (N228). Pure functions: no React, no DOM, no database.
   An entry = one Multimedia Journalist's collection at one place or event on one day. It holds many UNCUT / VOX POP contents
   (contents.field_entry_id). The contents then go to editing and are published one by one at different times. */

export const UNCUT_LIKE_TYPES = ['UNCUT', 'VOX POP'];
export const CLIP_LABEL = { UNCUT: 'Uncut', 'VOX POP': 'Vox Pop' };
export const MAX_CLIPS = 30;
export const SLUG_TEXT_MAX = 60;

/* Does this type work like an Uncut (reporter footage straight to the editor, no script, no shoot steps)?
   Examples: 'UNCUT' -> true; 'VOX POP' -> true; 'EXPLAINER' -> false; undefined -> false */
export const isUncutLike = (type) => UNCUT_LIKE_TYPES.includes(type);

/* The first non-empty line of a text, trimmed. Examples: ('  Flood\nsecond') -> 'Flood'; ('') -> '' */
export const firstLine = (text) => String(text || '').split(/\r?\n/).map((l) => l.trim()).find((l) => l) || '';

/* The slug name of an Uncut or Vox Pop. It is never mandatory: the first line of the title is used; when there is no title the type name is used
   together with the event, location or person.
   Examples: ({type:'UNCUT', title:'Bridge collapse'}) -> 'Bridge collapse'
             ({type:'VOX POP', title:'', place:'Dhaka Press Club'}) -> 'Vox Pop - Dhaka Press Club'
             ({type:'UNCUT', person:'Mr Rahim'}) -> 'Uncut - Mr Rahim'
             ({type:'UNCUT'}) -> 'Uncut' */
export function defaultSlug({ type, title = '', place = '', person = '' } = {}) {
  const t = firstLine(title);
  if (t) return t.slice(0, SLUG_TEXT_MAX);
  const label = CLIP_LABEL[type] || 'Uncut';
  const who = firstLine(person) || firstLine(place);
  return (who ? `${label} - ${who}` : label).slice(0, SLUG_TEXT_MAX);
}

/* A new empty clip row of an entry form. Example: newClip('c1', 'VOX POP') -> { id:'c1', content_type:'VOX POP', title:'', person:'' } */
export const newClip = (id, type = 'UNCUT') => ({ id, content_type: isUncutLike(type) ? type : 'UNCUT', title: '', person: '' });

/* Why the entry cannot be saved, or ''. Only the place or event, the channel and at least one clip are needed.
   Examples: ({place:'', channel:'The Wave 24'}, [newClip('a')]) -> 'Write the place or event'
             ({place:'Rally', channel:''}, [newClip('a')]) -> 'Choose a channel'
             ({place:'Rally', channel:'The Wave 24'}, []) -> 'Add at least one clip'
             ({place:'Rally', channel:'The Wave 24'}, [newClip('a')]) -> '' */
export function entryError(entry, clips) {
  if (!firstLine(entry && entry.place)) return 'Write the place or event';
  if (!String((entry && entry.channel) || '').trim()) return 'Choose a channel';
  const list = Array.isArray(clips) ? clips : [];
  if (list.length < 1) return 'Add at least one clip';
  if (list.length > MAX_CLIPS) return `An entry can have up to ${MAX_CLIPS} clips`;
  return '';
}

/* The database row of the entry itself. Example: ({place:' Rally ', channel:'The Wave 24', multimedia_journalist:'Rafi', video_editor:'', note:''}, 'org1', 'Rafi', '2026-12-31')
   -> { organization_id:'org1', entry_date:'2026-12-31', place:'Rally', channel:'The Wave 24', multimedia_journalist:'Rafi', video_editor:null, note:null, created_by:'Rafi' } */
export function buildEntryRow(entry, orgId, actorName, entryDate) {
  const clean = (v) => String(v || '').trim() || null;
  return {
    organization_id: orgId,
    entry_date: entryDate,
    place: firstLine(entry.place),
    channel: String(entry.channel || '').trim(),
    multimedia_journalist: clean(entry.multimedia_journalist),
    video_editor: clean(entry.video_editor),
    note: clean(entry.note),
    created_by: clean(actorName),
  };
}

/* The content rows of an entry: one per clip. All share the entry's channel, place (as Location), journalist and default editor;
   the title and slug come from the clip (slug = defaultSlug). The publish time is left empty (set later, content by content).
   Example: entry {place:'Rally', channel:'The Wave 24', multimedia_journalist:'Rafi', video_editor:'Joy'}, clip {content_type:'VOX POP', title:'', person:'Mr Rahim'}
   -> { content_type:'VOX POP', channel:'The Wave 24', slug_name:'Vox Pop - Mr Rahim', title:'Vox Pop - Mr Rahim', shoot_location:'Rally', multimedia_journalist:'Rafi', video_editor:'Joy', field_entry_id:<id>, ... } */
export function buildClipRows(entry, clips, entryId, base = {}) {
  return (clips || []).map((c) => {
    const slug = defaultSlug({ type: c.content_type, title: c.title, place: entry.place, person: c.person });
    return {
      ...base,
      content_type: c.content_type,
      channel: String(entry.channel || '').trim(),
      slug_name: slug,
      title: firstLine(c.title) || slug,
      thumbnail_text: '',
      concept_creator: '',
      writer: '',
      presenter_name: '',
      script: '',
      shoot_location: firstLine(entry.place),
      multimedia_journalist: String(entry.multimedia_journalist || '').trim(),
      video_editor: String(entry.video_editor || '').trim() || null,
      field_entry_id: entryId,
    };
  });
}

/* Contents of an entry whose editor follows the entry's default editor when the entry editor changes: not yet in editing and
   with no editor or still the old default. Examples: (rows, 'Joy') ... a row {status:'Draft', video_editor:'Joy'} -> included;
   {status:'Draft', video_editor:'Mina'} -> not (changed by hand); {status:'Editing', video_editor:'Joy'} -> not (already editing) */
export function editorFollowers(contents, oldEditor) {
  const old = String(oldEditor || '').trim();
  return (contents || []).filter((r) => ['Draft', 'Assign Editor'].includes(r.status) && String(r.video_editor || '').trim() === old);
}

/* Who may add a field entry: Owner, Manager, Producer or Multimedia Journalist (the same people the database allows).
   Examples: ({active:true, role:'manager'}) -> true; ({active:true, role_multimedia_journalist:true}) -> true; ({active:true, role:'member'}) -> false; ({active:false, role:'owner'}) -> false */
export const canMakeFieldEntry = (m) =>
  !!m && m.active !== false && (m.role === 'owner' || m.role === 'manager' || m.role_producer === true || m.role_multimedia_journalist === true);
