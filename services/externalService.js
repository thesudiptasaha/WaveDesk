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

/* N204: he changes only his own screen name, phone, whatsapp and photo (the database refuses anything else, and his full name never changes). */
export async function updateMyExternalProfile({ nickname, phone, whatsapp, avatarUrl, screenNameBn = null, screenNameEn = null }) {
  if (!supabase) return { data: null, error: null };
  const { data, error } = await supabase.rpc('update_my_external_profile', {
    p_nickname: nickname, p_phone: phone, p_whatsapp: whatsapp || null, p_avatar_url: avatarUrl || null,
    p_screen_name_bn: screenNameBn || null, p_screen_name_en: screenNameEn || null,
  });
  return { data, error };
}

/* His photo goes to avatars/<organization id>/<his member id>.jpg (the storage rule allows exactly this path). Returns { url, error }. */
export async function uploadMyExternalAvatar(orgId, memberId, blob) {
  if (!supabase) return { url: '', error: null };
  const path = `${orgId}/${memberId}.jpg`;
  const { error } = await supabase.storage.from('avatars').upload(path, blob, { upsert: true, contentType: 'image/jpeg', cacheControl: '3600' });
  if (error) return { url: '', error };
  const { data } = supabase.storage.from('avatars').getPublicUrl(path);
  return { url: `${data.publicUrl}?v=${Date.now()}`, error: null };
}

export async function markExternalUpdatesRead() {
  if (!supabase) return { error: null };
  const { error } = await supabase.rpc('external_mark_updates_read');
  return { error };
}
