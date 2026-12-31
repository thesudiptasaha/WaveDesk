import { supabase } from './supabase';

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
