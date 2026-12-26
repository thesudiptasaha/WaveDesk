import { supabase } from './supabase';

/* All database calls for shoot entries (table shoot_entries, sql/2026-12-26_shoot_entries.sql):
   shoots that have no content (audition, own video, test shoot). Each returns { data, error } like Supabase does. */

/* Entries that are still open (planned / shooting) plus the ones shot or cancelled from a day on (YYYY-MM-DD, Dhaka). */
export async function fetchShootEntries(orgId, fromYmd) {
  if (!supabase) return { data: [], error: null };
  if (!orgId) return { data: [], error: null };
  const from = new Date(`${fromYmd}T00:00:00+06:00`).toISOString();
  const { data, error } = await supabase
    .from('shoot_entries')
    .select('*')
    .eq('organization_id', orgId)
    .or(`status.in.(planned,shooting),started_at.gte.${from},planned_at.gte.${from}`)
    .order('planned_at', { ascending: true, nullsFirst: false });
  return { data: data || [], error };
}

export async function createShootEntry(orgId, fields) {
  if (!supabase) return { data: null, error: new Error('Not connected to the database') };
  return supabase.from('shoot_entries').insert({ ...fields, organization_id: orgId }).select().single();
}

export async function updateShootEntry(id, patch) {
  if (!supabase) return { data: null, error: new Error('Not connected to the database') };
  return supabase.from('shoot_entries').update(patch).eq('id', id).select().single();
}

export async function deleteShootEntry(id) {
  if (!supabase) return { error: new Error('Not connected to the database') };
  return supabase.from('shoot_entries').delete().eq('id', id);
}

/* "Make content" step 2: the content (a fresh Draft) takes the ID, shoot times, place and notes of the entry and goes to the right step
   (sql/2026-12-26_shoot_entry_id.sql). Returns { error }. */
export async function linkContentToShoot(entryId, contentId) {
  if (!supabase) return { error: new Error('Not connected to the database') };
  return supabase.rpc('link_content_to_shoot', { p_entry_id: entryId, p_content_id: contentId });
}
