import { supabase } from './supabase';
import { fetchAllPages } from '../utils/fetchAll';

/* All database calls for field entries (table field_entries, and contents.field_entry_id).
   Each returns { data, error } like Supabase does. */

export async function createFieldEntry(row) {
  if (!supabase) return { data: null, error: new Error('Not connected to the database') };
  return supabase.from('field_entries').insert(row).select().single();
}

/* Adds all clips of an entry as contents in one request. */
export async function createClipContents(rows) {
  if (!supabase) return { data: null, error: new Error('Not connected to the database') };
  return supabase.from('contents').insert(rows).select();
}

/* Deletes an entry that could not be filled (used only to undo a failed save). */
export async function deleteFieldEntry(id) {
  if (!supabase) return { data: null, error: new Error('Not connected to the database') };
  return supabase.from('field_entries').delete().eq('id', id);
}

/* The newest entries of the organization (up to 100). */
export async function fetchFieldEntries(orgId) {
  if (!supabase) return { data: [], error: null };
  const { data, error } = await supabase
    .from('field_entries')
    .select('*')
    .eq('organization_id', orgId)
    .order('entry_date', { ascending: false })
    .order('created_at', { ascending: false })
    .limit(100);
  return { data: data || [], error };
}

/* The clips of the given entries (a few columns only). */
export async function fetchEntryClips(entryIds) {
  if (!supabase || !entryIds || entryIds.length === 0) return { data: [], error: null };
  const res = await fetchAllPages(() =>
    supabase.from('contents').select('id, field_entry_id, status, video_editor, slug_name, content_type, shoot_location').in('field_entry_id', entryIds).order('id', { ascending: true })
  );
  return { data: res.data || [], error: res.error };
}

export async function updateFieldEntry(id, patch) {
  if (!supabase) return { data: null, error: new Error('Not connected to the database') };
  return supabase.from('field_entries').update(patch).eq('id', id).select().single();
}

/* Sets the video editor of the given contents. */
export async function setClipsEditor(ids, editor) {
  if (!supabase) return { data: null, error: new Error('Not connected to the database') };
  if (!ids || ids.length === 0) return { data: [], error: null };
  return supabase.from('contents').update({ video_editor: editor || null }).in('id', ids).select('id');
}

/* The clips of an entry that still show the old place as their Location get the new place. */
export async function renameClipsPlace(entryId, oldPlace, newPlace) {
  if (!supabase) return { data: null, error: new Error('Not connected to the database') };
  return supabase.from('contents').update({ shoot_location: newPlace }).eq('field_entry_id', entryId).eq('shoot_location', oldPlace).select('id');
}

/* A short description of one entry for the content drawer: the entry and how many clips it has. */
export async function fetchEntryBrief(id) {
  if (!supabase || !id) return { data: null, error: null };
  const [e, c] = await Promise.all([
    supabase.from('field_entries').select('id, place, entry_date, multimedia_journalist').eq('id', id).maybeSingle(),
    supabase.from('contents').select('id', { count: 'exact', head: true }).eq('field_entry_id', id),
  ]);
  if (e.error || !e.data) return { data: null, error: e.error };
  return { data: { ...e.data, total: c.count || 0 }, error: null };
}
