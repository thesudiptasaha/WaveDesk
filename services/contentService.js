import { supabase } from './supabase';

/**
 * Compare-and-set update to take over the Publisher role on a content item.
 * Updates publisher and audit_log only if the current publisher matches expectedPublisherName.
 */
export async function takeOverPublisher(contentId, expectedPublisherName, newName, auditLog) {
  if (!supabase) {
    return { data: null, changed: false, noRowChanged: false, demo: true, error: null };
  }
  const { data, error } = await supabase
    .from('contents')
    .update({
      publisher: newName,
      audit_log: auditLog,
    })
    .eq('id', contentId)
    .eq('publisher', expectedPublisherName)
    .select();

  if (error) {
    return { data: null, changed: false, noRowChanged: false, demo: false, error };
  }
  if (!Array.isArray(data) || data.length === 0) {
    return { data: null, changed: false, noRowChanged: true, demo: false, error: null };
  }
  return { data: data[0], changed: true, noRowChanged: false, demo: false, error: null };
}

/**
 * Fetch a single content row by id to refresh local state after a conflict.
 */
export async function fetchContentById(contentId) {
  if (!supabase) return { data: null, error: null };
  const { data, error } = await supabase
    .from('contents')
    .select('*')
    .eq('id', contentId)
    .maybeSingle();
  return { data, error };
}
