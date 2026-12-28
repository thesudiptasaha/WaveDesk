import { supabase } from './supabase';

/* All database calls for the Digital Asset Directory (table digital_assets, sql/2026-12-28_digital_assets.sql).
   Everybody active in the station reads; only the Owner and Managers write. Each returns { data, error } like Supabase does. */

export async function fetchAssets() {
  if (!supabase) return { data: [], error: null };
  const { data, error } = await supabase.from('digital_assets').select('*').order('title', { ascending: true });
  return { data: data || [], error };
}

/* fields: { title, category, location, note }. organization_id and created_by are filled by the database. */
export async function createAsset(fields) {
  if (!supabase) return { data: null, error: new Error('Not connected to the database') };
  return supabase.from('digital_assets').insert(fields).select().single();
}

export async function updateAsset(id, fields) {
  if (!supabase) return { data: null, error: new Error('Not connected to the database') };
  return supabase.from('digital_assets').update(fields).eq('id', id).select().single();
}

export async function deleteAsset(id) {
  if (!supabase) return { error: new Error('Not connected to the database') };
  return supabase.from('digital_assets').delete().eq('id', id);
}
