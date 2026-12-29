import { supabase } from './supabase';
import { fetchAllPages } from '../utils/fetchAll';
import { getProductionWindowBounds } from '../lib/production';
import {
  PRODUCTION_CONTENT_TYPES,
  PRODUCTION_WAITING_STATUSES,
  PRODUCTION_POST_SHOOT_STATUSES,
  PRODUCTION_LOOKBACK_DAYS,
  PUBLISH_STATUSES,
  POST_STATUSES,
  WRITER_OPEN_STATUSES,
  WRITER_APPROVED_STATUSES,
} from '../utils/constants';

const PRODUCTION_ROW_COLUMNS = [
  'podcast_id',
  'season',
  'episode',
  'id',
  'organization_id',
  'content_uid',
  'content_type',
  'status',
  'previous_status',
  'slug_name',
  'title',
  'channel',
  'scheduled_publish_time',
  'shoot_planned_at',
  'shoot_planned_end_at',
  'shoot_started_at',
  'shoot_finished_at',
  'live_started_at',
  'live_finished_at',
  'shoot_location',
  'speakers',
  'production_notes',
  'files_delivered_at',
  'files_delivered_by',
  'files_received_at',
  'files_received_by',
  'files_problem_at',
  'files_problem_by',
  'files_problem_note',
  'reshoot_reason',
  'published_at',
  'went_live_at',
  'is_script_locked',
  'production_manager',
  'producer',
  'writer',
  'presenter_name',
  'set_designer',
  'camera_operator',
  'teleprompter_operator',
  'light_designer',
  'sound_recordist',
  'data_wrangler',
  'makeup_artist',
  'voice_over_artist',
  'video_editor',
  'publisher',
  'multimedia_journalist',
  'audit_log',
  'revisions',
  'created_at',
  'updated_at',
].join(',');

/**
 * Fetch eligible video-shoot rows for the Production page (4 video shoot types, excluding Published/Dropped/On Hold).
 * Matches: (a) Ready for Shoot / Shooting / Re-Shoot; (b) shoot_started_at >= today start (Asia/Dhaka);
 * (c) post-shoot statuses with empty files_delivered_at within PRODUCTION_LOOKBACK_DAYS;
 * (d) open files_problem_at.
 */
export async function fetchProductionRows(orgId) {
  if (!supabase) {
    return { data: [], demo: true, error: null };
  }
  if (!orgId) {
    return { data: [], demo: false, error: null };
  }

  const { todayStartIso, lookbackStartIso } = getProductionWindowBounds(new Date(), PRODUCTION_LOOKBACK_DAYS);
  const baseQuery = () =>
    supabase
      .from('contents')
      .select(PRODUCTION_ROW_COLUMNS)
      .or(`organization_id.eq.${orgId},organization_id.is.null`)
      .in('content_type', PRODUCTION_CONTENT_TYPES)
      .not('status', 'in', '("Published","Dropped","On Hold")');

  const [waitingRes, shotTodayRes, pendingRes, problemRes] = await Promise.all([
    fetchAllPages(() =>
      baseQuery()
        .in('status', PRODUCTION_WAITING_STATUSES)
        .order('id', { ascending: true })
    ),
    fetchAllPages(() =>
      baseQuery()
        .gte('shoot_started_at', todayStartIso)
        .order('id', { ascending: true })
    ),
    fetchAllPages(() =>
      baseQuery()
        .in('status', PRODUCTION_POST_SHOOT_STATUSES)
        .is('files_delivered_at', null)
        .gte('shoot_started_at', lookbackStartIso)
        .order('id', { ascending: true })
    ),
    fetchAllPages(() =>
      baseQuery()
        .not('files_problem_at', 'is', null)
        .order('id', { ascending: true })
    ),
  ]);

  const firstError = waitingRes.error || shotTodayRes.error || pendingRes.error || problemRes.error;
  if (firstError) {
    return { data: [], demo: false, error: firstError };
  }

  const seen = new Set();
  const merged = [];
  for (const list of [waitingRes.data || [], shotTodayRes.data || [], pendingRes.data || [], problemRes.data || []]) {
    for (const r of list) {
      if (!seen.has(r.id)) {
        seen.add(r.id);
        merged.push(r);
      }
    }
  }

  return { data: merged, demo: false, error: null };
}

/** The script text of one content (the Production page rows do not carry it; needed for "Play script" in the table). Returns { data: string, error }. */
export async function fetchContentScript(contentId) {
  if (!supabase) return { data: '', error: null };
  const { data, error } = await supabase.from('contents').select('script').eq('id', contentId).maybeSingle();
  return { data: (data && data.script) || '', error };
}

/**
 * The shoots that were really shot in a day range (Production page, "Today's production" log, N203): contents whose shoot started
 * from the first day to the last day (both Dhaka days, YYYY-MM-DD, inclusive).
 * Dropped contents are left out; Published ones stay (the range may be in the past).
 */
export async function fetchProductionRange(orgId, startYmd, endYmd) {
  if (!supabase) return { data: [], demo: true, error: null };
  if (!orgId || !startYmd || !endYmd) return { data: [], demo: false, error: null };
  const start = new Date(`${startYmd}T00:00:00+06:00`);
  const last = new Date(`${endYmd}T00:00:00+06:00`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(last.getTime()) || last < start) return { data: [], demo: false, error: null };
  const s = start.toISOString();
  const e = new Date(last.getTime() + 24 * 60 * 60 * 1000).toISOString();
  const res = await fetchAllPages(() =>
    supabase
      .from('contents')
      .select(PRODUCTION_ROW_COLUMNS)
      .or(`organization_id.eq.${orgId},organization_id.is.null`)
      .in('content_type', [...PRODUCTION_CONTENT_TYPES, 'LIVE'])
      .neq('status', 'Dropped')
      /* shot in the range, or (Live) on air in the range */
      .or(`and(shoot_started_at.gte.${s},shoot_started_at.lt.${e}),and(live_started_at.gte.${s},live_started_at.lt.${e})`)
      .order('id', { ascending: true })
  );
  if (res.error) return { data: [], demo: false, error: res.error };
  return { data: res.data || [], demo: false, error: null };
}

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

/**
 * Fetch rows for the Post-Production page: every Assign Editor, Editing and Video Review row (any date, any type).
 */
export async function fetchPostRows(orgId) {
  if (!supabase) {
    return { data: [], demo: true, error: null };
  }
  if (!orgId) {
    return { data: [], demo: false, error: null };
  }
  const res = await fetchAllPages(() =>
    supabase
      .from('contents')
      .select('*')
      .or(`organization_id.eq.${orgId},organization_id.is.null`)
      .in('status', POST_STATUSES)
      .order('id', { ascending: true })
  );
  if (res.error) return { data: [], demo: false, error: res.error };
  return { data: res.data || [], demo: false, error: null };
}

/**
 * Fetch rows for the Writers page (N196): every Draft and Script Submitted row (any date),
 * plus rows whose script was approved and that changed in the last PRODUCTION_LOOKBACK_DAYS days.
 * Types without a script (UNCUT, PHOTO CARD) are left out by the page logic.
 */
export async function fetchWriterRows(orgId) {
  if (!supabase) {
    return { data: [], demo: true, error: null };
  }
  if (!orgId) {
    return { data: [], demo: false, error: null };
  }
  const sinceIso = new Date(Date.now() - PRODUCTION_LOOKBACK_DAYS * 24 * 3600 * 1000).toISOString();
  const baseQuery = () => supabase.from('contents').select('*').or(`organization_id.eq.${orgId},organization_id.is.null`);
  const [openRes, doneRes] = await Promise.all([
    fetchAllPages(() => baseQuery().in('status', WRITER_OPEN_STATUSES).order('id', { ascending: true })),
    fetchAllPages(() => baseQuery().in('status', WRITER_APPROVED_STATUSES).gte('updated_at', sinceIso).order('id', { ascending: true })),
  ]);
  const firstError = openRes.error || doneRes.error;
  if (firstError) return { data: [], demo: false, error: firstError };
  const seen = new Set();
  const merged = [];
  [...(openRes.data || []), ...(doneRes.data || [])].forEach((r) => {
    if (!seen.has(r.id)) {
      seen.add(r.id);
      merged.push(r);
    }
  });
  return { data: merged, demo: false, error: null };
}

/**
 * Fetch rows for the Publish page: every Ready to Publish and Scheduled row (any date, any type),
 * plus rows published today (Asia/Dhaka).
 */
export async function fetchPublishRows(orgId) {
  if (!supabase) {
    return { data: [], demo: true, error: null };
  }
  if (!orgId) {
    return { data: [], demo: false, error: null };
  }
  const { todayStartIso } = getProductionWindowBounds(new Date(), 0);
  const baseQuery = () => supabase.from('contents').select('*').or(`organization_id.eq.${orgId},organization_id.is.null`);
  const [openRes, doneRes] = await Promise.all([
    fetchAllPages(() => baseQuery().in('status', PUBLISH_STATUSES).order('id', { ascending: true })),
    fetchAllPages(() =>
      baseQuery()
        .eq('status', 'Published')
        .or(`went_live_at.gte.${todayStartIso},and(went_live_at.is.null,published_at.gte.${todayStartIso})`)
        .order('id', { ascending: true })
    ),
  ]);
  const firstError = openRes.error || doneRes.error;
  if (firstError) return { data: [], demo: false, error: firstError };
  const seen = new Set();
  const merged = [];
  [...(openRes.data || []), ...(doneRes.data || [])].forEach((r) => {
    if (!seen.has(r.id)) {
      seen.add(r.id);
      merged.push(r);
    }
  });
  return { data: merged, demo: false, error: null };
}
