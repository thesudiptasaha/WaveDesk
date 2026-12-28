import { supabase } from './supabase';

/* All database calls for the studio locations list (table studio_locations, sql/2026-12-28_studio_locations.sql).
   Everybody active in the station reads; only the Owner and Managers add and delete. Each returns { data, error }. */

export async function fetchLocations() {
  if (!supabase) return { data: [], error: null };
  const { data, error } = await supabase.from('studio_locations').select('id, name').order('name', { ascending: true });
  return { data: data || [], error };
}

export async function createLocation(name) {
  if (!supabase) return { data: null, error: new Error('Not connected to the database') };
  return supabase.from('studio_locations').insert({ name }).select('id, name').single();
}

export async function deleteLocation(id) {
  if (!supabase) return { error: new Error('Not connected to the database') };
  return supabase.from('studio_locations').delete().eq('id', id);
}
