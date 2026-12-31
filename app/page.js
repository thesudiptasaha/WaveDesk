'use client';
import { cleanScreenNames } from '../lib/screenName';
import { purgeOldDrafts } from '../utils/scriptDraft';
import { scriptToPlainText } from '../utils/scriptRich';
import { isFeatureEnabled } from '../utils/features';
import { Sidebar } from '../components/ui/Sidebar';
import { buildSidebarEntries, resolveSidebarMode, sidebarReservedWidth, SIDEBAR_STORAGE_KEY } from '../lib/sidebar';
import { playChime, unlockAudio, isSoundEnabled, setSoundEnabled, testChime } from '../utils/notifySound';
import { APP_NAME, APP_CREDIT, APP_COPYRIGHT, APP_CONTACT_EMAIL } from '../utils/constants';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Icon, LockIcon } from '../components/ui/Icons';
import { StatusBadge, TypeBadge, RoleBadge, DesignationPill, TypeBox, IdBox, AdBadge, OpenTag } from '../components/ui/Badges';
import { supabase } from '../services/supabase';
import { inputBase, inputLocked, btnPrimary, btnGhost, btnDanger, Avatar, PersonName, Field, SelectBox, BlurInput, ModalShell, ConfirmDialog, FullScreenCard, Toggle, ActionButtons, useNow } from '../components/ui/Shared';
import { fetchAllPages } from '../utils/fetchAll';
import { Drawer, DeleteModal } from '../components/ui/Drawer';
import { StaffCell } from '../components/ui/StaffAssignSelect';
import { NewContentModal, AddChannelModal, AddPlatformModal, ReasonModal, TeamModal, ProfileModal, BackupModal, PublishTimeModal, AdvertisersModal, PublishCheckModal, PhotoTemplatesModal } from '../components/ui/Modals';
import { NoticesPage } from '../components/ui/NoticesPage';
import { DirectoryPage } from '../components/ui/DirectoryPage';
import { PhotoCardDeskModal } from '../components/ui/PhotoCardDesk';
import { ProductionPage } from '../components/ui/ProductionPage';
import { PostProductionPage } from '../components/ui/PostProductionPage';
import { WritersPage } from '../components/ui/WritersPage';
import { PhoneCard, PhoneRow, ShortNote } from '../components/ui/RundownCards';
import TodayPanel from '../components/ui/TodayPanel';
import { fetchNotices, createNotice, deleteNotice } from '../services/noticeService';
import { fetchLocations, createLocation, deleteLocation } from '../services/locationService';
import { locationNames } from '../lib/locations';
import { fetchProductionRows, fetchPublishRows, fetchPostRows, fetchWriterRows, takeOverPublisher, fetchContentById } from '../services/contentService';

import {
  DEFAULT_CHANNELS, CONTENT_TYPES, CONTENT_TYPE_HINT, CONTENT_TYPE_COLORS, PLATFORMS, PERMISSIONS, ACCESS_LIST, ROLE_LIST, ROLE_LABEL,
  STATUS_META, ALL_STATUSES, isManager, isOwner, can, afterScript, afterShoot, getActions,
  startOfDay, addDays, sameDay, MONTHS, pad, formatRangeLabel, toLocalInput, fromLocalInput,
  formatTime, formatDay, formatStamp, SLUG_MAX, normalizeSlugInput, uid, generateUserUID,
  makeContentUid, asArray, shortsInRange, rowTimeIn, isParked, isComplete, isBin, isRemovedPublished, missingFields, normalizeRow, normalizeMember,
  FIELD_PERM, TRACKED_FIELDS, wentLiveDefault,
  canEditAds, isExternal, normalizePhone, memberOptionLabel,
  canRescheduleRow, publishCheckState, canAnswerPublishCheckNow,
  typeHasScript, typeIsCard, isUncutReporter, canManagePhotoTemplates,
  getPublishedLinks, canSeePhotoCardDesk, canSeeProductionPage, canSeePublishPage, canSeePostPage,
  isOpenCard, cardOpenDays, cardEffectiveTime, openCardInRange,
  rowBelongsInView, OPEN_CARD_STATUSES,
  canTakeOverPublisher, needsPublishOnBehalfConfirm, getPublishOnBehalfDialog,
  buildPublishAuditNote, appendAuditEntry, canAssignPublisher
} from '../lib/core';
import { isProductionRowIncluded, upsertProductionRow } from '../lib/production';
import { isPublishRowIncluded, upsertPublishRow } from '../lib/publish';
import { isPostRowIncluded, upsertPostRow } from '../lib/post';
import { RUNDOWN_TABS, normalizeTabKey, rundownHeadline, typeInTab, rowInTab, tabCounts } from '../lib/rundownTabs';
import { canSeeWritersPage, isWriterRowIncluded, upsertWriterRow } from '../lib/writers';
import { PublishPage } from '../components/ui/PublishPage';
import { SetupPage } from '../components/ui/SetupPage';
import { RundownClock } from '../components/ui/RundownClock';
import { setupTabsFor } from '../lib/setup';
import { ReportsPage } from '../components/ui/ReportsPage';
import { fetchPodcasts, createPodcast, updatePodcast } from '../services/podcastService';
import { ExternalHome } from '../components/ui/ExternalHome';
import { fetchExternalHome } from '../services/externalService';
import { canManagePodcasts } from '../lib/podcasts';
import { isUncutLike, canMakeFieldEntry, buildEntryRow, buildClipRows } from '../lib/fieldEntries';
import { createFieldEntry, createClipContents, deleteFieldEntry } from '../services/fieldEntryService';
import FieldEntryModal from '../components/ui/FieldEntryModal';

/* What the Setup page may show to this member (see lib/setup.js). */
function setupAccess(actor) {
  return {
    isAdmin: isManager(actor) || isOwner(actor),
    canPodcasts: canManagePodcasts(actor),
    canTemplates: canManagePhotoTemplates(actor),
    podcastsEnabled: isFeatureEnabled('podcast_series'),
  };
}

/* ------------------------------------------------------------------ */
/* Constants                                                           */
/* ------------------------------------------------------------------ */

/* ------------------------------------------------------------------ */
/* Demo data (used when Supabase env vars are missing)                 */
/* ------------------------------------------------------------------ */
function buildDemo() {
  const orgId = 'demo-org';
  const mk = (full_name, email, role, perms, gender = 'male') => {
    const nick = full_name.split(' ')[0];
    return normalizeMember({ id: uid(), user_id: uid(), custom_uid: generateUserUID(), organization_id: orgId, full_name, nickname: nick, gender, email, role, active: true, ...ROLE_LIST.reduce((acc, r) => ({ ...acc, [r.key]: true }), {}), ...perms });
  };
  const team = [
    mk('Rahim Uddin', 'owner@demo.com', 'owner', { designation: 'Editor-in-Chief' }),
    mk('Nusrat Jahan', 'nusrat@demo.com', 'manager', { designation: 'Head of Production' }, 'female'),
    mk('Tanvir Ahmed', 'tanvir@demo.com', 'general', { can_write_edit_scripts: true, can_edit_content_details: true, designation: 'Senior Writer' }),
    mk('Sadia Islam', 'sadia@demo.com', 'general', { designation: 'Presenter' }, 'female'),
    mk('Imran Hossain', 'imran@demo.com', 'general', { can_assign_video_editor: true, can_reschedule_content: true, can_assign_presenter: true, can_change_channel: true, designation: 'Video Editor' }),
  ];
  const today = startOfDay(new Date());
  const at = (h, m) => new Date(today.getFullYear(), today.getMonth(), today.getDate(), h, m).toISOString();
    let demoSeq = 0;
    let demoCardSeq = 0;
    const base = (o) => normalizeRow({ id: uid(), organization_id: orgId, content_uid: makeContentUid(undefined, typeIsCard(o.content_type) ? ++demoCardSeq : ++demoSeq, o.content_type), target_platforms: ['youtube', 'facebook'], ...o });
  const rows = [
    base({ content_type: 'EXPLAINER', channel: 'The Wave Money', slug_name: 'BUDGET BREAKDOWN FISCAL YEAR', title: 'Budget Breakdown: What Changes This Fiscal Year', thumbnail_text: 'WHAT CHANGES?', concept_creator: 'Rahim Uddin', writer: 'Tanvir Ahmed', producer: 'Nusrat Jahan', presenter_name: 'Nusrat Jahan', video_editor: 'Imran Hossain', scheduled_publish_time: at(10, 0), status: 'Script Submitted', script_saved_at: at(9, 30), script: 'Opening line.\n\nThis year’s budget reshapes how households plan spending.\n\nThree things matter: taxes, subsidies, and interest rates.' }),
    base({ content_type: 'PACKAGE', channel: 'The Wave 24', slug_name: 'CITY FLOOD RELIEF', title: 'City Flood Relief Operations', thumbnail_text: 'RELIEF ON THE GROUND', concept_creator: 'Tanvir Ahmed', writer: 'Tanvir Ahmed', presenter_name: 'Rahim Uddin', camera_operator: 'Karim', scheduled_publish_time: at(13, 30), status: 'Ready for Shoot', script_saved_at: at(11, 45), script: 'Relief teams are moving through the worst-hit districts.' }),
    base({ content_type: 'SOT', channel: 'The Wave Sports', slug_name: 'CAPTAIN POST MATCH', title: 'Captain’s Post-Match Reaction', thumbnail_text: 'HE SAID WHAT?', writer: 'Sadia Islam', presenter_name: 'Imran Hossain', scheduled_publish_time: at(16, 0), status: 'Shooting', shoot_started_at: at(15, 30), script: '' }),
    base({ content_type: 'PACKAGE', channel: 'The Wave Life', slug_name: 'STREET FOOD TOUR', title: 'Old Dhaka Street Food Tour', thumbnail_text: 'MUST TRY', concept_creator: 'Sadia Islam', writer: 'Sadia Islam', presenter_name: 'Sadia Islam', video_editor: 'Imran Hossain', publisher: 'Rahim Uddin', scheduled_publish_time: at(18, 0), status: 'Editing', script_saved_at: at(14, 20), script: 'Welcome to the lanes of Old Dhaka.', master_export_url: '' }),
    base({ content_type: 'LIVE', channel: 'The Wave Faith', slug_name: 'FRIDAY SERMON LIVE', title: 'Friday Sermon — Live', thumbnail_text: 'LIVE NOW', writer: 'Tanvir Ahmed', presenter_name: 'Rahim Uddin', live_video_switcher: 'Imran Hossain', scheduled_publish_time: at(12, 30), status: 'Published', published_at: at(12, 40), script: '' }),
  ];
  return { org: { id: orgId, name: 'Demo Newsroom', owner_id: team[0].user_id }, team, rows, channels: DEFAULT_CHANNELS };
}

/* ------------------------------------------------------------------ */
/* Style tokens                                                        */
/* ------------------------------------------------------------------ */

  'w-full rounded-xl border border-white/[0.08] bg-white/[0.04] px-3.5 py-2.5 text-[14px] text-zinc-100 placeholder:text-zinc-600 outline-none transition focus:border-sky-400/60 focus:bg-white/[0.06] focus:ring-4 focus:ring-sky-500/10';

  'w-full rounded-xl border border-white/[0.05] bg-white/[0.02] px-3.5 py-2.5 text-[14px] text-zinc-400 outline-none cursor-not-allowed select-text';







/* ------------------------------------------------------------------ */
/* Icons                                                               */
/* ------------------------------------------------------------------ */


/* ------------------------------------------------------------------ */
/* Small components                                                    */
/* ------------------------------------------------------------------ */

















/* Avatar + name + designation pill, looked up from the team by full name. */






























/* Label + optional lock icon wrapper */















/* Native select with the current value always available. */




























/* Text input that commits on blur / Enter so every keystroke is not a write. */































































/* ------------------------------------------------------------------ */
/* Date range picker                                                   */
/* ------------------------------------------------------------------ */
function DatePicker({ range, onChange }) {
  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState(() => new Date(range.start.getFullYear(), range.start.getMonth(), 1));
  const [anchor, setAnchor] = useState(null);
  const [hover, setHover] = useState(null);
  const wrapRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
        setAnchor(null);
      }
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [open]);

  const today = startOfDay(new Date());
  const presets = [
    { label: 'Today', r: { start: today, end: today } },
    { label: 'Yesterday', r: { start: addDays(today, -1), end: addDays(today, -1) } },
    { label: 'Tomorrow', r: { start: addDays(today, 1), end: addDays(today, 1) } },
    { label: 'This week', r: { start: addDays(today, -today.getDay()), end: addDays(today, 6 - today.getDay()) } },
    { label: 'Last 7 days', r: { start: addDays(today, -6), end: today } },
    { label: 'This month', r: { start: new Date(today.getFullYear(), today.getMonth(), 1), end: new Date(today.getFullYear(), today.getMonth() + 1, 0) } },
  ];

  const firstDow = month.getDay();
  const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const cells = [];
  for (let i = 0; i < firstDow; i += 1) cells.push(null);
  for (let d = 1; d <= daysInMonth; d += 1) cells.push(new Date(month.getFullYear(), month.getMonth(), d));

  const pick = (d) => {
    if (!anchor) {
      setAnchor(d);
      return;
    }
    const a = anchor < d ? anchor : d;
    const b = anchor < d ? d : anchor;
    onChange({ start: a, end: b });
    setAnchor(null);
    setHover(null);
    setOpen(false);
  };

  const lo = anchor ? (hover && hover < anchor ? hover : anchor) : range.start;
  const hi = anchor ? (hover && hover > anchor ? hover : anchor) : range.end;

  return (
    <div ref={wrapRef} className="relative">
      <button onClick={() => setOpen((o) => !o)} className={`${btnGhost} min-w-[150px] justify-between`}>
        <span className="flex items-center gap-2">
          <Icon name="calendar" />
          {formatRangeLabel(range)}
        </span>
        <Icon name="chevronDown" className="h-3.5 w-3.5 text-zinc-500" />
      </button>
      {open ? (
        <div className="absolute left-0 top-full z-50 mt-2 flex w-[min(92vw,520px)] overflow-hidden rounded-2xl border border-white/[0.1] bg-panel/95 shadow-2xl shadow-black/70 backdrop-blur-2xl">
          <div className="hidden w-36 shrink-0 flex-col gap-0.5 border-r border-white/[0.06] p-2 sm:flex">
            {presets.map((p) => (
              <button
                key={p.label}
                onClick={() => {
                  onChange(p.r);
                  setOpen(false);
                  setAnchor(null);
                  setMonth(new Date(p.r.start.getFullYear(), p.r.start.getMonth(), 1));
                }}
                className="rounded-lg px-3 py-2 text-left text-[13px] text-zinc-300 transition hover:bg-white/[0.07] hover:text-white"
              >
                {p.label}
              </button>
            ))}
          </div>
          <div className="flex-1 p-4">
            <div className="mb-3 flex items-center justify-between">
              <button onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))} className="rounded-full p-1.5 text-zinc-400 hover:bg-white/10 hover:text-white">
                <Icon name="chevronLeft" />
              </button>
              <div className="text-[14px] font-semibold text-white">
                {MONTHS[month.getMonth()]} {month.getFullYear()}
              </div>
              <button onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))} className="rounded-full p-1.5 text-zinc-400 hover:bg-white/10 hover:text-white">
                <Icon name="chevronRight" />
              </button>
            </div>
            <div className="mb-1 grid grid-cols-7 text-center text-[10px] font-medium uppercase tracking-wider text-zinc-600">
              {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
                <div key={i} className="py-1">
                  {d}
                </div>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-y-0.5" onMouseLeave={() => setHover(null)}>
              {cells.map((d, i) => {
                if (!d) return <div key={`e${i}`} />;
                const inRange = d >= lo && d <= hi;
                const edge = sameDay(d, lo) || sameDay(d, hi);
                return (
                  <button
                    key={i}
                    onClick={() => pick(d)}
                    onMouseEnter={() => anchor && setHover(d)}
                    className={`h-9 text-[13px] transition ${
                      edge ? 'rounded-full bg-sky-500 font-semibold text-white' : inRange ? 'bg-sky-500/15 text-sky-200' : sameDay(d, today) ? 'rounded-full text-sky-400 hover:bg-white/10' : 'rounded-full text-zinc-300 hover:bg-white/10'
                    }`}
                  >
                    {d.getDate()}
                  </button>
                );
              })}
            </div>
            <p className="mt-3 text-center text-[11px] text-zinc-600">{anchor ? 'Pick the end date' : 'Click one day, or two days for a range'}</p>
          </div>
        </div>
      ) : null}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* First-run setup                                                     */
/* ------------------------------------------------------------------ */
function SetupScreen({ onCreate, busy, error }) {
  const [orgName, setOrgName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [ownerEmail, setOwnerEmail] = useState('');
  const ok = orgName.trim() && ownerName.trim();
  return (
    <FullScreenCard title="Set up your newsroom">
      <p className="mb-5 text-[14px] leading-relaxed text-zinc-400">
        Create your organization. You become the <span className="text-amber-300">Owner</span> — the one and only Owner of this workspace. You can add Managers and team members afterwards.
      </p>
      <div className="space-y-4">
        <Field label="Organization name">
          <input className={inputBase} value={orgName} onChange={(e) => setOrgName(e.target.value)} placeholder="The Wave Media" />
        </Field>
        <Field label="Your full name">
          <input className={inputBase} value={ownerName} onChange={(e) => setOwnerName(e.target.value)} placeholder="Full name" />
        </Field>
        <Field label="Your email" hint="optional">
          <input className={inputBase} type="email" value={ownerEmail} onChange={(e) => setOwnerEmail(e.target.value)} placeholder="you@company.com" />
        </Field>
      </div>
      {error ? <p className="mt-4 rounded-xl border border-red-500/20 bg-red-500/10 px-3 py-2 text-[13px] text-red-300">{error}</p> : null}
      <button disabled={!ok || busy} onClick={() => onCreate({ orgName: orgName.trim(), ownerName: ownerName.trim(), ownerEmail: ownerEmail.trim() })} className={`${btnPrimary} mt-6 w-full py-3`}>
        {busy ? 'Creating…' : 'Create organization'}
      </button>
    </FullScreenCard>
  );
}

/* ------------------------------------------------------------------ */
/* + New Content                                                       */
/* ------------------------------------------------------------------ */


/* ------------------------------------------------------------------ */
/* Small modals                                                        */
/* ------------------------------------------------------------------ */




/* ------------------------------------------------------------------ */
/* Team & permissions                                                  */
/* ------------------------------------------------------------------ */


















/* ------------------------------------------------------------------ */
/* Workflow buttons                                                    */
/* ------------------------------------------------------------------ */





























/* ------------------------------------------------------------------ */
/* Drawer tabs                                                         */
/* ------------------------------------------------------------------ */


const clip = (v, n = 80) => {
  const t = String(v == null ? '' : v).replace(/\s+/g, ' ').trim();
  return t.length > n ? `${t.slice(0, n)}…` : t;
};

function describeValue(field, v) {
  if (field === 'scheduled_publish_time' || field === 'shoot_planned_at' || field === 'shoot_planned_end_at' || field === 'shoot_started_at' || field === 'shoot_finished_at' || field === 'live_started_at' || field === 'live_finished_at' || field === 'files_delivered_at') return v ? formatStamp(v) : '';
  if (field === 'is_script_locked') return v ? 'Locked' : 'Unlocked';
  if (field === 'target_platforms' || field === 'connected_uids') return asArray(v).join(', ');
  if (field === 'script') return v ? `${scriptToPlainText(v).split(/\s+/).filter(Boolean).length} words` : 'empty';
  return clip(v);
}

const errText = (e) => {
  const raw = e && e.message ? String(e.message) : '';
  if (!raw) return 'Something went wrong. Please try again.';
  const msg = raw.toLowerCase();
  const has = (...parts) => parts.some((p) => msg.includes(p));
  if (msg.includes('team_members_nickname_unique')) return 'This nickname is already taken';
  if (msg.includes('team_members_nickname_one_word')) return 'Nickname must be one English word (letters only, up to 20)';
  if (msg.includes('team_members_name_unique')) return 'Someone with this name already exists. Add a small difference to the name.';
  if (msg.includes('team_members_external_rules')) return 'External staff need a nickname and a valid phone number, and cannot have access permissions';
  if (msg.includes('podcasts_org_name_uq')) return 'A podcast with this name already exists';
  if (msg.includes('contents_podcast_episode_uq')) return 'This podcast already has this season and episode number. Change the number and try again';
  if (msg.includes('advertisers_org_name_uq')) return 'An advertiser with this name already exists';
  if (msg.includes('photo_card_templates_current_file_name_uq') || (msg.includes('photo_card_templates') && msg.includes('current_file_name'))) return 'This current file name is already used by another template';
  if (msg.includes('photo_card_templates_org_chan_num_uq') || msg.includes('photo_card_templates_organization_id_channel_number_key') || (msg.includes('photo_card_templates') && (msg.includes('unique') || msg.includes('duplicate')))) return 'A template with this number already exists in this channel';
  if (msg.includes('contents_template_id_fkey') || (msg.includes('photo_card_templates') && msg.includes('foreign key'))) return 'This template is used by Photo Cards. Deactivate it instead of deleting';
  if (raw === 'Not allowed') return 'You are not allowed to do this.';
  if (has('failed to fetch', 'networkerror', 'load failed', 'network request failed')) return 'No internet connection. Check your network and try again.';
  if (has('jwt expired', 'invalid jwt', 'invalid refresh token', 'refresh token not found')) return 'Your session has expired. Please sign in again.';
  if (has('invalid login credentials')) return 'Wrong email or password.';
  if (has('email not confirmed')) return 'Please confirm your email first, then sign in.';
  if (has('user already registered')) return 'This email already has an account. Try signing in.';
  if (has('password should be at least')) return 'The password is too short.';
  if (has('rate limit', 'too many requests')) return 'Too many attempts. Please wait a minute and try again.';
  if (has('row-level security', 'permission denied')) return 'You do not have permission to do this.';
  if (has('statement timeout', 'timed out')) return 'The server took too long. Please try again.';
  if (has('duplicate key')) return has('email') ? 'A member with this email already exists.' : 'This already exists. Use a different name.';
  if (has('foreign key')) return 'This item is linked to other data, so the change is not allowed.';
  if (has('null value in column', 'violates not-null')) return 'A required field is empty.';
  if (has('violates check constraint')) return 'One of the values is not allowed.';
  if (has('value too long')) return 'A text is too long. Please shorten it.';
  return raw;
};

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */
/* Header menu: theme, Directory, How it works, and (for Managers and the Owner) the Manage and Reports & data sections. */
function HeaderMenu({ theme, onToggleTheme, designStyle, onToggleStyle, onDirectory, sections }) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const run = (fn) => () => {
    setOpen(false);
    fn();
  };
  const itemCls = 'flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-[13px] text-zinc-200 transition hover:bg-white/[0.06]';

  return (
    <div className="relative" ref={wrapRef}>
      <button className={`${btnGhost} !px-2.5`} onClick={() => setOpen((v) => !v)} title="Menu" aria-label="Menu" aria-expanded={open}>
        <Icon name="menu" />
      </button>
      {open ? (
        <div className="absolute right-0 top-full z-50 mt-2 max-h-[75vh] w-64 overflow-y-auto rounded-2xl border border-white/[0.1] bg-panel/95 p-1.5 shadow-2xl shadow-black/70 backdrop-blur-2xl">
          <button className={itemCls} onClick={run(onToggleTheme)}>
            <Icon name={theme === 'light' ? 'moon' : 'sun'} /> {theme === 'light' ? 'Dark theme' : 'Light theme'}
          </button>
          <button className={itemCls} onClick={run(onToggleStyle)}>
            <Icon name="palette" /> {designStyle === '1' ? 'Design style 2 (new)' : 'Design style 1 (original)'}
          </button>
          <button className={itemCls} onClick={run(onDirectory)}>
            <Icon name="users" /> Directory
          </button>
          {sections && sections.length > 0
            ? sections.map((s) => (
                <div key={s.title} className="mt-1.5 border-t border-white/[0.06] pt-1.5">
                  <div className="px-3 pb-1 pt-1.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">{s.title}</div>
                  {s.items.map((it) => (
                    <button key={it.label} className={itemCls} onClick={run(it.onClick)}>
                      <Icon name={it.icon} /> {it.label}
                    </button>
                  ))}
                </div>
              ))
            : null}
        </div>
      ) : null}
    </div>
  );
}

/* Date picker + button in the parked table: puts a content back on the rundown. */
function ScheduleCell({ row, actor, onSchedule }) {
  const [when, setWhen] = useState('');
  const [busy, setBusy] = useState(false);
  const held = row.status === 'On Hold';
  const allowed = held ? isManager(actor) : can(actor, 'can_reschedule_content');
  return (
    <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
      <input
        type="datetime-local"
        value={when}
        disabled={!allowed || busy}
        onChange={(e) => setWhen(e.target.value)}
        title={allowed ? 'Pick a new publish date & time' : held ? 'Only Managers and the Owner can resume held content' : 'You need the “Reschedule” permission'}
        className={`${inputBase} !w-[205px] !py-1.5 !text-[12px] [color-scheme:dark]`}
      />
      <button
        className={`${btnPrimary} !px-3 !py-1.5 !text-[12px]`}
        disabled={!allowed || !when || busy}
        onClick={async () => {
          setBusy(true);
          await onSchedule(row, fromLocalInput(when));
          setBusy(false);
        }}
      >
        {held ? 'Resume' : 'Schedule'}
      </button>
    </div>
  );
}
function NewsroomApp({ authUser, onSignOut }) {
  const today = startOfDay(new Date());
  const [boot, setBoot] = useState({ phase: 'loading', message: '' });
  const [externalData, setExternalData] = useState(null);
  const [setupBusy, setSetupBusy] = useState(false);
  const [setupError, setSetupError] = useState('');
  const [org, setOrg] = useState(null);
  const [team, setTeam] = useState([]);
  const [channels, setChannels] = useState(DEFAULT_CHANNELS);
  const [platforms, setPlatforms] = useState(PLATFORMS);
  const [advertisers, setAdvertisers] = useState([]);
  const [contentAds, setContentAds] = useState([]);
  const [photoTemplates, setPhotoTemplates] = useState([]);
  const [podcasts, setPodcasts] = useState([]);
  const [studioLocations, setStudioLocations] = useState([]);
  const [rows, setRows] = useState([]);
  const [actorId, setActorId] = useState(null);
  const [range, setRange] = useState({ start: today, end: today });
  const [typeTab, setTypeTab] = useState('all');
  const [channelFilter, setChannelFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState(null);
  const [showNew, setShowNew] = useState(false);
  const [showFieldEntry, setShowFieldEntry] = useState(false);
    const [showBackup, setShowBackup] = useState(false);
  const [showCardDesk, setShowCardDesk] = useState(false);
  const [activePage, setActivePage] = useState('rundown');
  const [productionRows, setProductionRows] = useState([]);
  const [productionLoading, setProductionLoading] = useState(false);
  const [publishRows, setPublishRows] = useState([]);
  const [publishLoading, setPublishLoading] = useState(false);
  const [postRows, setPostRows] = useState([]);
  const [postLoading, setPostLoading] = useState(false);
  const [writerRows, setWriterRows] = useState([]);
  const [writerLoading, setWriterLoading] = useState(false);
  const [drawerExtraRow, setDrawerExtraRow] = useState(null);
  const activePageRef = useRef(activePage);
  activePageRef.current = activePage;
  const productionRowsRef = useRef(productionRows);
  productionRowsRef.current = productionRows;
  const publishRowsRef = useRef(publishRows);
  publishRowsRef.current = publishRows;
  const postRowsRef = useRef(postRows);
  postRowsRef.current = postRows;
  const writerRowsRef = useRef(writerRows);
  writerRowsRef.current = writerRows;
  /* Keeps the Writers page list in step with a changed row (only once the page has been opened). */
  const syncWriterRow = (row) => {
    if (!row || (activePageRef.current !== 'writers' && !(writerRowsRef.current && writerRowsRef.current.length > 0))) return;
    setWriterRows((rs) => {
      const next = upsertWriterRow(rs, row);
      writerRowsRef.current = next;
      return next;
    });
  };
  /* Keeps the Post-Production page list in step with a changed row (only once the page has been opened). */
  const syncPostRow = (row) => {
    if (!row || (activePageRef.current !== 'post' && !(postRowsRef.current && postRowsRef.current.length > 0))) return;
    setPostRows((rs) => {
      const next = upsertPostRow(rs, row);
      postRowsRef.current = next;
      return next;
    });
  };
  /* Keeps the Publish page list in step with a changed row (only once the page has been opened). */
  const syncPublishRow = (row) => {
    if (!row || (activePageRef.current !== 'publish' && !(publishRowsRef.current && publishRowsRef.current.length > 0))) return;
    setPublishRows((rs) => {
      const next = upsertPublishRow(rs, row);
      publishRowsRef.current = next;
      return next;
    });
  };
  const drawerExtraRowRef = useRef(drawerExtraRow);
  drawerExtraRowRef.current = drawerExtraRow;
  const findRowById = useCallback((id) => {
    if (id == null) return null;
    const inMain = (rowsRef.current || []).find((r) => r.id === id);
    if (inMain) return inMain;
    if (drawerExtraRowRef.current && drawerExtraRowRef.current.id === id) return drawerExtraRowRef.current;
    return (productionRowsRef.current || []).find((r) => r.id === id) || (publishRowsRef.current || []).find((r) => r.id === id) || (postRowsRef.current || []).find((r) => r.id === id) || (writerRowsRef.current || []).find((r) => r.id === id) || null;
  }, []);
  const [newContentType, setNewContentType] = useState('');
  /* Make content from a shoot entry on the Production page (N203): { prefill, extra, onDone } */
  const [newFrom, setNewFrom] = useState(null);
    const [theme, setTheme] = useState('dark');
  useEffect(() => {
    try {
      setTheme(window.localStorage.getItem('nw-theme') === 'light' ? 'light' : 'dark');
    } catch (e) {}
  }, []);
  const toggleTheme = () => {
    const next = theme === 'light' ? 'dark' : 'light';
    setTheme(next);
    document.documentElement.classList.toggle('light', next === 'light');
    try {
      window.localStorage.setItem('nw-theme', next);
    } catch (e) {}
  };
  const [sidebarMode, setSidebarMode] = useState('rail');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  useEffect(() => {
    try {
      setSidebarMode(resolveSidebarMode(window.localStorage.getItem(SIDEBAR_STORAGE_KEY), window.innerWidth));
    } catch (e) {}
  }, []);
  const toggleSidebarMode = () => {
    const next = sidebarMode === 'open' ? 'rail' : 'open';
    setSidebarMode(next);
    try {
      window.localStorage.setItem(SIDEBAR_STORAGE_KEY, next);
    } catch (e) {}
  };
  const [designStyle, setDesignStyle] = useState('2');
  useEffect(() => {
    try {
      setDesignStyle(window.localStorage.getItem('nw-style') === '1' ? '1' : '2');
    } catch (e) {}
  }, []);
  const toggleStyle = () => {
    const next = designStyle === '1' ? '2' : '1';
    setDesignStyle(next);
    document.documentElement.classList.toggle('s1', next === '1');
    try {
      window.localStorage.setItem('nw-style', next);
    } catch (e) {}
  };
  const [phoneView, setPhoneView] = useState('list');
  const [pcView, setPcView] = useState('list');
  const [expandedId, setExpandedId] = useState(null);
  const [collapsedChannels, setCollapsedChannels] = useState({});
  useEffect(() => {
    try {
      const v = window.localStorage.getItem('wd-phone-view');
      if (v === 'cards' || v === 'list') setPhoneView(v);
    } catch (e) {}
    try {
      const v = window.localStorage.getItem('wd-pc-view');
      if (v === 'cards' || v === 'list') setPcView(v);
    } catch (e) {}
  }, []);
  function changePhoneView(v) {
    setPhoneView(v);
    try {
      window.localStorage.setItem('wd-phone-view', v);
    } catch (e) {}
  }
  function changePcView(v) {
    setPcView(v);
    try {
      window.localStorage.setItem('wd-pc-view', v);
    } catch (e) {}
  }
  const [reportTab, setReportTab] = useState('work');
  const [setupTab, setSetupTab] = useState('channels');
  const [confirmReq, setConfirmReq] = useState(null);
  const [showAddPlatform, setShowAddPlatform] = useState(false);
  const [reasonFor, setReasonFor] = useState(null);
  const [publishFor, setPublishFor] = useState(null);
  const [publishCheckFor, setPublishCheckFor] = useState(null);
  const [deleteFor, setDeleteFor] = useState(null);
  const [toast, setToast] = useState(null);
  const [liveState, setLiveState] = useState('connecting');
  const [lastSyncAt, setLastSyncAt] = useState(null);
  const lastSyncRef = useRef(null);
  const channelRef = useRef(null);
  const pendingContentIdsRef = useRef(new Set());
  const flushBatchTimerRef = useRef(null);
  const backoffIndexRef = useRef(0);
  const reconnectTimerRef = useRef(null);
  const BACKOFF_DELAYS = [3000, 6000, 12000, 30000];
  const nowTick = useNow(30000);

  const rowsRef = useRef([]);
  const teamRef = useRef([]);
  const reqRef = useRef(0);
  const toastTimer = useRef(null);
  const actorIdRef = useRef(null);
  rowsRef.current = rows;
  teamRef.current = team;
  const selectedIdRef = useRef(selectedId);
  selectedIdRef.current = selectedId;
  const deleteForRef = useRef(deleteFor);
  deleteForRef.current = deleteFor;
  const reasonForRef = useRef(reasonFor);
  reasonForRef.current = reasonFor;
  const publishForRef = useRef(publishFor);
  publishForRef.current = publishFor;
  const publishCheckForRef = useRef(publishCheckFor);
  publishCheckForRef.current = publishCheckFor;
  const orgRef = useRef(org);
  orgRef.current = org;
  const rangeRef = useRef(range);
  rangeRef.current = range;

  const authId = authUser ? authUser.id : null;
  const authRef = useRef({ id: null, email: '' });
  authRef.current = { id: authId, email: authUser ? authUser.email || '' : '' };
  const [showProfile, setShowProfile] = useState(false);
    const [showBin, setShowBin] = useState(false);
    const [notices, setNotices] = useState([]);
    const [unreadNoticesCount, setUnreadNoticesCount] = useState(0);

  /* Signed-in person's own team record, and who the app treats as the actor. */
  const staffTeam = useMemo(() => team.filter((m) => !isExternal(m)), [team]);
  const me = useMemo(() => (authId ? staffTeam.find((m) => m.auth_user_id === authId) || null : null), [staffTeam, authId]);
  const switcherOn = !authId || isOwner(me);
  const actor = useMemo(() => (authId && !isOwner(me) ? me : staffTeam.find((m) => m.id === actorId) || null), [staffTeam, actorId, authId, me]);
  actorIdRef.current = actor?.id ?? null;
  useEffect(() => {
    if (!actor?.id) return;
    try {
      const stored = window.localStorage.getItem(`wavedesk.typeTab.${actor.id}`);
      if (stored) setTypeTab(normalizeTabKey(stored));
    } catch (e) {}
  }, [actor?.id]);
  const changeTypeTab = (nextTab) => {
    setTypeTab(nextTab);
    if (!actor?.id) return;
    try {
      window.localStorage.setItem(`wavedesk.typeTab.${actor.id}`, nextTab);
    } catch (e) {}
  };

  const notify = useCallback((msg, tone = 'info') => {
    setToast({ msg, tone });
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2800);
  }, []);
  useEffect(() => () => clearTimeout(toastTimer.current), []);

  const canSeeTodayPanel = !!actor && actor.active !== false && !isExternal(actor);
  const handleOpenContentUid = useCallback((cuid) => {
    if (!cuid) return;
    const r = rowsRef.current.find((x) => String(x.content_uid || '').trim().toLowerCase() === String(cuid).trim().toLowerCase());
    if (r) setSelectedId(r.id);
    else notify('Change the date range to find this item', 'info');
  }, [notify]);

  const [isWide, setIsWide] = useState(false);
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(min-width: 1536px)');
    setIsWide(mq.matches);
    const handler = (e) => setIsWide(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  /* ---------------- data loading ---------------- */
  const mergeChannels = (names) => {
    const seen = new Set();
    const out = [];
    [...DEFAULT_CHANNELS, ...names].forEach((n) => {
      const k = String(n).toLowerCase();
      if (n && !seen.has(k)) {
        seen.add(k);
        out.push(n);
      }
    });
    return out;
  };

  const mergePlatforms = (list) => {
    const seen = new Set();
    const out = [];
    (list || []).forEach((p) => {
      const code = String(p.code || p.id || p.name).toLowerCase().trim().replace(/[^a-z0-9_-]/g, '');
      if (code && !seen.has(code)) {
        seen.add(code);
        out.push({ id: code, label: p.label || p.name || code });
      }
    });
    PLATFORMS.forEach((p) => {
      if (!seen.has(p.id)) {
        seen.add(p.id);
        out.push(p);
      }
    });
    return out;
  };

  const loadWorkspace = useCallback(async () => {
    if (!supabase) {
      const d = buildDemo();
      setOrg(d.org);
      setTeam(d.team);
      setChannels(d.channels);
      setPlatforms(PLATFORMS);
      setAdvertisers([]);
      setContentAds([]);
      setPhotoTemplates([]);
      setPodcasts([]);
      setStudioLocations([]);
      setRows(d.rows);
      setActorId(d.team[0].id);
      setBoot({ phase: 'ready', message: '' });
      return;
    }
    const { data: orgs, error } = await supabase.from('organizations').select('*').order('created_at', { ascending: true }).limit(1);
    if (error) {
      setBoot({ phase: 'error', message: `${errText(error)} — did you run the SQL migration in Supabase?` });
      return;
    }
    if (!orgs || orgs.length === 0) {
    if (authRef.current && authRef.current.id) {
        /* N202: an external person (login email on his external record) sees only his own home page. */
        const ext = await fetchExternalHome();
        if (!ext.error && ext.data && ext.data.state === 'ok') {
          setExternalData(ext.data);
          setBoot({ phase: 'external', message: '' });
          return;
        }
        if (!ext.error && ext.data && ext.data.state === 'inactive') {
          setBoot({ phase: 'noaccess', message: 'Your access has been switched off. Please contact your Owner or a Manager.' });
          return;
        }
        setBoot({ phase: 'noaccess', message: `${authRef.current.email} is not on any team yet. Ask your Owner or a Manager to add this email in Team, then sign in again.` });
        return;
      }
      setBoot({ phase: 'setup', message: '' });
      return;
    }
    const o = orgs[0];
    const [t, c, p, adv, adsRes, ptRes, pcRes, locRes] = await Promise.all([
      supabase.from('team_members').select('*').eq('organization_id', o.id).order('created_at', { ascending: true }),
      supabase.from('channels').select('name').or(`organization_id.eq.${o.id},organization_id.is.null`),
      supabase.from('platforms').select('*').or(`organization_id.eq.${o.id},organization_id.is.null`),
      supabase.from('advertisers').select('*').eq('organization_id', o.id).order('name', { ascending: true }),
      fetchAllPages(() => supabase.from('content_ads').select('*').eq('organization_id', o.id).order('created_at', { ascending: true })),
      supabase.from('photo_card_templates').select('*').eq('organization_id', o.id).order('channel', { ascending: true }).order('number', { ascending: true }),
      isFeatureEnabled('podcast_series') ? fetchPodcasts(o.id) : Promise.resolve({ data: [], error: null }),
      fetchLocations(),
    ]);
    if (t.error) {
      setBoot({ phase: 'error', message: `${errText(t.error)} — did you run the SQL migration in Supabase?` });
      return;
    }
    const members = (t.data || []).map(normalizeMember);
    setOrg(o);
    setTeam(members);
    setChannels(mergeChannels(c.error ? [] : (c.data || []).map((x) => x.name)));
    setPlatforms(mergePlatforms(p?.error ? [] : p?.data));
    setAdvertisers(adv?.error ? [] : (adv?.data || []));
    setContentAds(adsRes?.error ? [] : (adsRes?.data || []));
    setPhotoTemplates(ptRes?.error ? [] : (ptRes?.data || []));
    setPodcasts(pcRes?.error ? [] : (pcRes?.data || []));
    setStudioLocations(locRes?.error ? [] : (locRes?.data || []));
        const owner = members.find((m) => m.role === 'owner') || members[0];
    const auth = authRef.current;
    if (auth.id) {
      const mail = String(auth.email || '').toLowerCase();
      let mine = members.find((m) => m.auth_user_id === auth.id) || null;
      if (!mine) {
        mine = members.find((m) => !m.auth_user_id && m.email && String(m.email).toLowerCase() === mail) || null;
        if (mine) {
          const link = await supabase.from('team_members').update({ auth_user_id: auth.id }).eq('id', mine.id);
          if (link.error) {
            setBoot({ phase: 'error', message: `${errText(link.error)} — did you run the login SQL in Supabase?` });
            return;
          }
          mine = { ...mine, auth_user_id: auth.id };
          setTeam(members.map((m) => (m.id === mine.id ? mine : m)));
        }
      }
      if (!mine) {
        setBoot({ phase: 'noaccess', message: `${auth.email} is not on the team yet. Ask your Owner or a Manager to add this email in Team, then sign in again.` });
        return;
      }
      if (mine.active === false) {
        setBoot({ phase: 'noaccess', message: 'Your access has been switched off. Please contact your Owner or a Manager.' });
        return;
      }
      setActorId(mine.id);
      setBoot({ phase: 'ready', message: '' });
      return;
    }
    setActorId((prev) => (prev && members.some((m) => m.id === prev) ? prev : owner ? owner.id : null));
    setBoot({ phase: 'ready', message: '' });
  }, []);

  useEffect(() => {
    loadWorkspace();
  }, [loadWorkspace]);

  const recordServerTime = useCallback((iso) => {
    if (!iso) return;
    const t = new Date(iso).getTime();
    if (isNaN(t)) return;
    if (!lastSyncRef.current || t > new Date(lastSyncRef.current).getTime()) {
      lastSyncRef.current = iso;
      setLastSyncAt(new Date(iso));
    }
  }, []);

  const fetchRows = useCallback(async () => {
    if (!supabase || !org) return;
    const req = ++reqRef.current;
    const from = range.start.toISOString();
    const to = addDays(range.end, 1).toISOString();
    const { data, error } = await fetchAllPages(() =>
      supabase
        .from('contents')
        .select('*')
        .or(`organization_id.eq.${org.id},organization_id.is.null`)
        .gte('scheduled_publish_time', from)
        .lt('scheduled_publish_time', to)
        .order('scheduled_publish_time', { ascending: true })
        .order('id', { ascending: true })
    );
    if (req !== reqRef.current) return;
    if (error) {
      notify(`Could not load rundown: ${errText(error)}`, 'error');
      return;
    }
        /* Also load contents whose SHORTS are due in this range (needs the short_days column). */
    const days = [];
    for (let d = new Date(range.start); d < addDays(range.end, 1) && days.length < 62; d = addDays(d, 1)) days.push(`${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`);
    const { data: extra } = await fetchAllPages(() =>
      supabase
        .from('contents')
        .select('*')
        .or(`organization_id.eq.${org.id},organization_id.is.null`)
        .overlaps('short_days', days)
        .order('id', { ascending: true })
    );
    if (req !== reqRef.current) return;
        /* Parked / Bin content (On Hold, no date, or missing channel/slug) is not tied to the date range, so load it separately. */
    const [heldRes, nodateRes, emptyMetaRes, openCardsRes, liveCardsRes, pubCardsRes] = await Promise.all([
      fetchAllPages(() => supabase.from('contents').select('*').eq('organization_id', org.id).eq('status', 'On Hold').order('id', { ascending: true })),
      fetchAllPages(() => supabase.from('contents').select('*').eq('organization_id', org.id).is('scheduled_publish_time', null).order('id', { ascending: true })),
      fetchAllPages(() => supabase.from('contents').select('*').eq('organization_id', org.id).or('channel.is.null,channel.eq.,slug_name.is.null,slug_name.eq.').order('id', { ascending: true })),
      fetchAllPages(() => supabase.from('contents').select('*').or(`organization_id.eq.${org.id},organization_id.is.null`).eq('content_type', 'PHOTO CARD').in('status', OPEN_CARD_STATUSES).order('id', { ascending: true })),
      fetchAllPages(() => supabase.from('contents').select('*').or(`organization_id.eq.${org.id},organization_id.is.null`).eq('content_type', 'PHOTO CARD').eq('status', 'Published').gte('went_live_at', from).lt('went_live_at', to).order('id', { ascending: true })),
      fetchAllPages(() => supabase.from('contents').select('*').or(`organization_id.eq.${org.id},organization_id.is.null`).eq('content_type', 'PHOTO CARD').eq('status', 'Published').is('went_live_at', null).gte('published_at', from).lt('published_at', to).order('id', { ascending: true })),
    ]);
    if (req !== reqRef.current) return;
    const seen = new Set();
    const merged = [];
    [data || [], extra || [], heldRes.data || [], nodateRes.data || [], emptyMetaRes.data || [], openCardsRes.data || [], liveCardsRes.data || [], pubCardsRes.data || []].forEach((list) =>
      list.forEach((r) => {
        if (!seen.has(r.id)) {
          seen.add(r.id);
          merged.push(r);
        }
      })
    );
    const normalized = merged.map(normalizeRow);
    setRows(normalized);
    let maxUpdated = null;
    let maxTime = 0;
    normalized.forEach((r) => {
      const stamp = r.updated_at || r.created_at;
      if (stamp) {
        const t = new Date(stamp).getTime();
        if (t > maxTime) {
          maxTime = t;
          maxUpdated = stamp;
        }
      }
    });
    if (maxUpdated) recordServerTime(maxUpdated);
  }, [org, range, notify, recordServerTime]);

  const reloadAds = useCallback(async () => {
    if (!supabase || !org) return;
    const { data, error } = await fetchAllPages(() =>
      supabase.from('content_ads').select('*').eq('organization_id', org.id).order('created_at', { ascending: true })
    );
    if (!error && data) setContentAds(data);
  }, [org]);

  const reloadTeam = useCallback(async () => {
    if (!supabase || !org) return;
    const { data, error } = await supabase.from('team_members').select('*').eq('organization_id', org.id).order('created_at', { ascending: true });
    if (!error && data) setTeam(data.map(normalizeMember));
  }, [org]);

  const loadNotices = useCallback(async () => {
    if (!supabase || !org?.id) return;
    const { data, error } = await fetchNotices(org.id);
    if (!error && data) {
      setNotices(data);
      try {
        const readAt = window.localStorage.getItem('wd-notices-read-at') || 0;
        const unread = data.filter((n) => new Date(n.created_at).getTime() > Number(readAt)).length;
        setUnreadNoticesCount(unread);
      } catch (e) {}
    }
  }, [org]);

  const fetchRowsRef = useRef(fetchRows);
  fetchRowsRef.current = fetchRows;
  const reloadTeamRef = useRef(reloadTeam);
  reloadTeamRef.current = reloadTeam;
  const reloadAdsRef = useRef(reloadAds);
  reloadAdsRef.current = reloadAds;
  const loadNoticesRef = useRef(loadNotices);
  loadNoticesRef.current = loadNotices;
  const notifyRef = useRef(notify);
  notifyRef.current = notify;
  const catchUpRef = useRef(null);

  const fetchScriptMeta = useCallback(async (id) => {
    if (!id || !supabase) return null;
    const { data, error } = await supabase
      .from('contents')
      .select('script, script_saved_at')
      .eq('id', id)
      .maybeSingle();
    if (error) {
      console.warn('[wavedesk-realtime] fetchScriptMeta error:', error);
      return null;
    }
    return data;
  }, [supabase]);

  const applyIncomingRows = useCallback((incomingRawRows) => {
    if (!incomingRawRows || !incomingRawRows.length) return;
    const rStart = rangeRef.current.start;
    const rEnd = addDays(rangeRef.current.end, 1);
    incomingRawRows.forEach((raw) => {
      if (raw.updated_at) recordServerTime(raw.updated_at);
    });

    setRows((prev) => {
      const map = new Map(prev.map((r) => [r.id, r]));
      let changed = false;

      incomingRawRows.forEach((raw) => {
        const incoming = normalizeRow(raw);
        const existing = map.get(incoming.id);

        if (existing && existing.updated_at && incoming.updated_at) {
          const existingTime = new Date(existing.updated_at).getTime();
          const incomingTime = new Date(incoming.updated_at).getTime();
          if (incomingTime < existingTime) return;
        }

        const belongs = rowBelongsInView(incoming, rStart, rEnd);
        if (belongs) {
          map.set(incoming.id, incoming);
          changed = true;
        } else if (existing) {
          map.delete(incoming.id);
          changed = true;
        }
      });

      if (!changed) return prev;
      const next = Array.from(map.values());
      rowsRef.current = next;
      return next;
    });

    if (activePageRef.current === 'production' || (productionRowsRef.current && productionRowsRef.current.length > 0)) {
      setProductionRows((prev) => {
        let next = prev;
        incomingRawRows.forEach((raw) => {
          next = upsertProductionRow(next, normalizeRow(raw));
        });
        productionRowsRef.current = next;
        return next;
      });
    }
    incomingRawRows.forEach((raw) => syncPublishRow(normalizeRow(raw)));
    incomingRawRows.forEach((raw) => { const nr = normalizeRow(raw); syncPostRow(nr); syncWriterRow(nr); });

    if (drawerExtraRowRef.current) {
      const matchRaw = incomingRawRows.find((raw) => raw.id === drawerExtraRowRef.current?.id);
      if (matchRaw) {
        const incoming = normalizeRow(matchRaw);
        setDrawerExtraRow((prev) => (prev && prev.id === incoming.id ? { ...prev, ...incoming } : prev));
      }
    }
  }, [recordServerTime]);

  const handleContentDelete = useCallback((deletedId) => {
    if (!deletedId) return;
    setRows((rs) => rs.filter((r) => r.id !== deletedId));
    setProductionRows((rs) => {
      const next = rs.filter((r) => r.id !== deletedId);
      productionRowsRef.current = next;
      return next;
    });
    setPublishRows((rs) => {
      const next = rs.filter((r) => r.id !== deletedId);
      publishRowsRef.current = next;
      return next;
    });
    setPostRows((rs) => {
      const next = rs.filter((r) => r.id !== deletedId);
      postRowsRef.current = next;
      return next;
    });
    setWriterRows((rs) => {
      const next = rs.filter((r) => r.id !== deletedId);
      writerRowsRef.current = next;
      return next;
    });
    if (drawerExtraRowRef.current?.id === deletedId) {
      setDrawerExtraRow(null);
    }
    let closedAny = false;
    if (selectedIdRef.current === deletedId) {
      setSelectedId(null);
      lastSelectedRowRef.current = null;
      closedAny = true;
    }
    if (deleteForRef.current === deletedId) {
      setDeleteFor(null);
      lastDeleteRowRef.current = null;
      closedAny = true;
    }
    if (reasonForRef.current?.rowId === deletedId) {
      setReasonFor(null);
      lastReasonRowRef.current = null;
      closedAny = true;
    }
    if (publishForRef.current?.rowId === deletedId) {
      setPublishFor(null);
      lastPublishRowRef.current = null;
      closedAny = true;
    }
    if (publishCheckForRef.current === deletedId) {
      setPublishCheckFor(null);
      lastPublishCheckRowRef.current = null;
      closedAny = true;
    }
    if (closedAny) {
      notifyRef.current?.('This item was deleted by another user', 'info');
    }
  }, []);

  const flushBatch = useCallback(async () => {
    if (flushBatchTimerRef.current) {
      clearTimeout(flushBatchTimerRef.current);
      flushBatchTimerRef.current = null;
    }
    const ids = Array.from(pendingContentIdsRef.current);
    pendingContentIdsRef.current.clear();
    if (!ids.length || !supabase || !orgRef.current) return;

    if (ids.length > 200) {
      fetchRowsRef.current?.();
      return;
    }

    try {
      const { data, error } = await supabase
        .from('contents')
        .select('*')
        .in('id', ids);
      if (!error && data) {
        applyIncomingRows(data);
      }
    } catch (err) {
      console.warn('[wavedesk-realtime] batch fetch error:', err);
    }
  }, [applyIncomingRows, supabase]);

  const queueContentId = useCallback((id) => {
    if (!id) return;
    pendingContentIdsRef.current.add(id);
    if (!flushBatchTimerRef.current) {
      flushBatchTimerRef.current = setTimeout(() => {
        flushBatch();
      }, 250);
    }
  }, [flushBatch]);

  const catchUp = useCallback(async () => {
    if (!supabase || !orgRef.current) return;
    if (!lastSyncRef.current) {
      fetchRowsRef.current?.();
      return;
    }
    try {
      const sinceIso = new Date(new Date(lastSyncRef.current).getTime() - 1000).toISOString();
      const { data: changedList, error } = await supabase
        .from('contents')
        .select('id, updated_at')
        .eq('organization_id', orgRef.current.id)
        .gte('updated_at', sinceIso);
      if (error) {
        console.warn('[wavedesk-realtime] catchUp list error:', error);
        return;
      }
      if (!changedList || !changedList.length) return;

      changedList.forEach((c) => {
        if (c.updated_at) recordServerTime(c.updated_at);
      });

      const localMap = new Map((rowsRef.current || []).map((r) => [r.id, r]));
      const diffIds = [];
      changedList.forEach((c) => {
        const local = localMap.get(c.id);
        if (!local) {
          diffIds.push(c.id);
        } else if (c.updated_at) {
          const sTime = new Date(c.updated_at).getTime();
          const lTime = local.updated_at ? new Date(local.updated_at).getTime() : 0;
          if (sTime > lTime) diffIds.push(c.id);
        }
      });

      if (!diffIds.length) return;

      if (diffIds.length > 200) {
        fetchRowsRef.current?.();
        return;
      }

      const { data: rowsData, error: rowsErr } = await supabase
        .from('contents')
        .select('*')
        .in('id', diffIds);
      if (!rowsErr && rowsData) {
        applyIncomingRows(rowsData);
      }
    } catch (err) {
      console.warn('[wavedesk-realtime] catchUp error:', err);
    }
  }, [applyIncomingRows, recordServerTime, supabase]);

  const handleContentChange = useCallback((payload) => {
    if (payload.eventType === 'DELETE') {
      handleContentDelete(payload.old?.id);
    } else if (payload.new?.id) {
      queueContentId(payload.new.id);
    }
  }, [handleContentDelete, queueContentId]);

  const handleNoticePayload = useCallback((pl) => {
    if (pl.eventType === 'INSERT' && isFeatureEnabled('notif_sound') && pl.new?.author_id !== actorIdRef.current) {
      if (typeof playChime === 'function') playChime();
      notifyRef.current?.(`New notice: ${pl.new?.title || ''}`, 'info');
    }
    loadNoticesRef.current?.();
  }, []);

  catchUpRef.current = catchUp;

  useEffect(() => {
    if (boot.phase === 'ready') {
      fetchRows();
      if (isFeatureEnabled('notices')) loadNotices();
    }
  }, [boot.phase, fetchRows, loadNotices]);

  useEffect(() => {
    if (!supabase || boot.phase !== 'ready' || !org?.id) return undefined;
    const orgId = org.id;
    let cancelled = false;

    const clearReconnectTimer = () => {
      if (reconnectTimerRef.current) {
        clearTimeout(reconnectTimerRef.current);
        reconnectTimerRef.current = null;
      }
    };

    const setupChannel = () => {
      if (cancelled) return;
      clearReconnectTimer();
      if (channelRef.current) {
        try { supabase.removeChannel(channelRef.current); } catch (e) {}
        channelRef.current = null;
      }

      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        setLiveState('offline');
        console.warn('[wavedesk-realtime] offline detected, waiting for network');
        return;
      }

      setLiveState((curr) => (curr === 'live' ? 'reconnecting' : curr));
      console.warn(`[wavedesk-realtime] subscribing to newsroom-${orgId}`);

      const newsroomChannel = supabase
        .channel(`newsroom-${orgId}`)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'contents' }, handleContentChange)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'team_members' }, () => reloadTeamRef.current?.())
        .on('postgres_changes', { event: '*', schema: 'public', table: 'content_ads' }, () => reloadAdsRef.current?.())
        .on('postgres_changes', { event: '*', schema: 'public', table: 'notices', filter: `organization_id=eq.${orgId}` }, handleNoticePayload);

      channelRef.current = newsroomChannel;

      newsroomChannel.subscribe((status, err) => {
        console.warn(`[wavedesk-realtime] newsroom-${orgId} status:`, status, err || '');
        if (cancelled || newsroomChannel !== channelRef.current) return;
        if (status === 'SUBSCRIBED') {
          backoffIndexRef.current = 0;
          setLiveState('live');
          catchUpRef.current?.();
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
          setLiveState(typeof navigator !== 'undefined' && !navigator.onLine ? 'offline' : 'reconnecting');
          clearReconnectTimer();
          if (channelRef.current) {
            try { supabase.removeChannel(channelRef.current); } catch (e) {}
            channelRef.current = null;
          }
          if (!cancelled && (typeof navigator === 'undefined' || navigator.onLine)) {
            const delay = BACKOFF_DELAYS[Math.min(backoffIndexRef.current, BACKOFF_DELAYS.length - 1)];
            backoffIndexRef.current += 1;
            console.warn(`[wavedesk-realtime] reconnecting in ${delay}ms (attempt ${backoffIndexRef.current})`);
            reconnectTimerRef.current = setTimeout(() => {
              if (!cancelled) setupChannel();
            }, delay);
          }
        }
      });
    };

    setupChannel();

    const handleOnline = () => {
      console.warn('[wavedesk-realtime] browser came online');
      clearReconnectTimer();
      setLiveState('connecting');
      backoffIndexRef.current = 0;
      setupChannel();
    };

    const handleOffline = () => {
      console.warn('[wavedesk-realtime] browser went offline');
      setLiveState('offline');
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        if (typeof navigator !== 'undefined' && !navigator.onLine) {
          setLiveState('offline');
          return;
        }
        if (!channelRef.current) {
          console.warn('[wavedesk-realtime] tab visible, reconnecting');
          setLiveState('connecting');
          backoffIndexRef.current = 0;
          setupChannel();
        } else {
          console.warn('[wavedesk-realtime] tab visible, running catchUp');
          clearReconnectTimer();
          catchUpRef.current?.();
        }
      }
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    const catchUpInterval = setInterval(() => {
      if (document.visibilityState === 'visible') catchUpRef.current?.();
    }, 30000);

    const backstopInterval = setInterval(() => {
      if (document.visibilityState === 'visible') {
        console.warn('[wavedesk-realtime] 10m backstop full fetchRows');
        fetchRowsRef.current?.();
      }
    }, 600000);

    return () => {
      cancelled = true;
      clearReconnectTimer();
      clearInterval(catchUpInterval);
      clearInterval(backstopInterval);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (channelRef.current) {
        try { supabase.removeChannel(channelRef.current); } catch (e) {}
        channelRef.current = null;
      }
    };
  }, [boot.phase, org?.id, supabase, queueContentId, handleContentDelete]);

  /* While the Notices page is open every notice counts as read (the number on the sidebar goes to zero). */
  useEffect(() => {
    if (activePage !== 'notices') return;
    try {
      window.localStorage.setItem('wd-notices-read-at', String(Date.now()));
    } catch (e) {}
    setUnreadNoticesCount(0);
  }, [activePage, notices]);

  const handlePostNotice = async ({ title, body, priority }) => {
    if (!org?.id || !actor) return false;
    const { data, error } = await createNotice({
      organizationId: org.id,
      title,
      body,
      authorId: actor.id,
      authorName: actor.full_name || 'Management',
      priority,
    });
    if (error) {
      notify('Could not post the notice: ' + errText(error), 'error');
      return false;
    }
    notify('The notice has been posted.', 'success');
    loadNotices();
    return true;
  };

  const handleDeleteNotice = async (noticeId) => {
    const { error } = await deleteNotice(noticeId);
    if (error) {
      notify('Could not delete the notice: ' + errText(error), 'error');
      return;
    }
    notify('The notice was deleted', 'info');
    loadNotices();
  };

  /* ---------------- setup ---------------- */
  const setupOrg = async ({ orgName, ownerName, ownerEmail }) => {
    setSetupBusy(true);
    setSetupError('');
    const orgId = uid();
    const ownerUserId = uid();
    const o = await supabase.from('organizations').insert({ id: orgId, name: orgName, owner_id: ownerUserId });
    if (o.error) {
      setSetupBusy(false);
      setSetupError(errText(o.error));
      return;
    }
    const perms = {};
    PERMISSIONS.forEach((p) => {
      perms[p.key] = true;
    });
        const m = await supabase.from('team_members').insert({ user_id: ownerUserId, organization_id: orgId, full_name: ownerName, email: authRef.current.email || ownerEmail || null, auth_user_id: authRef.current.id, role: 'owner', active: true, ...perms });
    if (m.error) {
      await supabase.from('organizations').delete().eq('id', orgId);
      setSetupBusy(false);
      setSetupError(errText(m.error));
      return;
    }
    await supabase.from('contents').update({ organization_id: orgId }).is('organization_id', null);
    await supabase.from('channels').update({ organization_id: orgId }).is('organization_id', null);
    setSetupBusy(false);
    setBoot({ phase: 'loading', message: '' });
    await loadWorkspace();
  };

  useEffect(() => {
    if (activePage === 'production' && actor && !canSeeProductionPage(actor)) {
      setActivePage('rundown');
    }
  }, [activePage, actor]);

  useEffect(() => {
    if (activePage === 'post' && actor && !canSeePostPage(actor)) {
      setActivePage('rundown');
    }
  }, [activePage, actor]);

  useEffect(() => {
    if (activePage === 'writers' && actor && !canSeeWritersPage(actor)) {
      setActivePage('rundown');
    }
  }, [activePage, actor]);

  useEffect(() => {
    if (activePage === 'publish' && actor && !canSeePublishPage(actor)) {
      setActivePage('rundown');
    }
  }, [activePage, actor]);

  useEffect(() => {
    if (activePage === 'setup' && actor && setupTabsFor(setupAccess(actor)).length === 0) {
      setActivePage('rundown');
    }
  }, [activePage, actor]);

  useEffect(() => {
    if (activePage === 'reports' && actor && !canAssignPublisher(actor)) {
      setActivePage('rundown');
    }
  }, [activePage, actor]);

  useEffect(() => {
    if (boot.phase !== 'ready' || activePage !== 'publish' || !org) return;
    let cancelled = false;
    setPublishLoading(true);
    (async () => {
      const res = await fetchPublishRows(org.id);
      if (cancelled) return;
      if (res.demo) {
        const demoPub = (rowsRef.current || []).filter((r) => isPublishRowIncluded(r));
        publishRowsRef.current = demoPub;
        setPublishRows(demoPub);
      } else if (res.error) {
        notify(`Could not load publish work: ${errText(res.error)}`, 'error');
      } else {
        const norm = (res.data || []).map(normalizeRow);
        publishRowsRef.current = norm;
        setPublishRows(norm);
      }
      setPublishLoading(false);
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [boot.phase, activePage, org]);

  useEffect(() => {
    if (boot.phase !== 'ready' || activePage !== 'post' || !org) return;
    let cancelled = false;
    setPostLoading(true);
    (async () => {
      const res = await fetchPostRows(org.id);
      if (cancelled) return;
      if (res.demo) {
        const demoPost = (rowsRef.current || []).filter((r) => isPostRowIncluded(r));
        postRowsRef.current = demoPost;
        setPostRows(demoPost);
      } else if (res.error) {
        notify(`Could not load post-production work: ${errText(res.error)}`, 'error');
      } else {
        const norm = (res.data || []).map(normalizeRow);
        postRowsRef.current = norm;
        setPostRows(norm);
      }
      setPostLoading(false);
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [boot.phase, activePage, org]);

  useEffect(() => {
    if (boot.phase !== 'ready' || activePage !== 'writers' || !org) return;
    let cancelled = false;
    setWriterLoading(true);
    (async () => {
      const res = await fetchWriterRows(org.id);
      if (cancelled) return;
      if (res.demo) {
        const demoWriters = (rowsRef.current || []).filter((r) => isWriterRowIncluded(r));
        writerRowsRef.current = demoWriters;
        setWriterRows(demoWriters);
      } else if (res.error) {
        notify(`Could not load scripts: ${errText(res.error)}`, 'error');
      } else {
        const norm = (res.data || []).map(normalizeRow);
        writerRowsRef.current = norm;
        setWriterRows(norm);
      }
      setWriterLoading(false);
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [boot.phase, activePage, org]);

  useEffect(() => {
    if (boot.phase !== 'ready' || activePage !== 'production' || !org) return;
    let cancelled = false;
    setProductionLoading(true);
    (async () => {
      const res = await fetchProductionRows(org.id);
      if (cancelled) return;
      if (res.demo) {
        const demoProd = (rowsRef.current || []).filter((r) => isProductionRowIncluded(r));
        productionRowsRef.current = demoProd;
        setProductionRows(demoProd);
      } else if (res.error) {
        notify(`Could not load production work: ${errText(res.error)}`, 'error');
      } else {
        const norm = (res.data || []).map(normalizeRow);
        productionRowsRef.current = norm;
        setProductionRows(norm);
      }
      setProductionLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [boot.phase, activePage, org, notify]);

  useEffect(() => {
    if (!selectedId) {
      setDrawerExtraRow(null);
      return;
    }
    if (rows.some((r) => r.id === selectedId)) {
      setDrawerExtraRow(null);
      return;
    }
    if (!supabase) return;
    let cancelled = false;
    (async () => {
      const { data, error } = await fetchContentById(selectedId);
      if (!cancelled && !error && data) {
        setDrawerExtraRow(normalizeRow(data));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [selectedId, rows]);

  /* ---------------- content writes ---------------- */
  const patchRow = useCallback(
    async (id, patch, internal = false, localPatch = null) => {
      const prev = findRowById(id);
      if (!prev) return false;
      if (!internal) {
        if (!actor || actor.active === false) {
          notify('Inactive members cannot make changes', 'error');
          return false;
        }
        const denied = Object.keys(patch).find((k) => {
          if (k === 'scheduled_publish_time' && canRescheduleRow(actor, prev)) return false;
          if (k === 'video_editor' && isUncutLike(prev.content_type) && isUncutReporter(actor, prev)) {
            if (patch.video_editor === actor.full_name || (prev.video_editor === actor.full_name && !patch.video_editor)) {
              return false;
            }
          }
          return FIELD_PERM[k] && !can(actor, FIELD_PERM[k]);
        });
        if (denied) {
          const p = PERMISSIONS.find((x) => x.key === FIELD_PERM[denied]);
          notify(`You need the “${p ? p.label : 'required'}” permission`, 'error');
          return false;
        }
        if ('is_script_locked' in patch && !isManager(actor)) {
          notify('Only Managers and the Owner can lock or unlock a script', 'error');
          return false;
        }
        if ('script' in patch && prev.is_script_locked && !isManager(actor)) {
          notify('This script is locked. Only Managers and the Owner can edit it', 'error');
          return false;
        }
        if (!('audit_log' in patch)) {
          const now = new Date().toISOString();
          const entries = Object.keys(patch)
            .filter((k) => TRACKED_FIELDS[k] && JSON.stringify(patch[k]) !== JSON.stringify(prev[k]))
            .map((k) => ({
              kind: 'change',
              field: TRACKED_FIELDS[k],
              from: describeValue(k, prev[k]),
              to: describeValue(k, patch[k]),
              actor: actor.full_name,
              role: actor.role,
              time: now,
              note: '',
            }));
          if (entries.length) patch = { ...patch, audit_log: [...prev.audit_log, ...entries] };
        }
      }
      const optimistic = localPatch ? { ...patch, ...localPatch } : patch;
      const mergedOptimistic = { ...prev, ...optimistic };
      setRows((rs) => rs.map((r) => (r.id === id ? { ...r, ...optimistic } : r)));
      if (drawerExtraRowRef.current?.id === id) {
        setDrawerExtraRow((cur) => (cur && cur.id === id ? { ...cur, ...optimistic } : cur));
      }
      if (activePageRef.current === 'production' || (productionRowsRef.current && productionRowsRef.current.length > 0)) {
        setProductionRows((rs) => {
          const next = upsertProductionRow(rs, mergedOptimistic);
          productionRowsRef.current = next;
          return next;
        });
      }
      syncPublishRow(mergedOptimistic);
      syncPostRow(mergedOptimistic);
      syncWriterRow(mergedOptimistic);
      if (!supabase) return true;
      const { data: updated, error } = await supabase
        .from('contents')
        .update(patch)
        .eq('id', id)
        .select()
        .single();
      if (error) {
        setRows((rs) => rs.map((r) => (r.id === id ? prev : r)));
        if (drawerExtraRowRef.current?.id === id) {
          setDrawerExtraRow((cur) => (cur && cur.id === id ? prev : cur));
        }
        if (activePageRef.current === 'production' || (productionRowsRef.current && productionRowsRef.current.length > 0)) {
          setProductionRows((rs) => {
            const next = upsertProductionRow(rs, prev);
            productionRowsRef.current = next;
            return next;
          });
        }
        syncPublishRow(prev);
        syncPostRow(prev);
        syncWriterRow(prev);
        notify(`Save failed: ${errText(error)}`, 'error');
        return false;
      }
      if (updated) {
        const norm = normalizeRow(updated);
        setRows((rs) => rs.map((r) => (r.id === id ? { ...r, ...norm } : r)));
        if (drawerExtraRowRef.current?.id === id) {
          setDrawerExtraRow((cur) => (cur && cur.id === id ? { ...cur, ...norm } : cur));
        }
        if (activePageRef.current === 'production' || (productionRowsRef.current && productionRowsRef.current.length > 0)) {
          setProductionRows((rs) => {
            const next = upsertProductionRow(rs, norm);
            productionRowsRef.current = next;
            return next;
          });
        }
        syncPublishRow(norm);
        syncPostRow(norm);
        syncWriterRow(norm);
      }
      return true;
    },
    [actor, notify, findRowById]
  );

  const transition = useCallback(
    async (row, action, reason = '', extra = null) => {
      const fresh = findRowById(row.id) || row;
      const current = getActions(fresh, actor, { photoTemplates }).find((a) => a.id === action.id);
      if (!current || !current.allowed || current.blocked) {
        notify(current && current.blocked ? current.blocked : 'You cannot perform this action', 'error');
        return false;
      }
      const now = new Date().toISOString();
      const baseNote = extra && extra.wentLiveAt ? `Went live at ${formatStamp(extra.wentLiveAt)}` : reason;
      const auditNote = buildPublishAuditNote(actor, fresh, current.id, baseNote);
      const patch = {
        status: current.to,
        audit_log: appendAuditEntry(fresh.audit_log, { kind: 'status', actor: actor.full_name, role: actor.role, from: fresh.status, to: current.to, time: now, note: auditNote }),
      };
      if (current.id === 'correct_card') {
        patch.correction_note = reason;
      }
      if (current.id === 'start_shoot') {
        patch.shoot_started_at = now;
        patch.shoot_finished_at = null;
        if (actor.role_camera_operator === true && fresh.camera_operator !== actor.full_name) {
          patch.camera_operator = actor.full_name;
        }
      }
      if (current.id === 'finish_shoot') {
        patch.shoot_finished_at = now;
      }
      if (current.id === 'start_live') {
        patch.live_started_at = now;
        patch.live_finished_at = null;
      }
      if (current.id === 'undo_live') {
        patch.live_started_at = null;
      }
      if (current.id === 'finish_live') {
        patch.live_finished_at = now;
      }
      if (current.id === 'hold') {
        patch.previous_status = fresh.status;
        patch.hold_reason = reason;
      }
      if (current.id === 'resume') patch.hold_reason = null;
      if (current.id === 'drop') patch.drop_reason = reason;
      if (current.id === 'restore') patch.drop_reason = null;
      if (current.id === 'reshoot') patch.reshoot_reason = reason;
      if (current.id === 'revise') patch.revisions = [...fresh.revisions, { note: reason, actor: actor.full_name, role: actor.role, time: now }];
      if (current.to === 'Published') {
        if (!fresh.published_at) patch.published_at = now;
        if (current.id !== 'restore') {
          patch.published_by = actor.full_name;
        } else if (!fresh.published_by) {
          patch.published_by = actor.full_name;
        }
        if (!fresh.went_live_at) patch.went_live_at = (extra && extra.wentLiveAt) || (current.id === 'finish_live' && fresh.live_started_at) || now;
      }
      let localPatch = null;
      if ((current.to === 'Scheduled' || current.to === 'Published') && current.id !== 'restore' && !String(fresh.publisher || '').trim() && actor.role_publisher === true) {
        localPatch = { publisher: actor.full_name };
      }
      if (typeIsCard(fresh.content_type) && extra && extra.publishedLinks && Object.keys(extra.publishedLinks).length > 0) {
        const existing = getPublishedLinks(fresh);
        const updated = { ...existing, ...extra.publishedLinks };
        Object.keys(updated).forEach((k) => {
          if (!updated[k] || !String(updated[k]).trim()) delete updated[k];
        });
        const hasKeys = Object.keys(updated).length > 0;
        patch.live_video_url = hasKeys ? JSON.stringify(updated) : '';
        if ('published_links' in fresh) {
          patch.published_links = updated;
        }
      }
      const ok = await patchRow(fresh.id, patch, true, localPatch);
      if (ok) notify(`${fresh.slug_name || fresh.title || 'Content'} → ${current.to}`, 'success');
      return ok;
    },
    [actor, patchRow, notify, photoTemplates, findRowById]
  );

  const executeAction = (row, action) => {
    if (action.id === 'copy_script') { navigator.clipboard.writeText(scriptToPlainText(row.script) || 'No script'); notify('Script copied', 'success'); return true; }
    if (action.id === 'publish') { setPublishFor({ rowId: row.id, action }); return true; }
    if (action.needsReason) { setReasonFor({ rowId: row.id, action }); return true; }
    return transition(row, action);
  };

  const runAction = (row, action) => {
    if (!row || !action) return false;
    const fresh = findRowById(row.id) || row;
    if (needsPublishOnBehalfConfirm(actor, fresh, action.id)) {
      const current = getActions(fresh, actor, { photoTemplates }).find((a) => a.id === action.id);
      if (!current || !current.allowed || current.blocked) {
        notify(current && current.blocked ? current.blocked : 'You cannot perform this action', 'error');
        return false;
      }
      const dlg = getPublishOnBehalfDialog(fresh.publisher, action.id);
      setConfirmReq({
        title: dlg.title,
        message: dlg.message,
        confirmLabel: dlg.confirmLabel,
        danger: false,
        onConfirm: () => executeAction(fresh, current),
      });
      return true;
    }
    return executeAction(fresh, action);
  };

  const handleTakeOverPublisher = useCallback(
    (row) => {
      const fresh = findRowById(row.id) || row;
      if (!canTakeOverPublisher(actor, fresh)) return;
      const expectedPublisher = String(fresh.publisher || '').trim();
      setConfirmReq({
        title: 'Take over as Publisher?',
        message: `${expectedPublisher} is the assigned Publisher. You will replace them, and they will be notified.`,
        confirmLabel: 'Take over',
        danger: false,
        onConfirm: async () => {
          const latest = findRowById(fresh.id) || fresh;
          const refreshConflictRow = async () => {
            notify('Already changed by someone else. Reloading.', 'info');
            const refreshed = await fetchContentById(latest.id);
            if (refreshed.data) {
              applyIncomingRows([refreshed.data]);
            } else if (!refreshed.error && supabase) {
              handleContentDelete(latest.id);
            }
          };
          if (String(latest.publisher || '').trim() !== expectedPublisher || !canTakeOverPublisher(actor, latest)) {
            await refreshConflictRow();
            return;
          }
          const now = new Date().toISOString();
          const nextAudit = appendAuditEntry(latest.audit_log, {
            kind: 'change',
            field: 'Publisher',
            from: describeValue('publisher', expectedPublisher),
            to: describeValue('publisher', actor.full_name),
            actor: actor.full_name,
            role: actor.role,
            time: now,
            note: 'Took over',
          });
          const res = await takeOverPublisher(latest.id, expectedPublisher, actor.full_name, nextAudit);
          if (res.error) {
            notify(`Could not take over: ${errText(res.error)}`, 'error');
            return;
          }
          if (res.noRowChanged) {
            await refreshConflictRow();
            return;
          }
          if (res.demo) {
            const demoUpdated = { ...latest, publisher: actor.full_name, audit_log: nextAudit };
            setRows((rs) =>
              rs.map((r) => (r.id === latest.id ? { ...r, publisher: actor.full_name, audit_log: nextAudit } : r))
            );
            if (drawerExtraRowRef.current?.id === latest.id) {
              setDrawerExtraRow((cur) => (cur && cur.id === latest.id ? { ...cur, publisher: actor.full_name, audit_log: nextAudit } : cur));
            }
            if (activePageRef.current === 'production' || (productionRowsRef.current && productionRowsRef.current.length > 0)) {
              setProductionRows((rs) => {
                const next = upsertProductionRow(rs, demoUpdated);
                productionRowsRef.current = next;
                return next;
              });
            }
            syncPublishRow(demoUpdated);
            syncPostRow(demoUpdated);
            syncWriterRow(demoUpdated);
            notify(`Took over as Publisher from ${expectedPublisher}`, 'success');
            return;
          }
          if (res.data) {
            const norm = normalizeRow(res.data);
            setRows((rs) => rs.map((r) => (r.id === latest.id ? { ...r, ...norm } : r)));
            if (drawerExtraRowRef.current?.id === latest.id) {
              setDrawerExtraRow((cur) => (cur && cur.id === latest.id ? { ...cur, ...norm } : cur));
            }
            if (activePageRef.current === 'production' || (productionRowsRef.current && productionRowsRef.current.length > 0)) {
              setProductionRows((rs) => {
                const next = upsertProductionRow(rs, norm);
                productionRowsRef.current = next;
                return next;
              });
            }
            syncPublishRow(norm);
            syncPostRow(norm);
            syncWriterRow(norm);
          }
          notify(`Took over as Publisher from ${expectedPublisher}`, 'success');
        },
      });
    },
    [actor, notify, applyIncomingRows, handleContentDelete, findRowById]
  );
  /* Give a parked content (On Hold / incomplete) a new publish time. */
  const scheduleParked = async (row, iso) => {
    if (!iso) return;
    let ok = false;
    if (row.status === 'On Hold') {
      if (!isManager(actor)) {
        notify('Only Managers and the Owner can resume held content', 'error');
        return;
      }
      const now = new Date().toISOString();
      const to = row.previous_status || 'Draft';
      ok = await patchRow(
        row.id,
        {
          status: to,
          hold_reason: null,
          scheduled_publish_time: iso,
          audit_log: [
            ...row.audit_log,
            { kind: 'status', actor: actor.full_name, role: actor.role, from: 'On Hold', to, time: now, note: 'Resumed with a new publish time' },
            { kind: 'change', field: 'Scheduled time', from: describeValue('scheduled_publish_time', row.scheduled_publish_time), to: describeValue('scheduled_publish_time', iso), actor: actor.full_name, role: actor.role, time: now, note: '' },
          ],
        },
        true
      );
    } else {
      ok = await patchRow(row.id, { scheduled_publish_time: iso });
    }
    if (!ok) return;
    const when = new Date(iso);
    if (!(when >= range.start && when < addDays(range.end, 1))) setRange({ start: startOfDay(when), end: startOfDay(when) });
    const stillMissing = missingFields({ ...row, scheduled_publish_time: iso });
    if (stillMissing.length) {
      notify(`Time saved, but still missing: ${stillMissing.join(', ')} - it stays in the Parking Zone`);
    } else {
      notify(`${row.slug_name || row.title || 'Content'} is on the rundown for ${formatStamp(iso)}`, 'success');
    }
  };
  const createContent = async (data) => {
    if (!actor || actor.active === false) {
      notify('Inactive members cannot create content', 'error');
      return false;
    }
    const now = new Date().toISOString();
    const isUncut = isUncutLike(data.content_type);
    const isCard = typeIsCard(data.content_type);
    const hasScript = typeHasScript(data.content_type);
    const sanitized = {
      ...data,
      multimedia_journalist: isUncut ? (data.multimedia_journalist || '') : '',
      ...(hasScript ? {} : { concept_creator: '', writer: '', presenter_name: '', script: '' }),
      ...(isCard ? {
        concept_creator: '',
        writer: '',
        presenter_name: '',
        script: '',
        multimedia_journalist: '',
        target_platforms: data.target_platforms || ['facebook'],
      } : {}),
    };
    const payload = {
      organization_id: org ? org.id : null,
      status: 'Draft',
      target_platforms: isCard ? ['facebook'] : ['youtube', 'facebook'],
      shorts: [],
      revisions: [],
      audit_log: [{ kind: 'status', actor: actor.full_name, role: actor.role, from: '', to: 'Draft', time: now, note: 'Created' }],
      ...sanitized,
    };
    let saved;
    if (supabase) {
      /* No id is sent: Supabase generates the primary key and returns the saved row. */
      const { data: inserted, error } = await supabase.from('contents').insert(payload).select().single();
      if (error) {
        notify(`Could not create: ${errText(error)}`, 'error');
        return false;
      }
      saved = normalizeRow(inserted);
    } else {
      const isCard = typeIsCard(payload.content_type);
      const n = isCard ? rowsRef.current.filter((r) => typeIsCard(r.content_type)).length + 1 : rowsRef.current.length + 1;
      saved = normalizeRow({ id: uid(), content_uid: makeContentUid(payload.scheduled_publish_time, n, payload.content_type), ...payload });
    }
    const when = saved.scheduled_publish_time ? new Date(saved.scheduled_publish_time) : null;
    const inRange = !when || (when >= range.start && when < addDays(range.end, 1));
    if (!inRange) setRange({ start: startOfDay(when), end: startOfDay(when) });
    rowsRef.current = [...rowsRef.current.filter((r) => r.id !== saved.id), saved];
    setRows((rs) => [...rs.filter((r) => r.id !== saved.id), saved]);
    notify('Content created', 'success');
    return saved;
  };
  /* N228: a field entry = one place or event with many Uncut / Vox Pop clips. The entry and all its contents are saved together;
     when "Footage is shot" is ticked every clip is sent to editing (Footage Ready) one after the other. */
  /* Shows a change made in the database (for example a new editor of a whole entry) on the rows already loaded. */
  const patchRowsLocal = (ids, patch) => {
    if (!ids || ids.length === 0) return;
    const has = new Set(ids);
    rowsRef.current = rowsRef.current.map((r) => (has.has(r.id) ? { ...r, ...patch } : r));
    setRows((rs) => rs.map((r) => (has.has(r.id) ? { ...r, ...patch } : r)));
  };
  const saveFieldEntry = async (entry, clips) => {
    if (!actor || actor.active === false) {
      notify('Inactive members cannot create content', 'error');
      return false;
    }
    if (!supabase) {
      notify('Not connected to the database', 'error');
      return false;
    }
    const now = new Date().toISOString();
    const entryRes = await createFieldEntry(buildEntryRow(entry, org ? org.id : null, actor.full_name, toLocalInput(now).slice(0, 10)));
    if (entryRes.error) {
      notify(`Could not save the entry: ${errText(entryRes.error)}`, 'error');
      return false;
    }
    const base = {
      organization_id: org ? org.id : null,
      status: 'Draft',
      target_platforms: ['youtube', 'facebook'],
      shorts: [],
      revisions: [],
      audit_log: [{ kind: 'status', actor: actor.full_name, role: actor.role, from: '', to: 'Draft', time: now, note: 'Created (field entry)' }],
    };
    const res = await createClipContents(buildClipRows(entry, clips, entryRes.data.id, base));
    if (res.error) {
      await deleteFieldEntry(entryRes.data.id);
      notify(`Could not save the clips: ${errText(res.error)}`, 'error');
      return false;
    }
    const saved = (res.data || []).map(normalizeRow);
    rowsRef.current = [...rowsRef.current.filter((r) => !saved.some((x) => x.id === r.id)), ...saved];
    setRows((rs) => [...rs.filter((r) => !saved.some((x) => x.id === r.id)), ...saved]);
    let sent = 0;
    if (entry.sendToEditing) {
      for (const row of saved) {
        const act = getActions(row, actor, { photoTemplates }).find((a) => a.id === 'footage_ready');
        if (act && act.allowed && !act.blocked) {
          if (await transition(row, act)) sent += 1;
        }
      }
    }
    const word = `${saved.length} clip${saved.length === 1 ? '' : 's'}`;
    if (entry.sendToEditing && sent < saved.length) {
      notify(`${word} saved. ${sent} sent to editing; open the others and press Footage Ready (name the Multimedia Journalist first)`, 'success');
    } else {
      notify(entry.sendToEditing ? `${word} saved and sent to editing` : `${word} saved`, 'success');
    }
    return true;
  };
  const deleteContent = async (row) => {
    if (!isManager(actor)) {
      notify('Only Managers and the Owner can delete content', 'error');
      return false;
    }
    if (supabase) {
      const { error } = await supabase.from('contents').delete().eq('id', row.id);
      if (error) {
        notify(`Could not delete: ${errText(error)}`, 'error');
        return false;
      }
      await supabase.from('notifications').delete().eq('content_id', String(row.id));
    }
    setRows((rs) => rs.filter((r) => r.id !== row.id));
    setProductionRows((rs) => {
      const next = rs.filter((r) => r.id !== row.id);
      productionRowsRef.current = next;
      return next;
    });
    setPublishRows((rs) => {
      const next = rs.filter((r) => r.id !== row.id);
      publishRowsRef.current = next;
      return next;
    });
    setPostRows((rs) => {
      const next = rs.filter((r) => r.id !== row.id);
      postRowsRef.current = next;
      return next;
    });
    setWriterRows((rs) => {
      const next = rs.filter((r) => r.id !== row.id);
      writerRowsRef.current = next;
      return next;
    });
    if (drawerExtraRowRef.current?.id === row.id) setDrawerExtraRow(null);
    setSelectedId(null);
    notify(`${row.slug_name || row.title || 'Content'} deleted`, 'success');
    return true;
  };
  const addChannel = async (name) => {
    if (!isManager(actor)) {
      notify('Only the Owner and Managers can add channels', 'error');
      return false;
    }
    if (supabase) {
      const { error } = await supabase.from('channels').insert({ organization_id: org.id, name });
      if (error) {
        notify(`Could not add channel: ${errText(error)}`, 'error');
        return false;
      }
    }
    setChannels((c) => [...c, name]);
    notify(`Channel “${name}” added`, 'success');
    return true;
  };

  /* Studio locations (N215). Return '' when done, otherwise the message to show under the box. */
  const addLocation = async (name) => {
    if (!isManager(actor)) return 'Only the Owner and Managers can change this list';
    if (!supabase) {
      setStudioLocations((list) => [...list, { id: `demo-loc-${Date.now()}`, name }]);
      return '';
    }
    const { data, error } = await createLocation(name);
    if (error) return `Could not add location: ${errText(error)}`;
    setStudioLocations((list) => [...list, data]);
    return '';
  };
  const removeLocation = async (loc) => {
    if (!isManager(actor)) { notify('Only the Owner and Managers can change this list', 'error'); return; }
    if (supabase) {
      const { error } = await deleteLocation(loc.id);
      if (error) { notify(`Could not remove location: ${errText(error)}`, 'error'); return; }
    }
    setStudioLocations((list) => list.filter((x) => x.id !== loc.id));
  };

  const addPlatform = async ({ name, code }) => {
    if (!isManager(actor)) {
      notify('Only the Owner and Managers can add platforms', 'error');
      return false;
    }
    const cleanCode = (code || name).toLowerCase().trim().replace(/[^a-z0-9_-]/g, '');
    if (!cleanCode) {
      notify('Platform code cannot be empty', 'error');
      return false;
    }
    if (platforms.some((p) => p.id === cleanCode)) {
      notify('That platform code already exists', 'error');
      return false;
    }
    if (supabase) {
      const { error } = await supabase.from('platforms').insert({ organization_id: org.id, name: name.trim(), code: cleanCode });
      if (error) {
        notify(`Could not add platform: ${errText(error)}`, 'error');
        return false;
      }
    }
    const newP = { id: cleanCode, label: name.trim() };
    setPlatforms((list) => [...list, newP]);
    notify(`Platform “${name}” added`, 'success');
    return true;
  };
  const addPodcast = async ({ name, default_channel }) => {
    if (!canManagePodcasts(actor)) {
      notify('Only the Owner, Managers and Producers can add podcasts', 'error');
      return false;
    }
    const { data, error } = await createPodcast(org.id, { name, default_channel });
    if (error) {
      notify(`Could not add: ${errText(error)}`, 'error');
      return false;
    }
    setPodcasts((list) => [...list, data]);
    notify(`Podcast “${name}” added`, 'success');
    return true;
  };
  const changePodcast = async (id, patch) => {
    if (!canManagePodcasts(actor)) {
      notify('Only the Owner, Managers and Producers can change podcasts', 'error');
      return false;
    }
    const { data, error } = await updatePodcast(id, patch);
    if (error) {
      notify(`Could not save: ${errText(error)}`, 'error');
      return false;
    }
    setPodcasts((list) => list.map((p) => (p.id === id ? data : p)));
    return true;
  };
  const addAdvertiser = async ({ name, phone, logo_url, note }) => {
    if (!isManager(actor)) {
      notify('Only the Owner and Managers can add advertisers', 'error');
      return false;
    }
    const cleanName = (name || '').trim();
    if (!cleanName) {
      notify('Advertiser name cannot be empty', 'error');
      return false;
    }
    if (advertisers.some((a) => a.name.toLowerCase() === cleanName.toLowerCase())) {
      notify('An advertiser with this name already exists', 'error');
      return false;
    }
    const payload = {
      organization_id: org.id,
      name: cleanName,
      phone: (phone || '').trim() || null,
      logo_url: (logo_url || '').trim() || null,
      note: (note || '').trim() || null,
    };
    if (supabase) {
      const { data, error } = await supabase.from('advertisers').insert(payload).select().single();
      if (error) {
        notify(`Could not add advertiser: ${errText(error)}`, 'error');
        return false;
      }
      setAdvertisers((list) => [...list, data].sort((a, b) => a.name.localeCompare(b.name)));
    } else {
      const mock = { id: `demo-adv-${Date.now()}`, ...payload, active: true, created_at: new Date().toISOString() };
      setAdvertisers((list) => [...list, mock].sort((a, b) => a.name.localeCompare(b.name)));
    }
    notify(`Advertiser “${cleanName}” added`, 'success');
    return true;
  };

  const updateAdvertiser = async (id, patch) => {
    if (!isManager(actor)) {
      notify('Only the Owner and Managers can edit advertisers', 'error');
      return false;
    }
    const cleaned = { ...patch };
    if ('name' in cleaned) {
      cleaned.name = (cleaned.name || '').trim();
      if (!cleaned.name) {
        notify('Advertiser name cannot be empty', 'error');
        return false;
      }
      if (advertisers.some((a) => a.id !== id && a.name.toLowerCase() === cleaned.name.toLowerCase())) {
        notify('An advertiser with this name already exists', 'error');
        return false;
      }
    }
    if ('phone' in cleaned) cleaned.phone = (cleaned.phone || '').trim() || null;
    if ('logo_url' in cleaned) cleaned.logo_url = (cleaned.logo_url || '').trim() || null;
    if ('note' in cleaned) cleaned.note = (cleaned.note || '').trim() || null;

    if (supabase) {
      const { data, error } = await supabase.from('advertisers').update(cleaned).eq('id', id).select().single();
      if (error) {
        notify(`Could not update advertiser: ${errText(error)}`, 'error');
        return false;
      }
      setAdvertisers((list) => list.map((a) => (a.id === id ? data : a)).sort((a, b) => a.name.localeCompare(b.name)));
    } else {
      setAdvertisers((list) => list.map((a) => (a.id === id ? { ...a, ...cleaned } : a)).sort((a, b) => a.name.localeCompare(b.name)));
    }
    return true;
  };

  const sortPhotoTemplates = (list) =>
    [...list].sort((a, b) => {
      const c = (a.channel || '').localeCompare(b.channel || '');
      if (c !== 0) return c;
      return (Number(a.number) || 0) - (Number(b.number) || 0);
    });

  const addPhotoTemplate = async ({ channel, number, name, sample_url, fields, source_package, source_file_name, current_file_name, designed_by, archive_location, last_change_note }) => {
    if (!canManagePhotoTemplates(actor)) {
      notify('Only the Owner, Managers and members with permission can manage templates', 'error');
      return false;
    }
    const cleanName = (name || '').trim();
    if (!cleanName) {
      notify('Template name cannot be empty', 'error');
      return false;
    }
    const num = parseInt(number, 10);
    if (!num || num < 1) {
      notify('Template number must be at least 1', 'error');
      return false;
    }
    if (!channel) {
      notify('Channel is required', 'error');
      return false;
    }
    const cleanSourcePkg = (source_package || '').trim();
    if (!cleanSourcePkg) {
      notify('Source package name is required', 'error');
      return false;
    }
    const cleanSourceFile = (source_file_name || '').trim();
    if (!cleanSourceFile) {
      notify('Source file name is required', 'error');
      return false;
    }
    const cleanCurrentFile = (current_file_name || '').trim();
    if (!cleanCurrentFile) {
      notify('Current file name is required', 'error');
      return false;
    }
    const cleanDesignedBy = (designed_by || '').trim();
    if (!cleanDesignedBy) {
      notify('Designed by is required', 'error');
      return false;
    }
    const cleanArchiveLoc = (archive_location || '').trim();
    if (!cleanArchiveLoc) {
      notify('Archive location is required', 'error');
      return false;
    }
    if (!Array.isArray(fields) || fields.length === 0) {
      notify('At least one field is required', 'error');
      return false;
    }
    if (photoTemplates.some((t) => t.channel === channel && Number(t.number) === num)) {
      notify('A template with this number already exists in this channel', 'error');
      return false;
    }
    const cleanCurLower = cleanCurrentFile.toLowerCase();
    if (photoTemplates.some((t) => (t.current_file_name || '').trim().toLowerCase() === cleanCurLower)) {
      notify('This current file name is already used by another template', 'error');
      return false;
    }
    const payload = {
      organization_id: org.id,
      channel,
      number: num,
      name: cleanName,
      fields,
      sample_url: (sample_url || '').trim() || null,
      source_package: cleanSourcePkg,
      source_file_name: cleanSourceFile,
      current_file_name: cleanCurrentFile,
      designed_by: cleanDesignedBy,
      archive_location: cleanArchiveLoc,
      active: true,
      created_by: actor?.full_name || 'System',
    };
    if (last_change_note && last_change_note.trim()) {
      payload.last_change_note = last_change_note.trim();
    }
    if (supabase) {
      const { data, error } = await supabase.from('photo_card_templates').insert(payload).select().single();
      if (error) {
        const isCurUq = (error.message || '').toLowerCase().includes('current_file_name') || (error.message || '').includes('photo_card_templates_current_file_name_uq');
        const isNumUq = (error.message || '').toLowerCase().includes('photo_card_templates_org_chan_num_uq') || (error.message || '').includes('photo_card_templates_organization_id_channel_number_key') || (error.message || '').toLowerCase().includes('unique') || error.code === '23505';
        const msg = isCurUq ? 'This current file name is already used by another template' : isNumUq ? 'A template with this number already exists in this channel' : `Could not add template: ${errText(error)}`;
        notify(msg, 'error');
        return false;
      }
      setPhotoTemplates((list) => sortPhotoTemplates([...list, data]));
    } else {
      const mock = { id: `demo-pt-${Date.now()}`, ...payload, version_no: 1, created_at: new Date().toISOString() };
      setPhotoTemplates((list) => sortPhotoTemplates([...list, mock]));
    }
    notify(`Template “${cleanName}” added`, 'success');
    return true;
  };

  const updatePhotoTemplate = async (id, patch) => {
    if (!canManagePhotoTemplates(actor)) {
      notify('Only the Owner, Managers and members with permission can manage templates', 'error');
      return false;
    }
    const target = photoTemplates.find((t) => t.id === id);
    if (!target) {
      notify('Template not found', 'error');
      return false;
    }
    const cleaned = { ...patch };
    if ('name' in cleaned) {
      cleaned.name = (cleaned.name || '').trim();
      if (!cleaned.name) {
        notify('Template name cannot be empty', 'error');
        return false;
      }
    }
    if ('number' in cleaned) {
      cleaned.number = parseInt(cleaned.number, 10);
      if (!cleaned.number || cleaned.number < 1) {
        notify('Template number must be at least 1', 'error');
        return false;
      }
    }
    if ('sample_url' in cleaned) {
      cleaned.sample_url = (cleaned.sample_url || '').trim() || null;
    }
    if ('source_package' in cleaned) {
      cleaned.source_package = (cleaned.source_package || '').trim();
    }
    if ('source_file_name' in cleaned) {
      cleaned.source_file_name = (cleaned.source_file_name || '').trim();
    }
    if ('current_file_name' in cleaned) {
      cleaned.current_file_name = (cleaned.current_file_name || '').trim();
    }
    if ('designed_by' in cleaned) {
      cleaned.designed_by = (cleaned.designed_by || '').trim();
    }
    if ('archive_location' in cleaned) {
      cleaned.archive_location = (cleaned.archive_location || '').trim();
    }
    if ('last_change_note' in cleaned) {
      const cn = (cleaned.last_change_note || '').trim();
      if (cn) cleaned.last_change_note = cn;
      else delete cleaned.last_change_note;
    }
    const ch = cleaned.channel || target.channel;
    const nm = cleaned.number !== undefined ? cleaned.number : target.number;
    if (photoTemplates.some((t) => t.id !== id && t.channel === ch && Number(t.number) === Number(nm))) {
      notify('A template with this number already exists in this channel', 'error');
      return false;
    }
    const cleanCur = cleaned.current_file_name !== undefined ? cleaned.current_file_name.trim().toLowerCase() : (target.current_file_name || '').trim().toLowerCase();
    if (cleanCur && photoTemplates.some((t) => t.id !== id && (t.current_file_name || '').trim().toLowerCase() === cleanCur)) {
      notify('This current file name is already used by another template', 'error');
      return false;
    }

    if (supabase) {
      const { data, error } = await supabase.from('photo_card_templates').update(cleaned).eq('id', id).select().single();
      if (error) {
        const isCurUq = (error.message || '').toLowerCase().includes('current_file_name') || (error.message || '').includes('photo_card_templates_current_file_name_uq');
        const isNumUq = (error.message || '').toLowerCase().includes('photo_card_templates_org_chan_num_uq') || (error.message || '').includes('photo_card_templates_organization_id_channel_number_key') || (error.message || '').toLowerCase().includes('unique') || error.code === '23505';
        const msg = isCurUq ? 'This current file name is already used by another template' : isNumUq ? 'A template with this number already exists in this channel' : `Could not update template: ${errText(error)}`;
        notify(msg, 'error');
        return false;
      }
      setPhotoTemplates((list) => sortPhotoTemplates(list.map((t) => (t.id === id ? data : t))));
    } else {
      setPhotoTemplates((list) => sortPhotoTemplates(list.map((t) => (t.id === id ? { ...t, ...cleaned } : t))));
    }
    return true;
  };

  const deletePhotoTemplate = async (id) => {
    if (!canManagePhotoTemplates(actor)) {
      notify('Only the Owner, Managers and members with permission can manage templates', 'error');
      return false;
    }
    if (supabase) {
      const { error } = await supabase.from('photo_card_templates').delete().eq('id', id);
      if (error) {
        const isFk = (error.message || '').toLowerCase().includes('foreign key') || error.code === '23503' || (error.details || '').toLowerCase().includes('foreign key');
        notify(isFk ? 'This template is used by Photo Cards. Deactivate it instead of deleting' : `Could not delete template: ${errText(error)}`, 'error');
        return false;
      }
      setPhotoTemplates((list) => list.filter((t) => t.id !== id));
    } else {
      setPhotoTemplates((list) => list.filter((t) => t.id !== id));
    }
    notify('Template deleted', 'success');
    return true;
  };

  const adsByContent = useMemo(() => {
    const advMap = new Map((advertisers || []).map((a) => [a.id, a.name]));
    const map = {};
    (contentAds || []).forEach((ad) => {
      const cid = String(ad.content_id);
      if (!map[cid]) map[cid] = [];
      map[cid].push({
        ...ad,
        advertiser_name: advMap.get(ad.advertiser_id) || 'Unknown',
      });
    });
    return map;
  }, [contentAds, advertisers]);

  const addContentAd = async (contentId, { advertiser_id, ad_type, instruction, file_note, status }) => {
    if (!canEditAds(actor)) {
      notify('Only the Owner, Managers and people with the “Manage Sponsors” permission can change ads', 'error');
      return false;
    }
    if (!advertiser_id) {
      notify('Please select an advertiser', 'error');
      return false;
    }
    if (!ad_type) {
      notify('Please select an ad type', 'error');
      return false;
    }
    const payload = {
      organization_id: org.id,
      content_id: contentId,
      advertiser_id,
      ad_type,
      instruction: (instruction || '').trim() || null,
      file_note: (file_note || '').trim() || null,
      status: status || 'agreed',
      created_by: (actor && (actor.full_name || actor.email)) || 'Unknown',
    };
    if (supabase) {
      const { data, error } = await supabase.from('content_ads').insert(payload).select().single();
      if (error) {
        notify(`Could not add ad: ${errText(error)}`, 'error');
        return false;
      }
      setContentAds((list) => [...list, data]);
    } else {
      const mock = { id: `demo-ad-${Date.now()}`, ...payload, created_at: new Date().toISOString(), updated_at: new Date().toISOString() };
      setContentAds((list) => [...list, mock]);
    }
    notify('Ad added', 'success');
    return true;
  };

  const updateContentAd = async (id, patch) => {
    if (!canEditAds(actor)) {
      notify('Only the Owner, Managers and people with the “Manage Sponsors” permission can change ads', 'error');
      return false;
    }
    const cleaned = {};
    if ('advertiser_id' in patch) cleaned.advertiser_id = patch.advertiser_id;
    if ('ad_type' in patch) cleaned.ad_type = patch.ad_type;
    if ('status' in patch) cleaned.status = patch.status;
    if ('instruction' in patch) cleaned.instruction = (patch.instruction || '').trim() || null;
    if ('file_note' in patch) cleaned.file_note = (patch.file_note || '').trim() || null;
    cleaned.updated_at = new Date().toISOString();

    if (supabase) {
      const { data, error } = await supabase.from('content_ads').update(cleaned).eq('id', id).select().single();
      if (error) {
        notify(`Could not update ad: ${errText(error)}`, 'error');
        return false;
      }
      setContentAds((list) => list.map((a) => (a.id === id ? data : a)));
    } else {
      setContentAds((list) => list.map((a) => (a.id === id ? { ...a, ...cleaned } : a)));
    }
    notify('Ad updated', 'success');
    return true;
  };

  const deleteContentAd = async (id) => {
    if (!canEditAds(actor)) {
      notify('Only the Owner, Managers and people with the “Manage Sponsors” permission can change ads', 'error');
      return false;
    }
    if (supabase) {
      const { error } = await supabase.from('content_ads').delete().eq('id', id);
      if (error) {
        notify(`Could not remove ad: ${errText(error)}`, 'error');
        return false;
      }
    }
    setContentAds((list) => list.filter((a) => a.id !== id));
    notify('Ad removed', 'success');
    return true;
  };


  /* ---------------- team writes ---------------- */
  const canManageMember = (t) => !!actor && t.role !== 'owner' && (isOwner(actor) || (actor.role === 'manager' && actor.active !== false && t.role === 'general'));

  const addMember = async ({ full_name, email, role, designation, avatar_url, employee_id, phone, whatsapp, nickname }) => {
    if (!isManager(actor)) {
      notify('Only the Owner and Managers can add members', 'error');
      return false;
    }
    const finalRole = role === 'manager' && isOwner(actor) ? 'manager' : 'general';
    const perms = {};
    PERMISSIONS.forEach((p) => {
      perms[p.key] = false;
    });
    const payload = { organization_id: org.id, full_name, email: email || null, role: finalRole, active: true, designation: designation || null, avatar_url: avatar_url || null, employee_id: employee_id || null, phone: phone || null, whatsapp: whatsapp || null, nickname: nickname || null, ...perms };
    let created = { id: uid(), user_id: uid(), ...payload };
    if (supabase) {
      const { data, error } = await supabase.from('team_members').insert(payload).select().single();
      if (error) {
        notify(`Could not add member: ${errText(error)}`, 'error');
        return false;
      }
      created = data;
    }
    setTeam((t) => [...t, normalizeMember(created)]);
        const inviteNote = email ? ' — now create their login in Supabase' : ' (no email, so they cannot sign in yet)';
    notify(`${full_name} added as ${ROLE_LABEL[finalRole]}${inviteNote}`, 'success');
    return true;
  };

  const updateMember = async (id, patch) => {
    const target = teamRef.current.find((m) => m.id === id);
    const profileOnly = Object.keys(patch).every((k) => k === 'designation' || k === 'avatar_url');
    const ownProfile = profileOnly && !!actor && actor.active !== false && actor.id === id;
    if (!target || !(canManageMember(target) || ownProfile)) {
      notify('You cannot change this member', 'error');
      return;
    }
    if (patch.role && (!isOwner(actor) || !['general', 'manager'].includes(patch.role))) {
      notify('Only the Owner can change roles', 'error');
      return;
    }
    const prev = target;
    setTeam((t) => t.map((m) => (m.id === id ? { ...m, ...patch } : m)));
    if (!supabase) return;
    const { error } = await supabase.from('team_members').update(patch).eq('id', id);
    if (error) {
      setTeam((t) => t.map((m) => (m.id === id ? prev : m)));
      notify(`Save failed: ${errText(error)}`, 'error');
    }
  };

  const removeMember = (t) => {
    if (!canManageMember(t)) {
      notify('You cannot remove this member', 'error');
      return;
    }
    setConfirmReq({
      title: 'Remove member',
      message: `Remove ${t.full_name} from the team?`,
      confirmLabel: 'Remove',
      onConfirm: () => doRemoveMember(t),
    });
  };

  const doRemoveMember = async (t) => {
    if (supabase) {
      const { error } = await supabase.from('team_members').delete().eq('id', t.id);
      if (error) {
        notify(`Could not remove: ${errText(error)}`, 'error');
        return;
      }
    }
    setTeam((list) => list.filter((m) => m.id !== t.id));
    if (actorId === t.id) setActorId(null);
    notify(`${t.full_name} removed`, 'success');
  };

  const addExternal = async ({ full_name, nickname, phone, designation, avatar_url, external_note, email, roles }) => {
    if (!isManager(actor)) {
      notify('Only the Owner and Managers can add external staff', 'error');
      return false;
    }
    const trimmedName = (full_name || '').trim();
    if (!trimmedName) {
      notify('Full name is required', 'error');
      return false;
    }
    const trimmedNick = (nickname || '').trim();
    if (!/^[A-Za-z]{1,20}$/.test(trimmedNick)) {
      notify('Nickname must be one English word (letters only, up to 20)', 'error');
      return false;
    }
    const normalizedP = normalizePhone(phone);
    if (!normalizedP) {
      notify('Check the phone number', 'error');
      return false;
    }
    const hasAnyRole = ROLE_LIST.some((r) => (Array.isArray(roles) ? roles.includes(r.key) : !!roles?.[r.key]));
    if (!hasAnyRole) {
      notify('Select at least one skill', 'error');
      return false;
    }
    const loginEmail = String(email || '').trim().toLowerCase();
    if (loginEmail && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(loginEmail)) {
      notify('Check the email', 'error');
      return false;
    }
    const roleFlags = {};
    ROLE_LIST.forEach((r) => {
      roleFlags[r.key] = Array.isArray(roles) ? roles.includes(r.key) : !!roles?.[r.key];
    });
    const accessFlags = {};
    ACCESS_LIST.forEach((a) => {
      accessFlags[a.key] = false;
    });
    const payload = {
      organization_id: org.id,
      member_type: 'external',
      role: 'general',
      email: loginEmail || null,
      auth_user_id: null,
      full_name: trimmedName,
      nickname: trimmedNick,
      phone: normalizedP,
      whatsapp: normalizedP,
      designation: (designation || '').trim() || null,
      avatar_url: (avatar_url || '').trim() || null,
      external_note: (external_note || '').trim() || null,
      active: true,
      ...accessFlags,
      ...roleFlags,
    };
    let created = { id: uid(), user_id: uid(), ...payload };
    if (supabase) {
      const { data, error } = await supabase.from('team_members').insert(payload).select().single();
      if (error) {
        notify(`Could not add external person: ${errText(error)}`, 'error');
        return false;
      }
      created = data;
    }
    setTeam((t) => [...t, normalizeMember(created)]);
    notify(`${trimmedName} added as external staff`, 'success');
    return true;
  };

  const updateExternal = async (id, patch) => {
    if (!isManager(actor)) {
      notify('Only the Owner and Managers can edit external staff', 'error');
      return false;
    }
    const target = teamRef.current.find((m) => m.id === id);
    if (!target || !isExternal(target)) {
      notify('External person not found', 'error');
      return false;
    }
    const cleanPatch = { ...patch };
    delete cleanPatch.member_type;
    delete cleanPatch.role;
    delete cleanPatch.auth_user_id;
    /* Login email: only the Owner or a Manager (also enforced in the database). */
    if (!isManager(actor)) delete cleanPatch.email;
    if (cleanPatch.email !== undefined && cleanPatch.email !== null) {
      cleanPatch.email = String(cleanPatch.email).trim().toLowerCase();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(cleanPatch.email)) {
        notify('Check the email', 'error');
        return false;
      }
    }
    ACCESS_LIST.forEach((a) => {
      delete cleanPatch[a.key];
    });
    if (cleanPatch.phone !== undefined) {
      const p = normalizePhone(cleanPatch.phone);
      if (!p) {
        notify('Check the phone number', 'error');
        return false;
      }
      cleanPatch.phone = p;
      cleanPatch.whatsapp = p;
    }
    if (cleanPatch.nickname !== undefined) {
      const nick = cleanPatch.nickname.trim();
      if (!/^[A-Za-z]{1,20}$/.test(nick)) {
        notify('Nickname must be one English word (letters only, up to 20)', 'error');
        return false;
      }
      cleanPatch.nickname = nick;
    }
    if (cleanPatch.screen_name_bn !== undefined || cleanPatch.screen_name_en !== undefined) {
      const sn = cleanScreenNames(cleanPatch.screen_name_bn !== undefined ? cleanPatch.screen_name_bn : target.screen_name_bn, cleanPatch.screen_name_en !== undefined ? cleanPatch.screen_name_en : target.screen_name_en);
      if (sn.error) {
        notify(sn.error, 'error');
        return false;
      }
      if (cleanPatch.screen_name_bn !== undefined) cleanPatch.screen_name_bn = sn.bn;
      if (cleanPatch.screen_name_en !== undefined) cleanPatch.screen_name_en = sn.en;
    }
    if (cleanPatch.full_name !== undefined) {
      const name = cleanPatch.full_name.trim();
      if (!name) {
        notify('Full name is required', 'error');
        return false;
      }
      cleanPatch.full_name = name;
    }
    const prev = target;
    setTeam((t) => t.map((m) => (m.id === id ? { ...m, ...cleanPatch } : m)));
    if (!supabase) return true;
    const { error } = await supabase.from('team_members').update(cleanPatch).eq('id', id);
    if (error) {
      setTeam((t) => t.map((m) => (m.id === id ? prev : m)));
      notify(`Save failed: ${errText(error)}`, 'error');
      return false;
    }
    notify('Saved', 'success');
    return true;
  };


  useEffect(() => {
    if (staffTeam.length && !staffTeam.some((m) => m.id === actorId)) {
      const owner = staffTeam.find((m) => m.role === 'owner') || staffTeam[0];
      setActorId(owner.id);
    }
  }, [staffTeam, actorId]);

  /* ---------------- derived rows ---------------- */
  /* Rows of the chosen days, channel, status and search, before the type tab is applied (the tab counts come from here). */
  const rangeRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const endExclusive = addDays(range.end, 1);
    return rows
      .filter((r) => {
        if (!isComplete(r)) return false;
        const d = new Date(cardEffectiveTime(r));
        if (d >= range.start && d < endExclusive) return true;
        return shortsInRange(r, range.start, endExclusive).length > 0;
      })
      .filter((r) => channelFilter === 'all' || r.channel === channelFilter)
      .filter((r) => statusFilter === 'all' || r.status === statusFilter)
      .filter((r) => {
        if (!q) return true;
        return [r.slug_name, r.title, ...ROLE_LIST.map((rl) => r[rl.field]), r.content_uid, r.channel, r.thumbnail_text, r.shoot_location, r.card_source, ...(r.card_fields ? Object.values(r.card_fields).filter((v) => typeof v === 'string') : [])].some((v) => String(v || '').toLowerCase().includes(q));
      })
      .sort((a, b) => {
        if (channelFilter === 'all') {
          const ia = channels.indexOf(a.channel);
          const ib = channels.indexOf(b.channel);
          const ga = ia === -1 ? channels.length : ia;
          const gb = ib === -1 ? channels.length : ib;
          if (ga !== gb) return ga - gb;
          if (ga === channels.length && (a.channel || '') !== (b.channel || '')) return String(a.channel || '').localeCompare(String(b.channel || ''));
        }
      return new Date(rowTimeIn(a, range.start, endExclusive) || 0) - new Date(rowTimeIn(b, range.start, endExclusive) || 0);
      });
  }, [rows, range, channelFilter, statusFilter, search, channels]);
  const visible = useMemo(() => {
    const endExclusive = addDays(range.end, 1);
    return rangeRows.filter((r) => rowInTab(r, typeTab, range.start, endExclusive));
  }, [rangeRows, range, typeTab]);
  /* Parking Zone: On Hold content + incomplete content. */
  const parked = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows
      .filter(isParked)
      .filter((r) => typeInTab(r, typeTab))
      .filter((r) => channelFilter === 'all' || r.channel === channelFilter)
      .filter((r) => statusFilter === 'all' || r.status === statusFilter)
      .filter((r) => !q || [r.slug_name, r.title, ...ROLE_LIST.map((rl) => r[rl.field]), r.content_uid, r.channel, r.thumbnail_text, r.shoot_location, r.card_source, ...(r.card_fields ? Object.values(r.card_fields).filter((v) => typeof v === 'string') : [])].some((v) => String(v || '').toLowerCase().includes(q)))
      .sort((a, b) => {
        if (a.scheduled_publish_time && b.scheduled_publish_time) return new Date(a.scheduled_publish_time) - new Date(b.scheduled_publish_time);
        if (a.scheduled_publish_time) return -1;
        if (b.scheduled_publish_time) return 1;
        return new Date(b.created_at || 0) - new Date(a.created_at || 0);
      });
    }, [rows, channelFilter, statusFilter, search, typeTab]);

  const bin = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows
      .filter(isBin)
      .filter((r) => !q || [r.slug_name, r.title, r.channel, r.content_uid].some((v) => String(v || '').toLowerCase().includes(q)))
      .sort((a, b) => new Date(b.updated_at || b.created_at || 0) - new Date(a.updated_at || a.created_at || 0));
  }, [rows, search]);
  /* Pinned "Did it go out?" rows: publishCheckState is active. They ignore range, search and statusFilter, but obey channelFilter. */
  const pinnedRows = useMemo(() => {
    return rows.filter((r) => {
      if (!typeInTab(r, typeTab)) return false;
      if (!isComplete(r)) return false;
      if (publishCheckState(r, nowTick) === null) return false;
      if (channelFilter !== 'all' && r.channel !== channelFilter) return false;
      return true;
    });
  }, [rows, nowTick, channelFilter, typeTab]);

  const pinnedIds = useMemo(() => new Set(pinnedRows.map((r) => r.id)), [pinnedRows]);

  /* Open cards: open Photo Cards carried over from creation day through today. */
  const openCardsAll = useMemo(() => {
    const q = search.trim().toLowerCase();
    const endExclusive = addDays(range.end, 1);
    return rows
      .filter((r) => {
        if (!typeIsCard(r.content_type)) return false;
        if (!isOpenCard(r)) return false;
        if (!isComplete(r)) return false;
        return openCardInRange(r, range.start, endExclusive, nowTick);
      })
      .filter((r) => channelFilter === 'all' || r.channel === channelFilter)
      .filter((r) => statusFilter === 'all' || r.status === statusFilter)
      .filter((r) => {
        if (!q) return true;
        return [r.slug_name, r.title, ...ROLE_LIST.map((rl) => r[rl.field]), r.content_uid, r.channel, r.thumbnail_text, r.shoot_location, r.card_source, ...(r.card_fields ? Object.values(r.card_fields).filter((v) => typeof v === 'string') : [])].some((v) => String(v || '').toLowerCase().includes(q));
      });
  }, [rows, range, nowTick, channelFilter, statusFilter, search]);
  const openCardRows = useMemo(() => (typeTab === 'all' || typeTab === 'card' ? openCardsAll : []), [openCardsAll, typeTab]);

  /* Number shown on every type tab: contents of the chosen days (plus open Photo Cards carried over). */
  const typeTabCounts = useMemo(() => {
    const endExclusive = addDays(range.end, 1);
    const seen = new Set(rangeRows.map((r) => r.id));
    const extra = openCardsAll.filter((r) => !seen.has(r.id));
    return tabCounts([...rangeRows, ...extra], range.start, endExclusive);
  }, [rangeRows, openCardsAll, range]);

  const openCardIds = useMemo(() => new Set(openCardRows.map((r) => r.id)), [openCardRows]);

  const pinnedDateFlag = (r) => {
    if (!r?.scheduled_publish_time) return true;
    const d = new Date(r.scheduled_publish_time);
    return !(d >= range.start && d < addDays(range.end, 1));
  };

  /* Rundown rows: union of openCardRows, pinnedRows and visible, with open cards first, then pinned rows within each channel. */
  const rundownRows = useMemo(() => {
    const allMap = new Map();
    openCardRows.forEach((r) => allMap.set(r.id, r));
    pinnedRows.forEach((r) => allMap.set(r.id, r));
    visible.forEach((r) => allMap.set(r.id, r));
    const allRows = Array.from(allMap.values());

    return allRows.sort((a, b) => {
      if (channelFilter === 'all') {
        const ia = channels.indexOf(a.channel);
        const ib = channels.indexOf(b.channel);
        const ga = ia === -1 ? channels.length : ia;
        const gb = ib === -1 ? channels.length : ib;
        if (ga !== gb) return ga - gb;
        if (ga === channels.length && (a.channel || '') !== (b.channel || '')) {
          return String(a.channel || '').localeCompare(String(b.channel || ''));
        }
      }
      const aOpen = openCardIds.has(a.id);
      const bOpen = openCardIds.has(b.id);
      if (aOpen && !bOpen) return -1;
      if (!aOpen && bOpen) return 1;
      if (aOpen && bOpen) {
        const aTime = new Date(a.scheduled_publish_time || a.created_at || 0).getTime();
        const bTime = new Date(b.scheduled_publish_time || b.created_at || 0).getTime();
        return aTime - bTime;
      }
      const aPinned = pinnedIds.has(a.id);
      const bPinned = pinnedIds.has(b.id);
      if (aPinned && !bPinned) return -1;
      if (!aPinned && bPinned) return 1;
      if (aPinned && bPinned) {
        return new Date(a.scheduled_publish_time || 0) - new Date(b.scheduled_publish_time || 0);
      }
      const endExclusive = addDays(range.end, 1);
      return new Date(rowTimeIn(a, range.start, endExclusive) || 0) - new Date(rowTimeIn(b, range.start, endExclusive) || 0);
    });
  }, [visible, openCardRows, openCardIds, pinnedRows, pinnedIds, channelFilter, channels, range]);

  /* Rundown rows, with a channel header inserted before each channel group in "All Channels" view. */
  const tableItems = useMemo(() => {
    const items = [];
    let last = null;
    rundownRows.forEach((r) => {
      if (channelFilter === 'all') {
        const name = r.channel || 'No channel';
        if (name !== last) {
          const channelRows = rundownRows.filter((x) => (x.channel || 'No channel') === name);
          const pinnedCount = channelRows.filter((x) => pinnedIds.has(x.id)).length;
          items.push({
            type: 'header',
            key: `h-${name}`,
            name,
            count: channelRows.length,
            pinnedCount,
          });
          last = name;
        }
      }
      items.push({ type: 'row', key: r.id, row: r });
    });
    return items;
  }, [rundownRows, channelFilter, pinnedIds]);

  const phoneItems = useMemo(() => {
    return tableItems.filter((item) => {
      if (item.type === 'header') return true;
      if (channelFilter === 'all' && collapsedChannels[item.row.channel || 'No channel']) {
        return false;
      }
      return true;
    });
  }, [tableItems, channelFilter, collapsedChannels]);

  const phoneGroups = useMemo(() => {
    const groups = [];
    let current = null;
    phoneItems.forEach((item) => {
      if (item.type === 'header') {
        current = { header: item, rows: [] };
        groups.push(current);
      } else {
        if (!current) {
          current = { header: null, rows: [] };
          groups.push(current);
        }
        current.rows.push(item.row);
      }
    });
    return groups;
  }, [phoneItems]);

  const pcCardRows = useMemo(
    () =>
      [...rundownRows].sort((a, b) => {
        const aOpen = openCardIds.has(a.id);
        const bOpen = openCardIds.has(b.id);
        if (aOpen && !bOpen) return -1;
        if (!aOpen && bOpen) return 1;
        if (aOpen && bOpen) {
          const aTime = new Date(a.scheduled_publish_time || a.created_at || 0).getTime();
          const bTime = new Date(b.scheduled_publish_time || b.created_at || 0).getTime();
          return aTime - bTime;
        }
        const aPinned = pinnedIds.has(a.id);
        const bPinned = pinnedIds.has(b.id);
        if (aPinned && !bPinned) return -1;
        if (!aPinned && bPinned) return 1;
        if (aPinned && bPinned) {
          return new Date(a.scheduled_publish_time || 0) - new Date(b.scheduled_publish_time || 0);
        }
        const endExclusive = addDays(range.end, 1);
        return new Date(rowTimeIn(a, range.start, endExclusive) || 0) - new Date(rowTimeIn(b, range.start, endExclusive) || 0);
      }),
    [rundownRows, openCardIds, pinnedIds, range]
  );

  const lastSelectedRowRef = useRef(null);
  const selected = useMemo(() => {
    if (!selectedId) {
      lastSelectedRowRef.current = null;
      return null;
    }
    const found =
      rows.find((r) => r.id === selectedId) ||
      (drawerExtraRow && drawerExtraRow.id === selectedId ? drawerExtraRow : null) ||
      productionRows.find((r) => r.id === selectedId) ||
      publishRows.find((r) => r.id === selectedId) ||
      postRows.find((r) => r.id === selectedId) ||
      writerRows.find((r) => r.id === selectedId);
    if (found) lastSelectedRowRef.current = found;
    return found || (lastSelectedRowRef.current?.id === selectedId ? lastSelectedRowRef.current : null);
  }, [selectedId, rows, drawerExtraRow, productionRows, publishRows, postRows, writerRows]);

  const lastDeleteRowRef = useRef(null);
  const deleteRow = useMemo(() => {
    if (!deleteFor) {
      lastDeleteRowRef.current = null;
      return null;
    }
    const found =
      rows.find((r) => r.id === deleteFor) ||
      (drawerExtraRow && drawerExtraRow.id === deleteFor ? drawerExtraRow : null) ||
      productionRows.find((r) => r.id === deleteFor) ||
      publishRows.find((r) => r.id === deleteFor) ||
      postRows.find((r) => r.id === deleteFor) ||
      writerRows.find((r) => r.id === deleteFor);
    if (found) lastDeleteRowRef.current = found;
    return found || (lastDeleteRowRef.current?.id === deleteFor ? lastDeleteRowRef.current : null);
  }, [deleteFor, rows, drawerExtraRow, productionRows, publishRows, postRows, writerRows]);

  const lastReasonRowRef = useRef(null);
  const reasonRow = useMemo(() => {
    if (!reasonFor) {
      lastReasonRowRef.current = null;
      return null;
    }
    const found =
      rows.find((r) => r.id === reasonFor.rowId) ||
      (drawerExtraRow && drawerExtraRow.id === reasonFor.rowId ? drawerExtraRow : null) ||
      productionRows.find((r) => r.id === reasonFor.rowId) ||
      publishRows.find((r) => r.id === reasonFor.rowId) ||
      postRows.find((r) => r.id === reasonFor.rowId) ||
      writerRows.find((r) => r.id === reasonFor.rowId);
    if (found) lastReasonRowRef.current = found;
    return found || (lastReasonRowRef.current?.id === reasonFor.rowId ? lastReasonRowRef.current : null);
  }, [reasonFor, rows, drawerExtraRow, productionRows, publishRows, postRows, writerRows]);

  const lastPublishRowRef = useRef(null);
  const publishRow = useMemo(() => {
    if (!publishFor) {
      lastPublishRowRef.current = null;
      return null;
    }
    const found =
      rows.find((r) => r.id === publishFor.rowId) ||
      (drawerExtraRow && drawerExtraRow.id === publishFor.rowId ? drawerExtraRow : null) ||
      productionRows.find((r) => r.id === publishFor.rowId) ||
      publishRows.find((r) => r.id === publishFor.rowId) ||
      postRows.find((r) => r.id === publishFor.rowId) ||
      writerRows.find((r) => r.id === publishFor.rowId);
    if (found) lastPublishRowRef.current = found;
    return found || (lastPublishRowRef.current?.id === publishFor.rowId ? lastPublishRowRef.current : null);
  }, [publishFor, rows, drawerExtraRow, productionRows, publishRows, postRows, writerRows]);

  const lastPublishCheckRowRef = useRef(null);
  const publishCheckRow = useMemo(() => {
    if (!publishCheckFor) {
      lastPublishCheckRowRef.current = null;
      return null;
    }
    const found =
      rows.find((r) => r.id === publishCheckFor) ||
      (drawerExtraRow && drawerExtraRow.id === publishCheckFor ? drawerExtraRow : null) ||
      productionRows.find((r) => r.id === publishCheckFor) ||
      publishRows.find((r) => r.id === publishCheckFor) ||
      postRows.find((r) => r.id === publishCheckFor) ||
      writerRows.find((r) => r.id === publishCheckFor);
    if (found) lastPublishCheckRowRef.current = found;
    return found || (lastPublishCheckRowRef.current?.id === publishCheckFor ? lastPublishCheckRowRef.current : null);
  }, [publishCheckFor, rows, drawerExtraRow, productionRows, publishRows, postRows, writerRows]);

  const locationOptions = useMemo(() => {
    /* The Setup list first. Old free-text places are only suggestions while the list is empty. */
    const listed = locationNames(studioLocations);
    if (listed.length > 0) return listed;
    const map = new Map();
    for (const r of rows) {
      const loc = (r.shoot_location || '').trim();
      if (!loc) continue;
      const key = loc.toLowerCase();
      if (!map.has(key)) {
        map.set(key, loc);
      }
    }
    return Array.from(map.values()).sort((a, b) => a.localeCompare(b, undefined, { sensitivity: 'base' }));
  }, [rows, studioLocations]);

  /* ---------------- export ---------------- */
  const exportXlsx = async () => {
    try {
      const XLSX = await import('xlsx-js-style');
      const data = visible.map((r) => {
        const item = {
          Date: r.scheduled_publish_time ? new Date(r.scheduled_publish_time).toLocaleDateString() : '',
          Time: formatTime(r.scheduled_publish_time),
          'Content ID': r.content_uid || '',
          Type: r.content_type,
          Channel: r.channel || '',
          Slug: r.slug_name || '',
          Title: r.title || '',
          'Thumbnail Text': r.thumbnail_text || '',
        };
        ROLE_LIST.forEach((rl) => {
          item[rl.label] = r[rl.field] || '';
        });
        item['Status'] = r.status;
        item['Shoot Location'] = r.shoot_location || '';
        item['Shoot Started'] = r.shoot_started_at ? new Date(r.shoot_started_at).toLocaleString() : '';
        item['Shoot Finished'] = r.shoot_finished_at ? new Date(r.shoot_finished_at).toLocaleString() : '';
        item['Production Notes'] = r.production_notes || '';
        const tpl = (photoTemplates || []).find((t) => t.id === r.template_id);
        item['Template'] = tpl ? `#${tpl.number} · ${tpl.name}` : (r.template_id ? `Template #${r.template_id}` : '');
        item['Source'] = r.card_source || '';
        item['Requested By'] = r.requested_by || '';
        item['Requested At'] = r.requested_at ? new Date(r.requested_at).toLocaleString() : '';
        item['Designer Taken At'] = r.designer_taken_at ? new Date(r.designer_taken_at).toLocaleString() : '';
        item['Made At'] = r.made_at ? new Date(r.made_at).toLocaleString() : '';
        item['Approved By'] = r.approved_by || '';
        item['Approved At'] = r.approved_at ? new Date(r.approved_at).toLocaleString() : '';
        item['Corrections'] = r.correction_count > 0 ? (r.correction_note ? `${r.correction_count} (${r.correction_note})` : String(r.correction_count)) : '';
        item['Card Folder'] = r.card_folder || '';
        item['Linked Content'] = r.linked_content_uid || '';
        item['Files Delivered At'] = r.files_delivered_at ? new Date(r.files_delivered_at).toLocaleString() : '';
        item['Files Delivered By'] = r.files_delivered_by || '';
        item['Published By'] = r.published_by || '';
        item['Published At'] = (r.went_live_at || r.published_at) ? new Date(r.went_live_at || r.published_at).toLocaleString() : '';
        item['Marked Published At'] = r.published_at ? new Date(r.published_at).toLocaleString() : '';
        item['Shelf ID'] = r.archive_shelf_id || '';
        item['Shorts'] = r.shorts.length;
        return item;
      });
      const ws = XLSX.utils.json_to_sheet(data);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Rundown');
      const stamp = `${range.start.getFullYear()}-${pad(range.start.getMonth() + 1)}-${pad(range.start.getDate())}`;
      XLSX.writeFile(wb, `wavedesk-rundown-${stamp}.xlsx`);
      notify('Excel exported', 'success');
    } catch (e) {
      notify(`Export failed: ${errText(e)}`, 'error');
    }
  };

  /* ---------------- Escape key ---------------- */
  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== 'Escape') return;
      if (publishCheckFor) setPublishCheckFor(null);
      else if (publishFor) setPublishFor(null);
      else if (reasonFor) setReasonFor(null);
      else if (selectedId) setSelectedId(null);
      else if (showNew) { setShowNew(false); setNewContentType(''); setNewFrom(null); }
      else if (showCardDesk) setShowCardDesk(false);
      else if (showAddPlatform) setShowAddPlatform(false);
      else if (showBin) setShowBin(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [publishCheckFor, publishFor, reasonFor, selectedId, showNew, showCardDesk, showAddPlatform, showBin]);
  /* ---------------- my profile ---------------- */
  const saveProfile = async ({ full_name, designation, avatar_url, phone, whatsapp, employee_id, nickname, screen_name_bn, screen_name_en }) => {
    if (!me) return false;
    const oldName = me.full_name;
    const patch = { full_name, designation: designation || null, avatar_url: avatar_url || null, phone: phone || null, whatsapp: whatsapp || null, nickname: nickname || null };
    if (employee_id !== undefined) patch.employee_id = employee_id || null;
    if (screen_name_bn !== undefined) patch.screen_name_bn = screen_name_bn || null;
    if (screen_name_en !== undefined) patch.screen_name_en = screen_name_en || null;
    if (supabase) {
      const { error } = await supabase.from('team_members').update(patch).eq('id', me.id);
      if (error) {
        notify(`Could not save profile: ${errText(error)}`, 'error');
        return false;
      }
      if (full_name !== oldName) {
        /* Assignments are stored by name, so keep them pointing at this person. */
        for (const col of ROLE_LIST.map((rl) => rl.field)) {
          await supabase.from('contents').update({ [col]: full_name }).eq(col, oldName);
        }
      }
    }
    setTeam((t) => t.map((m) => (m.id === me.id ? { ...m, ...patch } : m)));
    if (full_name !== oldName) fetchRows();
    notify('Profile updated', 'success');
    return true;
  };
  /* ---------------- boot screens ---------------- */
  if (boot.phase === 'loading') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-black text-[14px] text-zinc-500">
        <span className="live-dot mr-2 h-2 w-2 rounded-full bg-sky-400" /> Loading workspace…
      </div>
    );
  }
  if (boot.phase === 'error') {
    return (
      <FullScreenCard title="Can’t reach your database">
        <p className="mb-5 flex gap-2 text-[14px] leading-relaxed text-red-300">
          <Icon name="alert" className="mt-0.5 h-4 w-4 shrink-0" /> {boot.message}
        </p>
        <button className={`${btnPrimary} w-full`} onClick={() => { setBoot({ phase: 'loading', message: '' }); loadWorkspace(); }}>
          Try again
        </button>
      </FullScreenCard>
    );
  }
  if (boot.phase === 'noaccess') {
    return (
      <FullScreenCard title="No access yet">
        <p className="mb-5 text-[14px] leading-relaxed text-zinc-400">{boot.message}</p>
        <button className={`${btnPrimary} w-full`} onClick={onSignOut}>
          Sign out
        </button>
      </FullScreenCard>
    );
  }
  if (boot.phase === 'external' && externalData) return <ExternalHome initial={externalData} onSignOut={onSignOut} />;
  if (boot.phase === 'setup') return <SetupScreen onCreate={setupOrg} busy={setupBusy} error={setupError} />;

  const lockedCount = actor && !isManager(actor) ? PERMISSIONS.filter((p) => !actor[p.key]).length : 0;

  const canManage = isManager(actor) || isOwner(actor);
  const menuSections = [];
  const setupAccessInfo = setupAccess(actor);
  const canSeeSetup = setupTabsFor(setupAccessInfo).length > 0;
  if (canManage) {
    menuSections.push({ title: 'Manage', items: [
      ...(canSeeSetup ? [{ icon: 'plus', label: 'Setup', active: activePage === 'setup', onClick: () => setActivePage('setup') }] : []),
      { icon: 'board', label: 'Photo Card Desk', onClick: () => setShowCardDesk(true) },
      ...(canSeeProductionPage(actor) ? [{ icon: 'board', label: 'Production', onClick: () => setActivePage('production') }] : []),
      ...(canSeeWritersPage(actor) ? [{ icon: 'edit', label: 'Writers', onClick: () => setActivePage('writers') }] : []),
      ...(canSeePostPage(actor) ? [{ icon: 'board', label: 'Post-Production', onClick: () => setActivePage('post') }] : []),
      ...(canSeePublishPage(actor) ? [{ icon: 'send', label: 'Publish', onClick: () => setActivePage('publish') }] : []),
    ] });
    const dataItems = [];
    dataItems.push({ icon: 'chart', label: 'Reports', active: activePage === 'reports', onClick: () => setActivePage('reports') });
    menuSections.push({ title: 'Reports & data', items: dataItems });
  } else {
    const nonManagerManageItems = [];
    if (canSeeSetup) {
      nonManagerManageItems.push({ icon: 'plus', label: 'Setup', active: activePage === 'setup', onClick: () => setActivePage('setup') });
    }
    if (canSeePhotoCardDesk(actor)) {
      nonManagerManageItems.push({ icon: 'board', label: 'Photo Card Desk', onClick: () => setShowCardDesk(true) });
    }
    if (canSeeProductionPage(actor)) {
      nonManagerManageItems.push({ icon: 'board', label: 'Production', onClick: () => setActivePage('production') });
    }
    if (canSeeWritersPage(actor)) {
      nonManagerManageItems.push({ icon: 'edit', label: 'Writers', onClick: () => setActivePage('writers') });
    }
    if (canSeePostPage(actor)) {
      nonManagerManageItems.push({ icon: 'board', label: 'Post-Production', onClick: () => setActivePage('post') });
    }
    if (canSeePublishPage(actor)) {
      nonManagerManageItems.push({ icon: 'send', label: 'Publish', onClick: () => setActivePage('publish') });
    }
    if (nonManagerManageItems.length > 0) {
      menuSections.push({ title: 'Manage', items: nonManagerManageItems });
    }
    /* Producers and Production Managers can also open the work reports (N205) */
    if (canAssignPublisher(actor) && isFeatureEnabled('work_report')) {
      menuSections.push({ title: 'Reports & data', items: [{ icon: 'chart', label: 'Reports', active: activePage === 'reports', onClick: () => setActivePage('reports') }] });
    }
  }

  const useSidebar = isFeatureEnabled('sidebar');
  function openNotices() {
    setActivePage('notices');
  }
  const homeItems = [{ icon: 'home', label: 'Rundown', active: activePage === 'rundown', onClick: () => setActivePage('rundown') }];
  if (canSeeProductionPage(actor)) {
    homeItems.push({ icon: 'camera', label: 'Production', active: activePage === 'production', onClick: () => setActivePage('production') });
  }
  if (canSeeWritersPage(actor)) {
    homeItems.push({ icon: 'edit', label: 'Writers', active: activePage === 'writers', onClick: () => setActivePage('writers') });
  }
  if (canSeePostPage(actor)) {
    homeItems.push({ icon: 'board', label: 'Post-Production', active: activePage === 'post', onClick: () => setActivePage('post') });
  }
  if (canSeePublishPage(actor)) {
    homeItems.push({ icon: 'send', label: 'Publish', active: activePage === 'publish', onClick: () => setActivePage('publish') });
  }
  if (useSidebar && isFeatureEnabled('notices')) {
    homeItems.splice(1, 0, { icon: 'board', label: 'Notices', badge: unreadNoticesCount, active: activePage === 'notices', onClick: openNotices });
  }
  const sidebarEntries = buildSidebarEntries({
    homeItems,
    menuSections,
    extraItems: [{ icon: 'users', label: 'Directory', active: activePage === 'directory', onClick: () => setActivePage('directory') }],
  });
  const sidebarFooterEntries = [
    {
      type: 'group',
      key: 'appearance',
      label: 'Appearance',
      icon: 'palette',
      items: [
        { icon: theme === 'light' ? 'moon' : 'sun', label: theme === 'light' ? 'Dark theme' : 'Light theme', onClick: toggleTheme },
        { icon: 'palette', label: designStyle === '1' ? 'Design style 2 (new)' : 'Design style 1 (original)', onClick: toggleStyle },
      ],
    },
  ];

  /* ---------------- main UI ---------------- */
  return (
    <div
      className={`min-h-screen bg-black text-zinc-100 ${useSidebar ? 'lg:pl-[var(--sbw)]' : ''}`}
      style={useSidebar ? { '--sbw': `${sidebarReservedWidth(sidebarMode)}px` } : undefined}
    >
      {useSidebar ? (
        <Sidebar
          mode={sidebarMode}
          onToggleMode={toggleSidebarMode}
          mobileOpen={mobileNavOpen}
          onCloseMobile={() => setMobileNavOpen(false)}
          entries={sidebarEntries}
          footerEntries={sidebarFooterEntries}
          user={authUser && me ? me : null}
          userSubtitle={actor ? ROLE_LABEL[actor.role] : ''}
          onOpenProfile={() => setShowProfile(true)}
          orgName={org ? org.name : ''}
          onHome={() => setActivePage('rundown')}
        />
      ) : null}
      <header className="sticky top-0 z-40 border-b border-white/[0.06] bg-black/60 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1500px] items-center justify-between gap-2 px-3 py-2.5 sm:gap-3 sm:px-5 sm:py-3">
          <button
            type="button"
            onClick={() => setActivePage('rundown')}
            className={`flex min-w-0 items-center gap-3 text-left cursor-pointer ${useSidebar ? 'lg:hidden' : ''}`}
            title={activePage !== 'rundown' ? 'Back to Rundown' : undefined}
          >
            <img src="/icon.svg" alt="WaveDesk" className="h-9 w-9 shrink-0 rounded-lg" />
            <div className="min-w-0 leading-tight">
              <div className="truncate text-[15px] font-semibold tracking-tight text-white">{APP_NAME}</div>
              <div className="hidden text-[11px] text-zinc-500 sm:block">
                {org ? org.name : ''} {supabase ? '' : '· demo mode'}
              </div>
            </div>
          </button>

          <div className="flex flex-1 flex-wrap items-center justify-end gap-1.5 sm:gap-2">
            <div className={`order-last basis-full sm:order-none sm:basis-auto items-center gap-2 rounded-full border border-white/[0.08] bg-white/[0.04] py-1 pl-3 pr-1 ${switcherOn ? 'flex' : 'hidden'}`} title="Role simulation — switch who you are acting as to test permissions">
              {actor ? <Avatar member={actor} size="h-6 w-6" /> : null}
              <span className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">Acting as</span>
              <select
                value={actorId || ''}
                onChange={(e) => setActorId(e.target.value)}
                className="max-w-[180px] rounded-full bg-transparent py-1.5 pr-1 text-[13px] text-white outline-none"
              >
                {staffTeam.map((m) => (
                  <option key={m.id} value={m.id} className="bg-panel">
                    {m.full_name} · {ROLE_LABEL[m.role]}
                    {m.active ? '' : ' (inactive)'}
                  </option>
                ))}
              </select>
              {actor ? <RoleBadge role={actor.role} /> : null}
              {actor && actor.designation ? <DesignationPill designation={actor.designation} /> : null}
              {lockedCount > 0 ? (
                <span className="flex items-center gap-1 pr-2 text-[11px] text-zinc-500" title={`${lockedCount} of ${PERMISSIONS.length} permissions off`}>
                  <Icon name="lock" className="h-3 w-3" /> {lockedCount}
                </span>
              ) : null}
            </div>
            <div
              className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.08] bg-white/[0.04] px-2.5 py-1 text-[11px] font-medium text-zinc-400 select-none"
              title={lastSyncAt ? `Last sync ${lastSyncAt.toLocaleTimeString()}` : 'Connecting…'}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  liveState === 'live'
                    ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.6)]'
                    : liveState === 'offline'
                    ? 'bg-zinc-500'
                    : 'bg-amber-400 animate-pulse'
                }`}
              />
              <span className="hidden sm:inline text-zinc-300">
                {liveState === 'live'
                  ? 'Live'
                  : liveState === 'offline'
                  ? 'Offline'
                  : liveState === 'reconnecting'
                  ? 'Reconnecting…'
                  : 'Connecting…'}
              </span>
            </div>
            
            {isFeatureEnabled('notices') && !useSidebar ? (
              <button
                className={btnGhost + ' relative flex items-center gap-1.5'}
                onClick={openNotices}
                title="Station notice board"
                aria-label="Station notice board"
              >
                <Icon name="board" />
                <span className="hidden sm:inline">Notices</span>
                {unreadNoticesCount > 0 ? (
                  <span className="flex h-4 min-w-[16px] items-center justify-center rounded-full bg-amber-500 px-1 text-[10px] font-bold text-black">
                    {unreadNoticesCount}
                  </span>
                ) : null}
              </button>
            ) : null}
                      {supabase && me ? (
              <NotificationBell
                memberId={me.id}
                onOpenContent={(cid) => {
                  const r = rowsRef.current.find((x) => String(x.id) === String(cid));
                  if (r) setSelectedId(r.id);
                  else notify('Change the date range to find this item', 'info');
                }}
              />
            ) : null}
            {useSidebar ? (
              <button className={`${btnGhost} !px-2.5 lg:hidden`} onClick={() => setMobileNavOpen(true)} title="Menu" aria-label="Menu">
                <Icon name="menu" />
              </button>
            ) : (
            <HeaderMenu
              theme={theme}
              onToggleTheme={toggleTheme}
              designStyle={designStyle}
              onToggleStyle={toggleStyle}
              onDirectory={() => setActivePage('directory')}
              sections={menuSections}
            />
            )}
            {authUser && me ? (
              <button className={`${btnGhost} !py-1.5 !pl-2 ${useSidebar ? 'lg:hidden' : ''}`} onClick={() => setShowProfile(true)} title="My profile">
                <Avatar member={me} size="h-6 w-6" />
                <span className="hidden max-w-[120px] truncate sm:inline">{me.nickname || me.full_name}</span>
              </button>
            ) : null}
          </div>
        </div>

        {activePage === 'rundown' ? (
        <div className="mx-auto flex max-w-[1500px] flex-wrap items-center gap-3 px-5 pb-3">
          <DatePicker range={range} onChange={setRange} />
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
            <div className="relative">
              <select
                value={channelFilter}
                onChange={(e) => setChannelFilter(e.target.value)}
                aria-label="Channel"
                className="min-w-[170px] appearance-none rounded-full border border-white/[0.1] bg-white/[0.04] py-2 pl-4 pr-9 text-[13px] font-medium text-zinc-100 outline-none transition hover:bg-white/[0.08] focus:border-sky-400/60"
              >
                <option value="all" className="bg-panel">
                  All Channels
                </option>
                {channels.map((c) => (
                  <option key={c} value={c} className="bg-panel">
                    {c}
                  </option>
                ))}
              </select>
              <Icon name="chevronDown" className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
            </div>
            <div className="flex max-w-full flex-wrap items-center gap-1 rounded-2xl border border-white/[0.1] bg-white/[0.04] p-0.5 text-[12px] font-medium" role="group" aria-label="Content type">
              {RUNDOWN_TABS.map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => changeTypeTab(t.key)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 transition ${
                    typeTab === t.key ? 'bg-white text-black font-semibold shadow-sm' : 'text-zinc-300 hover:text-white'
                  }`}
                  aria-pressed={typeTab === t.key}
                >
                  <span>{t.label}</span>
                  <span className={`text-[10.5px] tabular-nums ${typeTab === t.key ? 'text-zinc-600' : 'text-zinc-500'}`}>{typeTabCounts[t.key] || 0}</span>
                </button>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-full border border-white/[0.08] bg-white/[0.04] px-3 py-2 text-[12px] text-zinc-300 outline-none"
            >
              <option value="all" className="bg-panel">All statuses</option>
              {ALL_STATUSES.map((s) => (
                <option key={s} value={s} className="bg-panel">
                  {s}
                </option>
              ))}
            </select>
            <div className="relative">
              <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search…"
                className="w-44 rounded-full border border-white/[0.08] bg-white/[0.04] py-2 pl-8 pr-3 text-[12px] text-zinc-200 outline-none placeholder:text-zinc-600 focus:border-sky-400/50"
              />
            </div>
          </div>
        </div>
        ) : null}
      </header>

      <main className="mx-auto max-w-[1500px] px-5 py-6 pb-24 sm:pb-24">
        {activePage === 'reports' ? (
          <ReportsPage
            tab={reportTab}
            tabs={isManager(actor) ? ['work', 'data'] : ['work']}
            onExport={() => exportXlsx()}
            onBackup={() => setShowBackup(true)}
            workEnabled={isFeatureEnabled('work_report')}
            onTab={setReportTab}
            onBack={() => setActivePage('rundown')}
          />
        ) : activePage === 'setup' ? (
          <SetupPage
            tab={setupTab}
            tabs={setupTabsFor(setupAccess(actor))}
            onTab={setSetupTab}
            onBack={() => setActivePage('rundown')}
            actor={actor}
            org={org}
            channels={channels}
            platforms={platforms}
            locations={studioLocations}
            advertisers={advertisers}
            photoTemplates={photoTemplates}
            podcasts={podcasts}
            team={team}
            staffTeam={staffTeam}
            canEditPodcasts={canManagePodcasts(actor)}
            handlers={{ addChannel, addPlatform, addLocation, removeLocation, addAdvertiser, updateAdvertiser, addPhotoTemplate, updatePhotoTemplate, deletePhotoTemplate, addExternal, updateExternal, addMember, updateMember, removeMember, addPodcast, changePodcast }}
          />
        ) : activePage === 'notices' ? (
          <NoticesPage
            notices={notices}
            actor={actor}
            onBack={() => setActivePage('rundown')}
            onPostNotice={handlePostNotice}
            onDeleteNotice={handleDeleteNotice}
          />
        ) : activePage === 'directory' ? (
          <DirectoryPage team={team} actor={actor} onBack={() => setActivePage('rundown')} />
        ) : activePage === 'publish' ? (
          <PublishPage
            rows={publishRows}
            loading={publishLoading}
            actor={actor}
            team={team}
            photoTemplates={photoTemplates}
            onBack={() => setActivePage('rundown')}
            onOpen={setSelectedId}
            onRun={runAction}
            onTakeOver={handleTakeOverPublisher}
            onAnswerCheck={(row) => setPublishCheckFor(row.id)}
          />
        ) : activePage === 'writers' ? (
          <WritersPage
            rows={writerRows}
            loading={writerLoading}
            actor={actor}
            team={team}
            photoTemplates={photoTemplates}
            onBack={() => setActivePage('rundown')}
            onOpen={setSelectedId}
            onRun={runAction}
            onNew={() => setShowNew(true)}
          />
        ) : activePage === 'post' ? (
          <PostProductionPage
            rows={postRows}
            loading={postLoading}
            actor={actor}
            team={team}
            photoTemplates={photoTemplates}
            onBack={() => setActivePage('rundown')}
            onOpen={setSelectedId}
            onRun={runAction}
            onPatchRow={patchRow}
          />
        ) : activePage === 'production' ? (
          <ProductionPage
            rows={productionRows}
            loading={productionLoading}
            actor={actor}
            orgId={org ? org.id : null}
            team={team}
            photoTemplates={photoTemplates}
            onBack={() => setActivePage('rundown')}
            onOpen={setSelectedId}
            onRun={runAction}
            onPatchRow={patchRow}
            notify={notify}
            onMakeContent={(prefill, extra, onDone, allowedTypes) => { setNewFrom({ prefill, extra, onDone, allowedTypes }); setShowNew(true); }}
          />
        ) : (
        <>
        {/* Collapsible bar above the Rundown on screens < 1536px */}
        {canSeeTodayPanel && !isWide && (
          <div className="mb-6 2xl:hidden">
            <TodayPanel
              actor={actor}
              team={team}
              onOpenContentId={handleOpenContentUid}
              collapsible
              defaultCollapsed={typeof window !== 'undefined' ? window.innerWidth < 768 : true}
            />
          </div>
        )}

        <div className={canSeeTodayPanel ? '2xl:flex 2xl:items-start 2xl:gap-6' : ''}>
          <div className="flex-1 min-w-0">
            <div className="mb-4 relative flex flex-col items-center">
          <h1 className="text-[22px] font-semibold tracking-tight text-white text-center">RUNDOWN</h1>
          <RundownClock />
          <div className="w-full flex justify-end mt-2 md:mt-0 md:absolute md:right-0 md:top-1/2 md:-translate-y-1/2">
          <span className="text-[13px] text-zinc-500">
            {visible.length} item{visible.length === 1 ? '' : 's'} · {formatRangeLabel(range)}
          </span>
        </div>
        </div>

        <div className="mb-3 hidden items-center gap-2 md:flex">
          <button
            type="button"
            className={`${pcView === 'list' ? btnPrimary : btnGhost} min-h-[40px]`}
            onClick={() => changePcView('list')}
            aria-pressed={pcView === 'list'}
          >
            List view
          </button>
          <button
            type="button"
            className={`${pcView === 'cards' ? btnPrimary : btnGhost} min-h-[40px]`}
            onClick={() => changePcView('cards')}
            aria-pressed={pcView === 'cards'}
          >
            Card view
          </button>
          {(() => {
            if (pcView !== 'list' || channelFilter !== 'all') return null;
            const headers = tableItems.filter((x) => x.type === 'header');
            if (headers.length === 0) return null;
            const allCollapsed = headers.every((x) => collapsedChannels[x.name]);
            return (
              <button
                type="button"
                className={`${btnGhost} min-h-[40px]`}
                onClick={() => {
                  if (allCollapsed) {
                    setCollapsedChannels({});
                  } else {
                    setCollapsedChannels(Object.fromEntries(tableItems.filter((x) => x.type === 'header').map((x) => [x.name, true])));
                  }
                }}
              >
                {allCollapsed ? 'Expand all channels' : 'Collapse all channels'}
              </button>
            );
          })()}
        </div>

        {pcView === 'list' ? (
          <div className="hidden md:block overflow-x-auto rounded-2xl border border-white/[0.08] bg-panel">
            <table className="w-full table-fixed min-w-[1070px] text-left text-[13px]">
              <thead>
                <tr className="border-b border-white/[0.06] text-[11px] uppercase tracking-wider text-zinc-500">
                  <th className="w-[140px] px-2 py-2 font-medium">Time</th>
                  <th className="min-w-[320px] px-3 py-2 font-medium">Slug Name</th>
                  <th className="w-[290px] px-3 py-2 font-medium">Staff Assignment</th>
                  <th className="w-[320px] px-3 py-2 font-medium">Action</th>
                </tr>
              </thead>
              <tbody>
                {(() => {
                  let altNo = 0;
                  return phoneItems.map((item, i) => {
                    if (item.type === 'header') {
                      altNo = 0;
                      return (
                        <tr key={item.key}>
                          <td colSpan={4} className="px-3 py-1.5">
                            <button
                              type="button"
                              aria-expanded={!collapsedChannels[item.name]}
                              onClick={() => setCollapsedChannels((c) => ({ ...c, [item.name]: !c[item.name] }))}
                              className="chan-band flex min-h-[34px] max-[1439px]:min-h-[30px] w-full items-center gap-2.5 rounded-lg px-3.5 text-left"
                            >
                              <svg className="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5} aria-hidden="true">
                                {collapsedChannels[item.name] ? (
                                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                                ) : (
                                  <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                                )}
                              </svg>
                              <span className="text-[14px] font-semibold flex-1 truncate">{item.name}</span>
                              {item.pinnedCount > 0 ? (
                                <span className="rounded-full bg-red-500/20 text-red-300 border border-red-500/30 px-2 py-0.5 text-[11px] font-bold">
                                  {item.pinnedCount} to answer
                                </span>
                              ) : null}
                              <span className="chan-band-count rounded-full px-2.5 py-0.5 text-[12px] font-bold tabular-nums">{item.count}</span>
                            </button>
                          </td>
                        </tr>
                      );
                    }
                    altNo += 1;
                    const r = item.row;
                    const isPinned = pinnedIds.has(r.id);
                    const isOpenPinned = openCardIds.has(r.id);
                    const checkState = isPinned ? publishCheckState(r, nowTick) : null;
                    const canAnswer = checkState ? canAnswerPublishCheckNow(actor, r, nowTick) : false;
                    const flash = checkState === 'unanswered' && !!r.publisher && r.publisher === actor.full_name;
                    const showDate = (isPinned && pinnedDateFlag(r)) || isOpenPinned;
                    const timeIso = (isPinned || isOpenPinned) ? r.scheduled_publish_time : rowTimeIn(r, range.start, addDays(range.end, 1));
                    const openDays = isOpenPinned ? cardOpenDays(r, nowTick) : null;
                    return (
                      <tr
                        key={item.key}
                        onClick={() => setSelectedId(r.id)}
                        style={{ animationDelay: `${Math.min(i, 12) * 30}ms` }}
                        className={`row-in cursor-pointer border-b border-white/[0.14] transition last:border-0 hover:bg-white/[0.04]${altNo % 2 === 0 ? ' rd-alt' : ''}`}
                      >
                        <td className="w-[140px] px-2 py-1 border-r border-white/5 tabular-nums text-zinc-300 align-top">
                          <div className="font-medium text-white">{formatTime(timeIso)}</div>
                          {(showDate || !sameDay(range.start, range.end)) ? <div className="text-[11px] text-zinc-500">{formatDay(timeIso)}</div> : null}
                          <div className="mt-1 flex flex-col items-start gap-0.5">
                            <StatusBadge compact type={r.content_type} status={r.status} removed={isRemovedPublished(r)} flash={flash} />
                            {checkState === 'unanswered' ? (
                              <span className="text-[10.5px] font-medium text-red-400">Waiting for answer</span>
                            ) : checkState === 'waiting_manager' ? (
                              <span className="text-[10.5px] font-medium text-amber-400">Waiting for Manager</span>
                            ) : null}
                          </div>
                        </td>
                        <td className="max-w-[360px] px-3 py-1 border-r border-white/5 relative align-top">
                          <div className={`absolute inset-y-0 left-0 w-1 ${STATUS_META[r.status]?.dot || "bg-zinc-500"}`} />
                          <div className="pl-3 flex flex-col gap-0.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <TypeBox type={r.content_type} />
                              <IdBox uid={r.content_uid} />
                              <OpenTag days={openDays} />
                            </div>
                            <div className="flex items-center gap-1.5">
                              <div
                                title={rundownHeadline(r, range.start, addDays(range.end, 1)).text || ''}
                                className="uppercase text-[15px] max-[1439px]:text-[14px] font-bold tracking-wide text-white px-1 -ml-1 break-words line-clamp-2 w-full min-w-[150px]"
                              >
                                {rundownHeadline(r, range.start, addDays(range.end, 1)).text || 'NO SLUG...'}
                              </div>
                              {r.is_script_locked && typeHasScript(r.content_type) ? <LockIcon message="Script locked" className="h-4 w-4 shrink-0 text-white" /> : null}
                            </div>
                            <div><AdBadge ads={adsByContent[String(r.id)] || []} /></div>
                            <ShortNote r={r} range={range} />
                          </div>
                        </td>
                        <td className="w-[290px] px-3 py-1 border-r border-white/5 align-top">
                          <StaffCell dense layout="tiles" r={r} team={team} actor={actor} patchRow={patchRow} notify={notify} />
                        </td>
                        <td className="w-[320px] px-3 py-1 align-top">
                          <div className="flex flex-wrap items-center gap-2 max-[1439px]:gap-1.5 max-[1439px]:[&_button]:!text-[10px] max-[1439px]:[&_button]:!px-2 max-[1439px]:[&_button]:!py-0.5">
                            {checkState && canAnswer ? (
                              <button
                                type="button"
                                className="inline-flex items-center justify-center rounded-full bg-white px-3 py-1 text-[12px] font-semibold text-black transition hover:bg-zinc-200 active:scale-[0.98]"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setPublishCheckFor(r.id);
                                }}
                              >
                                {checkState === 'waiting_manager' ? 'Decide' : 'Answer'}
                              </button>
                            ) : null}
                            <ActionButtons compact actions={getActions(r, actor, { photoTemplates })} onRun={(a) => runAction(r, a)} />
                          </div>
                        </td>
                      </tr>
                    );
                  });
                })()}
              </tbody>
            </table>
            {rundownRows.length === 0 ? (
              <div className="px-6 py-16 text-center">
                <div className="text-[15px] font-medium text-zinc-300">Nothing scheduled</div>
                <p className="mt-1 text-[13px] text-zinc-600">Pick another date or add new content.</p>
              </div>
            ) : null}
          </div>
        ) : null}

        {pcView === 'cards' ? (
          rundownRows.length === 0 ? (
            <div className="hidden md:block rounded-2xl border border-white/[0.08] bg-panel px-6 py-16 text-center">
              <div className="text-[15px] font-medium text-zinc-300">Nothing scheduled</div>
              <p className="mt-1 text-[13px] text-zinc-600">Pick another date or add new content.</p>
            </div>
          ) : (
            <div className="hidden md:grid grid-cols-2 gap-4 lg:grid-cols-3 2xl:grid-cols-4">
              {pcCardRows.map((r) => {
                const isPinned = pinnedIds.has(r.id);
                const isOpenPinned = openCardIds.has(r.id);
                const checkState = isPinned ? publishCheckState(r, nowTick) : null;
                const canAnswer = checkState ? canAnswerPublishCheckNow(actor, r, nowTick) : false;
                const flash = checkState === 'unanswered' && !!r.publisher && r.publisher === actor.full_name;
                const showDate = (isPinned && pinnedDateFlag(r)) || isOpenPinned;
                const openDays = isOpenPinned ? cardOpenDays(r, nowTick) : null;
                return (
                  <PhoneCard
                    key={r.id}
                    r={r}
                    range={range}
                    team={team}
                    actor={actor}
                    patchRow={patchRow}
                    notify={notify}
                    onOpen={setSelectedId}
                    onRun={runAction}
                    channelLabel={r.channel || 'No channel'}
                    ads={adsByContent[String(r.id)] || []}
                    checkState={checkState}
                    flash={flash}
                    canAnswer={canAnswer}
                    onAnswerCheck={(row) => setPublishCheckFor(row.id)}
                    showDate={showDate}
                    photoTemplates={photoTemplates}
                    openDays={openDays}
                  />
                );
              })}
            </div>
          )
        ) : null}

        {/* Mobile View for Rundown */}
        <div className="md:hidden mb-8">
          {rundownRows.length === 0 ? (
            <div className="px-6 py-16 text-center rounded-2xl border border-white/[0.08] bg-panel">
              <div className="text-[15px] font-medium text-zinc-300">Nothing scheduled</div>
              <p className="mt-1 text-[13px] text-zinc-600">Pick another date or add new content.</p>
            </div>
          ) : (
            <>
              <div className="mb-3 flex items-center gap-2">
                <button
                  type="button"
                  className={`${phoneView === 'list' ? btnPrimary : btnGhost} min-h-[40px]`}
                  onClick={() => changePhoneView('list')}
                  aria-pressed={phoneView === 'list'}
                >
                  List
                </button>
                <button
                  type="button"
                  className={`${phoneView === 'cards' ? btnPrimary : btnGhost} min-h-[40px]`}
                  onClick={() => changePhoneView('cards')}
                  aria-pressed={phoneView === 'cards'}
                >
                  Cards
                </button>
              </div>

              <div className="flex flex-col gap-3">
                {phoneGroups.map((group, gIdx) => {
                  const isCollapsed = group.header ? !!collapsedChannels[group.header.name] : false;
                  return (
                    <div key={group.header ? group.header.key : `group-${gIdx}`} className="flex flex-col">
                      {group.header ? (
                        <button
                          type="button"
                          aria-expanded={!isCollapsed}
                          onClick={() => setCollapsedChannels((c) => ({ ...c, [group.header.name]: !c[group.header.name] }))}
                          className={`chan-band mb-0 flex min-h-[48px] w-full items-center gap-2.5 ${phoneView === 'list' && !isCollapsed ? 'rounded-t-xl' : 'rounded-xl'} px-3.5 text-left`}
                        >
                          <svg className="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5} aria-hidden="true">
                            {isCollapsed ? (
                              <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                            ) : (
                              <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                            )}
                          </svg>
                          <span className="text-[15px] font-bold flex-1 truncate">{group.header.name}</span>
                          {group.header.pinnedCount > 0 ? (
                            <span className="rounded-full bg-red-500/20 text-red-300 border border-red-500/30 px-2 py-0.5 text-[11px] font-bold">
                              {group.header.pinnedCount} to answer
                            </span>
                          ) : null}
                          <span className="chan-band-count rounded-full px-2.5 py-0.5 text-[13px] font-bold">{group.header.count}</span>
                        </button>
                      ) : null}

                      {!isCollapsed && group.rows.length > 0 ? (
                        phoneView === 'list' ? (
                          <div className={`${group.header ? 'rounded-b-xl border-t-0' : 'rounded-xl'} border border-white/[0.14] bg-panel overflow-hidden`}>
                            {group.rows.map((r, idx) => {
                              const isPinned = pinnedIds.has(r.id);
                              const isOpenPinned = openCardIds.has(r.id);
                              const checkState = isPinned ? publishCheckState(r, nowTick) : null;
                              const canAnswer = checkState ? canAnswerPublishCheckNow(actor, r, nowTick) : false;
                              const flash = checkState === 'unanswered' && !!r.publisher && r.publisher === actor.full_name;
                              const showDate = (isPinned && pinnedDateFlag(r)) || isOpenPinned;
                              const openDays = isOpenPinned ? cardOpenDays(r, nowTick) : null;
                              if (expandedId === r.id) {
                                return (
                                  <div key={r.id} className="my-2 mx-2">
                                    <PhoneCard
                                      r={r}
                                      range={range}
                                      team={team}
                                      actor={actor}
                                      patchRow={patchRow}
                                      notify={notify}
                                      onOpen={setSelectedId}
                                      onRun={runAction}
                                      onCollapse={() => setExpandedId(null)}
                                      ads={adsByContent[String(r.id)] || []}
                                      checkState={checkState}
                                      flash={flash}
                                      canAnswer={canAnswer}
                                      onAnswerCheck={(row) => setPublishCheckFor(row.id)}
                                      showDate={showDate}
                                      photoTemplates={photoTemplates}
                                      openDays={openDays}
                                    />
                                  </div>
                                );
                              }
                              return (
                                <PhoneRow
                                  key={r.id}
                                  r={r}
                                  range={range}
                                  alt={idx % 2 === 1}
                                  onToggle={() => setExpandedId(r.id)}
                                  ads={adsByContent[String(r.id)] || []}
                                  checkState={checkState}
                                  flash={flash}
                                  showDate={showDate}
                                  openDays={openDays}
                                />
                              );
                            })}
                          </div>
                        ) : (
                          <div className={`flex flex-col gap-3.5 ${group.header ? 'mt-3' : ''}`}>
                            {group.rows.map((r) => {
                              const isPinned = pinnedIds.has(r.id);
                              const isOpenPinned = openCardIds.has(r.id);
                              const checkState = isPinned ? publishCheckState(r, nowTick) : null;
                              const canAnswer = checkState ? canAnswerPublishCheckNow(actor, r, nowTick) : false;
                              const flash = checkState === 'unanswered' && !!r.publisher && r.publisher === actor.full_name;
                              const showDate = (isPinned && pinnedDateFlag(r)) || isOpenPinned;
                              const openDays = isOpenPinned ? cardOpenDays(r, nowTick) : null;
                              return (
                                <PhoneCard
                                  key={r.id}
                                  r={r}
                                  range={range}
                                  team={team}
                                  actor={actor}
                                  patchRow={patchRow}
                                  notify={notify}
                                  onOpen={setSelectedId}
                                  onRun={runAction}
                                  ads={adsByContent[String(r.id)] || []}
                                  checkState={checkState}
                                  flash={flash}
                                  canAnswer={canAnswer}
                                  onAnswerCheck={(row) => setPublishCheckFor(row.id)}
                                  showDate={showDate}
                                  photoTemplates={photoTemplates}
                                  openDays={openDays}
                                />
                              );
                            })}
                          </div>
                        )
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
        <section className="mt-10">
          <div className="mb-4 relative flex flex-col items-center">
            <h2 className="text-[22px] font-semibold tracking-tight text-white text-center">PARKING ZONE</h2>
            <div className="w-full flex justify-end mt-2 md:mt-0 md:absolute md:right-0 md:top-1/2 md:-translate-y-1/2">
            <div className="flex items-center gap-3">
              <button className={`${btnGhost} !py-1 !px-3 !text-[12px] ${bin.length === 0 ? 'opacity-60' : ''}`} onClick={() => setShowBin(true)} title="Dropped content that is missing a channel, slug, or date and time. Managers and the Owner can restore it.">
                Bin ({bin.length})
              </button>
              <span className="text-[13px] text-zinc-500">
                {parked.length} item{parked.length === 1 ? '' : 's'}
              </span>
            </div>
          </div>
          </div>
          <p className="mb-3 text-center text-[12px] leading-snug text-zinc-500">
            Content that cannot be on the rundown yet - it is On Hold, or still missing a channel, slug, or publish date and time. Set a new publish time to move it back to the rundown.
          </p>
          <div className="hidden md:block overflow-x-auto rounded-2xl border border-white/[0.08] bg-panel">
            <table className="w-full min-w-[1080px] text-left text-[13px]">
              <thead>
                <tr className="border-b border-white/[0.06] text-[11px] uppercase tracking-wider text-zinc-500">
                  {['Why', 'Content Type', 'Slug Name', 'Channel', 'Staff Assignment', 'Status', 'New publish time'].map((h) => (
                    <th key={h} className="px-4 py-2 font-medium">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {parked.map((r) => (
                  <tr key={r.id} onClick={() => setSelectedId(r.id)} className="cursor-pointer border-b border-white/[0.14] transition last:border-0 hover:bg-white/[0.04]">
                    <td className="max-w-[220px] px-4 py-2">
                      {r.status === 'On Hold' ? (
                          <>
                            <span className="inline-flex items-center rounded-full bg-yellow-500/15 px-2 py-0.5 text-[11px] font-medium text-yellow-300 ring-1 ring-inset ring-yellow-400/25" title="Paused on purpose. Managers and the Owner can resume it with a new publish time.">On hold</span>
                            {r.hold_reason ? <div className="mt-1 truncate text-[12px] text-zinc-500">{r.hold_reason}</div> : null}
                            {!isComplete(r) && <div className="mt-1 truncate text-[12px] text-zinc-500">Missing: {missingFields(r).join(', ')}</div>}
                          </>
                        ) : (
                          <>
                            <span className="inline-flex items-center rounded-full bg-zinc-500/15 px-2 py-0.5 text-[11px] font-medium text-zinc-300 ring-1 ring-inset ring-zinc-400/25" title="Missing a channel, slug, or publish date and time, so it is not on the rundown yet.">Incomplete</span>
                            <div className="mt-1 truncate text-[12px] text-zinc-500">Missing: {missingFields(r).join(', ')}</div>
                          </>
                        )}
                    </td>
                    <td className="px-3 py-2 border-r border-white/5 relative">
                      <div className={`absolute inset-y-0 left-0 w-1 ${STATUS_META[r.status]?.dot || "bg-zinc-500"}`} />
                      <div className="flex flex-wrap items-center gap-2">
                        <TypeBadge type={r.content_type} />
                        <IdBox uid={r.content_uid} small />
                      </div>
                    </td>
                    <td className="max-w-[300px] px-4 py-2">
                      <span className="block truncate font-mono text-[12px] font-semibold tracking-wide text-white">{r.slug_name || '—'}</span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-2 text-zinc-300">{r.channel || '—'}</td>
                    <td className="whitespace-nowrap px-4 py-2">
                      <StaffCell r={r} team={team} actor={actor} patchRow={patchRow} notify={notify} />
                    </td>
                    <td className="px-4 py-2">
                      <StatusBadge type={r.content_type} status={r.status} removed={isRemovedPublished(r)} />
                    </td>
                    <td className="px-4 py-2">
                      <ScheduleCell row={r} actor={actor} onSchedule={scheduleParked} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {parked.length === 0 ? (
              <div className="px-6 py-10 text-center text-[13px] text-zinc-600">Nothing on hold, and nothing incomplete.</div>
            ) : null}
          </div>
        
          {/* Mobile View for Parked (2-Column) */}
          <div className="md:hidden overflow-hidden rounded-2xl border border-white/[0.08] bg-panel mt-4">
            <table className="w-full text-left text-[13px]">
              <thead>
                <tr className="border-b border-white/[0.06] text-[11px] uppercase tracking-wider text-zinc-500 bg-white/[0.02]">
                  <th className="px-3 py-2 font-medium w-[40%]">Type &amp; Status</th>
                  <th className="px-3 py-2 font-medium w-[60%] text-right">Slug &amp; Schedule</th>
                </tr>
              </thead>
              <tbody>
                 {parked.map((r) => (
                       <tr key={r.id} onClick={() => setSelectedId(r.id)} className="cursor-pointer border-b border-white/[0.14] hover:bg-white/[0.04]">
                          <td className="px-3 py-3 align-top border-r border-white/5 relative w-[40%]">
                             <div className={`absolute inset-y-0 left-0 w-1 ${STATUS_META[r.status]?.dot || "bg-zinc-500"}`} />
                             <div className="flex flex-col gap-2 pl-1">
                                {r.status === 'On Hold' ? (
                                    <>
                                      <span className="inline-flex items-center rounded-sm bg-yellow-500/15 px-1.5 py-0.5 text-[10px] font-medium text-yellow-300 w-fit" title="Paused on purpose. Managers and the Owner can resume it with a new publish time.">On hold</span>
                                      {!isComplete(r) && <div className="text-[10px] text-zinc-500">Missing: {missingFields(r).join(', ')}</div>}
                                    </>
                                  ) : (
                                    <>
                                      <span className="inline-flex items-center rounded-sm bg-zinc-500/15 px-1.5 py-0.5 text-[10px] font-medium text-zinc-300 w-fit" title="Missing a channel, slug, or publish date and time, so it is not on the rundown yet.">Incomplete</span>
                                      <div className="text-[10px] text-zinc-500">Missing: {missingFields(r).join(', ')}</div>
                                    </>
                                  )}
                                <div className="flex flex-wrap items-center gap-2">
                                  <div className="scale-90 origin-left"><TypeBadge type={r.content_type} /></div>
                                  <IdBox uid={r.content_uid} small />
                                </div>
                             </div>
                          </td>
                          <td className="px-3 py-3 align-top w-[60%] relative">
                             <div className="flex flex-col justify-between h-full min-h-[90px]">
                                <div className="flex items-start justify-end gap-1.5 text-right w-full">
                                     {r.is_script_locked && typeHasScript(r.content_type) && <LockIcon message="Script locked" className="h-3.5 w-3.5 text-zinc-500 shrink-0 mt-1" />}
                                     <div className="uppercase text-right text-[16px] font-black text-white p-1 -mr-1 w-full leading-tight truncate">
                                       {r.slug_name || 'ENTER SLUG...'}
                                     </div>
                                  </div>
                                <div className="flex flex-col items-end gap-2 mt-auto pt-2 scale-90 origin-bottom-right" onClick={(e) => e.stopPropagation()}>
                                   <ScheduleCell row={r} actor={actor} onSchedule={scheduleParked} />
                                </div>
                             </div>
                          </td>
                       </tr>
                 ))}
              </tbody>
            </table>
          </div>
        </section>


          </div>

          {/* Right-hand column next to the Rundown on screens >= 1536px */}
          {canSeeTodayPanel && isWide && (
            <aside className="hidden 2xl:block w-[340px] shrink-0 sticky top-20 self-start">
              <TodayPanel
                actor={actor}
                team={team}
                onOpenContentId={handleOpenContentUid}
              />
            </aside>
          )}
        </div>
        </>
        )}
      </main>

      <footer className={`fixed bottom-0 right-0 z-30 border-t border-white/[0.08] bg-black/70 backdrop-blur-xl ${useSidebar ? 'left-0 lg:left-[var(--sbw)]' : 'left-0'}`}>
        <div className="mx-auto flex max-w-[1500px] items-center justify-center px-4 py-1.5 text-center text-[10px] leading-snug text-zinc-500 sm:text-[11px]">
          <span>
            {APP_COPYRIGHT}
            {' \u00B7 '}
            <a href={`mailto:${APP_CONTACT_EMAIL}`} className="underline-offset-2 hover:underline">{APP_CONTACT_EMAIL}</a>
          </span>
        </div>
      </footer>
      {selected ? (
        <Drawer
          row={selected}
          actor={actor}
          team={team}
          channels={channels}
          platforms={platforms}
          onAddPlatform={() => setShowAddPlatform(true)}
          onClose={() => setSelectedId(null)}
          onPatch={patchRow}
          onRun={runAction}
          onDelete={(r) => setDeleteFor(r.id)}
          advertisers={advertisers}
          ads={adsByContent[String(selected.id)] || []}
          onAddAd={(payload) => addContentAd(selected.id, payload)}
          onUpdateAd={updateContentAd}
          onDeleteAd={deleteContentAd}
          onPublishCheck={(r) => setPublishCheckFor(r.id)}
          onTakeOverPublisher={handleTakeOverPublisher}
          locationOptions={locationOptions}
          locationListed={studioLocations.length > 0}
          photoTemplates={photoTemplates}
          fetchScriptMeta={fetchScriptMeta}
        />
      ) : null}
      
        
        {showBackup ? <BackupModal onClose={() => setShowBackup(false)} /> : null}

      <button
        className={`${btnPrimary} fixed bottom-12 sm:bottom-12 right-5 z-40 !h-14 !w-14 !rounded-full !p-0 shadow-2xl shadow-black/50 sm:!w-auto sm:!px-5`}
        onClick={() => setShowNew(true)}
        title="New Content"
        aria-label="New Content"
      >
        <Icon name="plus" className="h-6 w-6 sm:h-4 sm:w-4" />
        <span className="hidden sm:inline">New Content</span>
      </button>
      {canMakeFieldEntry(actor) ? (
        <button
          className={`${btnGhost} fixed bottom-28 sm:bottom-28 right-5 z-40 !rounded-full !px-4 shadow-xl shadow-black/40`}
          onClick={() => setShowFieldEntry(true)}
          title="New field entry: many Uncut and Vox Pop clips at once"
          aria-label="New field entry"
        >
          <Icon name="plus" className="h-4 w-4" />
          <span className="hidden sm:inline">Field entry</span>
        </button>
      ) : null}
      {showFieldEntry ? <FieldEntryModal channels={channels} team={team} actor={actor} orgId={org ? org.id : null} notify={notify} errText={errText} onPatchRows={patchRowsLocal} onClose={() => setShowFieldEntry(false)} onSave={saveFieldEntry} /> : null}
      {showNew ? <NewContentModal channels={channels} team={team} defaultDate={range.start} actor={actor} onClose={() => { setShowNew(false); setNewContentType(''); setNewFrom(null); }} onCreate={createContent} prefill={newFrom ? newFrom.prefill : null} extraFields={newFrom ? newFrom.extra : null} onCreated={newFrom ? newFrom.onDone : null} allowedTypes={newFrom ? newFrom.allowedTypes : null} photoTemplates={photoTemplates} platforms={platforms} onRunAction={runAction} notify={notify} initialType={newContentType} podcasts={podcasts} /> : null}
      {showAddPlatform ? <AddPlatformModal existing={platforms} onClose={() => setShowAddPlatform(false)} onAdd={addPlatform} /> : null}
      {showCardDesk ? (
        <PhotoCardDeskModal
          rows={rows}
          actor={actor}
          team={team}
          channels={channels}
          photoTemplates={photoTemplates}
          onClose={() => setShowCardDesk(false)}
          onOpenContent={(id) => setSelectedId(id)}
          onRun={(row, action) => runAction(row, action)}
          onNewCard={() => {
            setNewContentType('PHOTO CARD');
            setShowNew(true);
          }}
        />
      ) : null}
      {confirmReq ? (
        <ConfirmDialog
          title={confirmReq.title}
          message={confirmReq.message}
          confirmLabel={confirmReq.confirmLabel}
          danger={confirmReq.danger !== false}
          onCancel={() => setConfirmReq(null)}
          onConfirm={() => { const run = confirmReq.onConfirm; setConfirmReq(null); run(); }}
        />
      ) : null}

        {showProfile && me ? (
        <ProfileModal
          member={me}
          authEmail={authUser ? authUser.email : ''}
          onClose={() => setShowProfile(false)}
          onSave={saveProfile}
          onSignOut={onSignOut}
        />
      ) : null}
      {showBin ? (
        <ModalShell wide title="Bin" subtitle="Dropped content that is missing a channel, slug or date and time. Managers and the Owner can restore it." onClose={() => setShowBin(false)}>
          <div className="overflow-x-auto rounded-2xl border border-white/[0.08] bg-panel">
            <table className="w-full text-left text-sm text-zinc-300">
              <thead className="border-b border-white/[0.04] bg-white/[0.02] text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                <tr>
                  <th className="px-4 py-3 font-medium">Slug Name</th>
                  <th className="px-4 py-3 font-medium">Channel</th>
                  <th className="px-4 py-3 font-medium">Missing</th>
                  <th className="px-4 py-3 font-medium">Drop reason</th>
                  <th className="px-4 py-3 font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.04]">
                {bin.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="px-4 py-8 text-center text-[13px] text-zinc-500 bg-deep">Bin is empty.</td>
                  </tr>
                ) : bin.map((r) => {
                  const restore = getActions(r, actor, { photoTemplates }).find((a) => a.id === 'restore');
                  return (
                    <tr key={r.id} onClick={() => { setShowBin(false); setSelectedId(r.id); }} className="cursor-pointer transition hover:bg-white/[0.04] border-b border-white/[0.04] last:border-0">
                      <td className="px-4 py-3 font-medium text-white max-w-[300px] truncate">{r.slug_name || r.title || '-'}</td>
                      <td className="px-4 py-3 text-zinc-400 max-w-[200px] truncate">{r.channel || '-'}</td>
                      <td className="px-4 py-3 text-zinc-400 max-w-[200px] truncate">{missingFields(r).join(', ')}</td>
                      <td className="px-4 py-3 text-zinc-400 max-w-[250px] truncate">{r.drop_reason || '-'}</td>
                      <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                        {restore && (
                          <button
                            disabled={!restore.allowed}
                            title={restore.allowed ? 'Restore as Draft' : restore.why}
                            onClick={() => runAction(r, restore)}
                            className={`${btnPrimary} !px-3 !py-1.5 !text-[12px]`}
                          >
                            Restore
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </ModalShell>
      ) : null}
      {deleteFor && deleteRow ? (
        <DeleteModal row={deleteRow} onClose={() => setDeleteFor(null)} onConfirm={deleteContent} />
      ) : null}
        {reasonFor && reasonRow ? (
          <ReasonModal
            title={
              reasonFor.action.id === 'drop' && reasonRow.status === 'Published'
                ? 'Drop published content?'
                : reasonFor.action.id === 'correct_card'
                ? 'Request correction'
                : reasonFor.action.label
            }
            subtitle={
              reasonFor.action.id === 'drop' && reasonRow.status === 'Published'
                ? 'This was already published. It stays on the rundown, shown in grey as Published, later removed, and the reason you write is saved in the Activity log.'
                : undefined
            }
            confirmLabel={
              reasonFor.action.id === 'drop' && reasonRow.status === 'Published'
                ? 'Drop it'
                : reasonFor.action.id === 'correct_card'
                ? 'Request correction'
                : 'Confirm'
            }
            danger={reasonFor.action.id === 'drop' && reasonRow.status === 'Published'}
            label={reasonFor.action.id === 'correct_card' ? 'What needs to be fixed' : 'Reason / note'}
            placeholder={reasonFor.action.id === 'correct_card' ? 'What should the designer fix?' : undefined}
            onClose={() => setReasonFor(null)}
            onConfirm={(reason) => {
              const { action } = reasonFor;
              setReasonFor(null);
              transition(reasonRow, action, reason);
            }}
          />
        ) : null}
      {publishFor && publishRow ? (
        <PublishTimeModal
          row={publishRow}
          defaultIso={wentLiveDefault(publishRow, new Date().toISOString())}
          platforms={platforms}
          onClose={() => setPublishFor(null)}
          onConfirm={(iso, extra) => {
            const { action } = publishFor;
            setPublishFor(null);
            transition(publishRow, action, '', { wentLiveAt: iso, ...(extra || {}) });
          }}
        />
      ) : null}

      {publishCheckFor && publishCheckRow ? (
        <PublishCheckModal
          row={publishCheckRow}
          actor={actor}
          onClose={() => setPublishCheckFor(null)}
          onYes={() => {
            setPublishCheckFor(null);
            const actions = getActions(publishCheckRow, actor, { photoTemplates });
            const pub = actions.find((a) => a.id === 'publish');
            if (pub && pub.allowed && !pub.blocked) {
              runAction(publishCheckRow, pub);
            } else {
              notify(pub && pub.blocked ? pub.blocked : 'You cannot publish this content', 'error');
            }
          }}
          onNewTime={async (iso, reason) => {
            const oldStamp = publishCheckRow.scheduled_publish_time ? formatStamp(publishCheckRow.scheduled_publish_time) : 'None';
            const newStamp = formatStamp(iso);
            const prevAudit = Array.isArray(publishCheckRow.audit_log) ? publishCheckRow.audit_log : [];
            const ok = await patchRow(publishCheckRow.id, {
              scheduled_publish_time: iso,
              audit_log: [
                ...prevAudit,
                {
                  kind: 'change',
                  field: 'Scheduled time',
                  from: oldStamp,
                  to: newStamp,
                  actor: actor.full_name,
                  role: actor.role,
                  time: new Date().toISOString(),
                  note: reason.trim(),
                },
              ],
            });
            if (ok) {
              notify('Publish time changed', 'success');
              setPublishCheckFor(null);
              return true;
            }
            return false;
          }}
          onAskManager={async (reason) => {
            const ok = await patchRow(publishCheckRow.id, {
              publish_help_at: new Date().toISOString(),
              publish_help_note: reason.trim(),
            });
            if (ok) {
              notify('Managers have been asked to decide', 'success');
              setPublishCheckFor(null);
              return true;
            }
            return false;
          }}
        />
      ) : null}

      {toast ? (
        <div className="toast-in fixed bottom-6 left-1/2 z-[80]">
          <div
            className={`rounded-full border px-4 py-2.5 text-[13px] font-medium shadow-2xl backdrop-blur-xl ${
              toast.tone === 'error' ? 'border-red-500/30 bg-red-950/70 text-red-200' : toast.tone === 'success' ? 'border-emerald-500/30 bg-emerald-950/70 text-emerald-200' : 'border-white/10 bg-black/70 text-zinc-200'
            }`}
          >
            {toast.msg}
          </div>
        </div>
      ) : null}
    </div>
  );
}



function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Enter your email and password');
      return;
    }
    setBusy(true);
    const { error: err } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setBusy(false);
    if (err) setError(err.message === 'Invalid login credentials' ? 'Wrong email or password. Ask your Owner or a Manager if you have not received your login yet.' : err.message);
  };

  return (
    <FullScreenCard title="Sign in">
      <form onSubmit={submit} className="space-y-4">
        <Field label="Email">
          <input type="email" autoComplete="email" autoFocus className={inputBase} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@company.com" />
        </Field>
        <Field label="Password">
          <input type="password" autoComplete="current-password" className={inputBase} value={password} onChange={(e) => setPassword(e.target.value)} />
        </Field>
        {error ? <p className="rounded-xl border border-red-500/20 bg-red-500/10 px-3 py-2 text-[13px] text-red-300">{error}</p> : null}
        <button type="submit" disabled={busy} className={`${btnPrimary} w-full py-3`}>
          {busy ? 'Signing in…' : 'Sign in'}
        </button>
      </form>
      <p className="mt-5 text-[12px] leading-relaxed text-zinc-600">Your login is created by your Owner or a Manager. Forgot your password? Ask them to reset it.</p>
        <p className="mt-6 text-center text-[10px] text-zinc-600/50">{APP_CREDIT}</p>
      </FullScreenCard>
  );
}

function NotificationBell({ memberId, onOpenContent }) {
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);
  
  const [soundOn, setSoundOn] = useState(true);
  const soundEnabledRef = useRef(true);
  const [testBlocked, setTestBlocked] = useState(false);
  const blockedTimerRef = useRef(null);

  useEffect(() => {
    setSoundOn(isSoundEnabled());
  }, []);

  useEffect(() => {
    soundEnabledRef.current = soundOn;
  }, [soundOn]);

  useEffect(() => {
    return () => {
      if (blockedTimerRef.current) clearTimeout(blockedTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (isFeatureEnabled('notif_sound')) unlockAudio();
  }, []);

  const load = useCallback(async () => {
    if (!supabase || !memberId) return;
    const { data, error } = await supabase.from('notifications').select('*').eq('member_id', memberId).order('created_at', { ascending: false }).limit(30);
    if (!error && data) setItems(data);
  }, [memberId]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!supabase || !memberId) return undefined;
    const ch = supabase
      .channel(`notifications-${memberId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'notifications', filter: `member_id=eq.${memberId}` }, (payload) => {
        if (payload.eventType === 'INSERT' && isFeatureEnabled('notif_sound') && soundEnabledRef.current) {
          playChime();
        }
        load();
      })
      .subscribe((status, err) => {
        console.warn('[wavedesk-realtime] notifications channel status:', status, err || '');
      });
    return () => {
      supabase.removeChannel(ch);
    };
  }, [memberId, load]);

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [open]);

  const unread = items.filter((n) => !n.read).length;

  const markRead = async (id) => {
    setItems((list) => list.map((n) => (n.id === id ? { ...n, read: true } : n)));
    await supabase.from('notifications').update({ read: true }).eq('id', id);
  };
  const markAll = async () => {
    setItems((list) => list.map((n) => ({ ...n, read: true })));
    await supabase.from('notifications').update({ read: true }).eq('member_id', memberId).eq('read', false);
  };

  const handleToggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    soundEnabledRef.current = next;
    setSoundEnabled(next);
  };

  const handleTestSound = async () => {
    const ok = await testChime();
    if (!ok) {
      setTestBlocked(true);
      if (blockedTimerRef.current) clearTimeout(blockedTimerRef.current);
      blockedTimerRef.current = setTimeout(() => {
        setTestBlocked(false);
      }, 4000);
    } else {
      setTestBlocked(false);
      if (blockedTimerRef.current) clearTimeout(blockedTimerRef.current);
    }
  };

  if (!memberId) return null;
  return (
    <div ref={wrapRef} className="flex items-center gap-1 sm:relative">
      <button onClick={() => setOpen((o) => !o)} className={`${btnGhost} relative !px-3`} aria-label="Notifications">
        <span className="relative inline-flex items-center justify-center">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4" aria-hidden="true">
            <path d="M6 9a6 6 0 0 1 12 0c0 5 2 6 2 7H4c0-1 2-2 2-7zM10 20a2 2 0 0 0 4 0" />
          </svg>
          {!soundOn ? (
            <span className="absolute -bottom-1 -right-1.5 flex items-center justify-center text-zinc-400" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-[10px] w-[10px]">
                <path d="M11 5L6 9H2v6h4l5 4V5zM22 2L2 22" />
              </svg>
            </span>
          ) : null}
        </span>
        {unread > 0 ? (
          <span className="absolute -right-1 -top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">{unread > 9 ? '9+' : unread}</span>
        ) : null}
      </button>
      {open ? (
        <div className="absolute inset-x-3 top-full z-50 mt-1 overflow-hidden sm:inset-x-auto sm:right-0 sm:mt-2 sm:w-[380px] rounded-2xl border border-white/[0.1] bg-panel/95 shadow-2xl shadow-black/70 backdrop-blur-2xl">
          <div className="flex items-center justify-between border-b border-white/[0.06] px-4 py-2">
            <span className="text-[14px] font-semibold text-white">Notifications</span>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={handleToggleSound}
                aria-label="Turn notification sound off/on"
                title="Turn notification sound off/on"
                className="inline-flex items-center justify-center rounded p-1 text-zinc-400 hover:text-zinc-200 transition"
              >
                {soundOn ? (
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5" aria-hidden="true">
                    <path d="M11 5L6 9H2v6h4l5 4V5zM15.54 8.46a5 5 0 0 1 0 7.07M19.07 4.93a10 10 0 0 1 0 14.14" />
                  </svg>
                ) : (
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5" aria-hidden="true">
                    <path d="M11 5L6 9H2v6h4l5 4V5zM22 2L2 22" />
                  </svg>
                )}
              </button>
              <button disabled={unread === 0} onClick={markAll} className="text-[12px] text-sky-400 hover:text-sky-300 disabled:text-zinc-600">
                Mark all read
              </button>
            </div>
          </div>
          <div className="flex items-center justify-between border-b border-white/[0.06] px-4 py-1.5 min-h-[30px]">
            <button
              type="button"
              onClick={handleTestSound}
              className="text-[12px] text-sky-400 hover:text-sky-300"
            >
              Test sound
            </button>
            {testBlocked ? (
              <span className="ml-2 text-[11px] text-zinc-400 text-right leading-tight">
                Your browser blocked the sound. Click anywhere on the page and try again.
              </span>
            ) : null}
          </div>
          <div className="max-h-[420px] overflow-y-auto">
            {items.length === 0 ? <p className="px-4 py-10 text-center text-[13px] text-zinc-600">You are all caught up.</p> : null}
            {items.map((n) => (
              <button
                key={n.id}
                onClick={() => {
                  markRead(n.id);
                  setOpen(false);
                  if (n.content_id) onOpenContent(n.content_id);
                }}
                className={`flex w-full items-start gap-3 border-b border-white/[0.04] px-4 py-2 text-left transition last:border-0 hover:bg-white/[0.05] ${n.read ? '' : 'bg-sky-500/[0.06]'}`}
              >
                <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${n.read ? 'bg-transparent' : 'bg-sky-400'}`} />
                <span className="min-w-0">
                  <span className={`block text-[13px] leading-snug ${n.read ? 'text-zinc-400' : 'text-zinc-100'}`}>{n.message}</span>
                  <span className="mt-0.5 block text-[11px] text-zinc-600">{formatStamp(n.created_at)}</span>
                </span>
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}

/* Auth gate: shows the login screen until someone is signed in. */
export default function Page() {
  const [session, setSession] = useState(undefined);

  useEffect(() => {
    if (isFeatureEnabled('script_drafts') && typeof window !== 'undefined') {
      purgeOldDrafts(window.localStorage);
    }
  }, []);

  useEffect(() => {
    if (!supabase) {
      setSession(null);
      return undefined;
    }
    supabase.auth.getSession().then(({ data }) => setSession(data.session || null));
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => setSession(s || null));
    return () => sub.subscription.unsubscribe();
  }, []);

  if (!supabase) return <NewsroomApp authUser={null} onSignOut={() => {}} />;
  if (session === undefined) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-black text-[14px] text-zinc-500">
        <span className="live-dot mr-2 h-2 w-2 rounded-full bg-sky-400" /> Loading…
      </div>
    );
  }
  if (!session) return <LoginScreen />;
  return <NewsroomApp key={session.user.id} authUser={session.user} onSignOut={() => supabase.auth.signOut()} />;
}
