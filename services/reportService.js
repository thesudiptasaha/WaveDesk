import { supabase } from './supabase';

/* Calls the database function work_report(p_from, p_to) (sql/2026-12-21_work_report.sql).
   Only a Manager or Owner is allowed by the database. Returns { data: rows, error }. */
export async function fetchWorkReport(fromIso, toIso) {
  if (!supabase) return { data: [], error: new Error('Not connected to the database') };
  const { data, error } = await supabase.rpc('work_report', { p_from: fromIso, p_to: toIso });
  return { data: data || [], error };
}

/* Calls the database function production_report(p_from, p_to) (sql/2026-12-22_production_report.sql).
   Only a Manager or Owner is allowed by the database. Returns { data: rows, error }. */
export async function fetchProductionReport(fromIso, toIso) {
  if (!supabase) return { data: [], error: new Error('Not connected to the database') };
  const { data, error } = await supabase.rpc('production_report', { p_from: fromIso, p_to: toIso });
  return { data: data || [], error };
}
