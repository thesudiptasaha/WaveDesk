import { supabase } from './supabase';

/* All database calls for the podcast series list (table podcasts, function podcast_next_number).
   Each returns { data, error } like Supabase does. */

export async function fetchPodcasts(orgId) {
  if (!supabase) return { data: [], error: null };
  const { data, error } = await supabase.from('podcasts').select('*').eq('organization_id', orgId).order('name', { ascending: true });
  return { data: data || [], error };
}

export async function createPodcast(orgId, { name, default_channel }) {
  if (!supabase) return { data: null, error: new Error('Not connected to the database') };
  return supabase.from('podcasts').insert({ organization_id: orgId, name, default_channel: default_channel || null }).select().single();
}

export async function updatePodcast(id, patch) {
  if (!supabase) return { data: null, error: new Error('Not connected to the database') };
  return supabase.from('podcasts').update(patch).eq('id', id).select().single();
}

/* The season and episode a new content of this podcast should start with: last one + 1 (1 and 1 for a new podcast). */
export async function fetchNextNumber(podcastId) {
  if (!supabase) return { data: { season: 1, episode: 1 }, error: null };
  const { data, error } = await supabase.rpc('podcast_next_number', { p_podcast_id: podcastId });
  const row = Array.isArray(data) ? data[0] : data;
  return { data: row ? { season: row.season, episode: row.episode } : { season: 1, episode: 1 }, error };
}
