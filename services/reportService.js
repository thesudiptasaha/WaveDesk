import { supabase } from './supabase';

/* Calls the database function work_report(p_from, p_to) (sql/2026-12-21_work_report.sql).
   Only a Manager or Owner is allowed by the database. Returns { data: rows, error }. */
export async function fetchWorkReport(fromIso, toIso) {
  if (!supabase) return { data: [], error: new Error('Not connected to the database') };
  const { data, error } = await supabase.rpc('work_report', { p_from: fromIso, p_to: toIso });
  return { data: data || [], error };
}

/* N205: the production and publishing work reports (sql/2026-12-26_work_report_v4.sql). Allowed for the Owner, Managers, Producers and Production Managers. */
export async function fetchWorkReportProduction(fromIso, toIso) {
  if (!supabase) return { data: [], error: new Error('Not connected to the database') };
  const { data, error } = await supabase.rpc('work_report_production', { p_from: fromIso, p_to: toIso });
  return { data: data || [], error };
}

export async function fetchWorkReportPublishing(fromIso, toIso) {
  if (!supabase) return { data: [], error: new Error('Not connected to the database') };
  const { data, error } = await supabase.rpc('work_report_publishing', { p_from: fromIso, p_to: toIso });
  return { data: data || [], error };
}

/* N221: the Daily Summary needs the shoots / recordings / lives that FINISHED in the range (sql/2026-12-28_daily_summary.sql). */
export async function fetchWorkReportDailyShots(fromIso, toIso) {
  if (!supabase) return { data: [], error: new Error('Not connected to the database') };
  const { data, error } = await supabase.rpc('work_report_daily_shots', { p_from: fromIso, p_to: toIso });
  return { data: data || [], error };
}
