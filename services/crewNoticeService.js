import { supabase } from './supabase';

/* Database calls for podcast crew notices (table crew_notices). The automatic notices are written by a database
   trigger; here the app only reads them and lets a Manager/Producer record "told by phone". */

export async function fetchCrewNotices(contentIds) {
  const ids = (contentIds || []).map(String);
  if (!supabase || ids.length === 0) return { data: [], error: null };
  const { data, error } = await supabase.from('crew_notices').select('*').in('content_id', ids).order('created_at', { ascending: false });
  return { data: data || [], error };
}

export async function markTold({ orgId, contentId, roleKey, person, shootPlannedAt, late, by }) {
  if (!supabase) return { data: null, error: new Error('Not connected to the database') };
  return supabase
    .from('crew_notices')
    .insert({ organization_id: orgId, content_id: String(contentId), role_key: roleKey, person_name: person, shoot_planned_at: shootPlannedAt, late: !!late, source: 'manual', created_by: by || null })
    .select()
    .single();
}
