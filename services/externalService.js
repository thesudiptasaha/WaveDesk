import { supabase } from './supabase';

/**
 * External home service (N202)
 * Calls for a signed-in EXTERNAL person (no staff row). The database matches him by the verified
 * email of his login and returns only what is credited to him. No direct table reads here.
 */

/* Returns { data: { state: 'ok'|'none'|'inactive', person, org_name, items }, error } */
export async function fetchExternalHome() {
  if (!supabase) return { data: { state: 'none' }, error: null };
  const { data, error } = await supabase.rpc('external_home');
  return { data: data || { state: 'none' }, error };
}

/* Script text, only for a presenter / voice-over credit (the database refuses everyone else). */
export async function fetchExternalScript(contentId) {
  if (!supabase) return { data: null, error: null };
  const { data, error } = await supabase.rpc('external_script', { p_content_id: contentId });
  return { data, error };
}

/* answer: 'confirmed' (can come) | 'declined' (cannot come) */
export async function answerMyBooking(bookingId, answer) {
  if (!supabase) return { data: null, error: null };
  const { data, error } = await supabase.rpc('answer_my_booking', { p_booking_id: bookingId, p_answer: answer });
  return { data, error };
}
