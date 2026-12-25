'use client';

import React, { useState, useMemo, useEffect, useCallback } from 'react';
import {
  isManager,
  getActions,
  canTickFilesDelivered,
  canFixFilesProblem,
  canAssignPublisher,
  FILES_DELIVERED_STATUSES,
  formatTime,
  formatDay,
  normalizeRow,
  todayDhaka,
  addDaysYmd,
  STATUS_META,
} from '../../lib/core';
import { stepsFor } from '../../lib/tabSteps';
import { buildBoard, boardRange, canManageShoots, contentPrefillFromEntry, shotAt } from '../../lib/productionBoard';
import { formatShootDuration } from '../../lib/production';
import { fetchProductionRange, fetchContentScript } from '../../services/contentService';
import { fetchShootEntries, createShootEntry, updateShootEntry, deleteShootEntry } from '../../services/shootEntryService';
import { PRODUCTION_LABELS } from '../../utils/constants';
import { isFeatureEnabled } from '../../utils/features';
import { scriptToPlainText } from '../../utils/scriptRich';
import { Icon } from './Icons';
import { episodeTag } from '../../lib/podcasts';
import { CrewToTellBox } from './CrewNoticeCard';
import { TypeBadge, IdBox } from './Badges';
import { TabSteps } from './TabSteps';
import { Teleprompter } from './Teleprompter';
import { ShootEntryForm } from './ShootEntryForm';
import { ProductionReportPage } from './ProductionReportPage';
import { btnPrimary, btnGhost, Avatar, PersonName } from './Shared';

export function PageHeader({ title, subtitle, backLabel, onBack, right }) {
  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onBack}
          className={`${btnGhost} !px-3 !py-1.5 !text-[12px] shrink-0`}
        >
          <Icon name="chevronLeft" className="h-3.5 w-3.5" />
          <span>{backLabel}</span>
        </button>
        <div className="min-w-0">
          <h1 className="truncate text-[20px] font-bold tracking-tight text-white">{title}</h1>
          {subtitle ? <p className="text-[12px] text-zinc-500">{subtitle}</p> : null}
        </div>
      </div>
      {right ? <div className="flex items-center gap-2 shrink-0">{right}</div> : null}
    </div>
  );
}

export function StatCard({ label, count, dotClass }) {
  return (
    <div className="rounded-2xl border border-white/[0.08] bg-panel/80 p-4">
      <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
        {dotClass ? <span className={`h-2 w-2 shrink-0 rounded-full ${dotClass}`} /> : null}
        <span className="truncate">{label}</span>
      </div>
      <div className="mt-2 text-[26px] font-bold tabular-nums tracking-tight text-white">
        {count}
      </div>
    </div>
  );
}

export function FilterChip({ active, label, count, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12px] font-medium transition whitespace-nowrap ${
        active
          ? 'border-white bg-white text-black font-semibold shadow-sm'
          : 'border-white/[0.1] bg-white/[0.04] text-zinc-300 hover:bg-white/[0.08] hover:text-white'
      }`}
    >
      <span>{label}</span>
      {typeof count === 'number' ? (
        <span
          className={`rounded-full px-1.5 py-0.2 text-[10.5px] font-bold tabular-nums ${
            active ? 'bg-black/15 text-black' : 'bg-white/[0.08] text-zinc-400'
          }`}
        >
          {count}
        </span>
      ) : null}
    </button>
  );
}

export function SectionHeader({ title, count, dotClass, badgeClass }) {
  return (
    <div className="mb-3 flex items-center justify-between border-b border-white/[0.06] pb-3">
      <div className="flex items-center gap-2">
        {dotClass ? <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${dotClass}`} /> : null}
        <h2 className="text-[14px] font-bold uppercase tracking-wider text-white">{title}</h2>
      </div>
      <span
        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold tabular-nums ${
          badgeClass || 'bg-white/[0.08] text-zinc-300'
        }`}
      >
        {count}
      </span>
    </div>
  );
}

const L = PRODUCTION_LABELS;
const B = PRODUCTION_LABELS.board;

const GROUP_DOT = { today: 'bg-sky-400', older: 'bg-orange-400', future: 'bg-violet-400', notime: 'bg-zinc-400' };

const STATE_CHIP = {
  waiting: { label: 'Waiting', cls: 'bg-red-500/15 text-red-300' },
  shooting: { label: 'Shooting now', cls: 'bg-red-500/25 text-red-200' },
  reshoot: { label: 'Re-shoot', cls: 'bg-orange-500/15 text-orange-300' },
  shot: { label: 'Shot', cls: 'bg-emerald-500/15 text-emerald-300' },
  files: { label: 'Files pending', cls: 'bg-amber-500/15 text-amber-300' },
  problem: { label: 'File problem', cls: 'bg-rose-500/20 text-rose-300' },
};

/* "Tue 22 Dec 2026" for a YYYY-MM-DD. */
function dayTitle(ymd) {
  const d = new Date(`${ymd}T12:00:00+06:00`);
  if (Number.isNaN(d.getTime())) return ymd;
  return new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Dhaka', weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' }).format(d);
}

function rangeTitle(range) {
  return range.start === range.end ? dayTitle(range.start) : `${dayTitle(range.start)} – ${dayTitle(range.end)}`;
}

function PersonCell({ name, team }) {
  const member = name ? (team || []).find((m) => m.full_name === name) : null;
  if (!name) return <span className="text-[11.5px] italic text-zinc-600">—</span>;
  return (
    <span className="inline-flex min-w-0 items-center gap-1.5 text-[12px] text-zinc-200">
      <Avatar member={member} name={name} size="h-5 w-5" text="text-[9px]" />
      <span className="truncate"><PersonName name={name} team={team} hideDesignation /></span>
    </span>
  );
}

/* The title block of a row: channel, type, id, slug, place. Same for a content and for a shoot entry. */
function ShootTitle({ item }) {
  const row = item.row;
  return (
    <div className="flex flex-col gap-0.5">
      <div className="flex flex-wrap items-center gap-2">
        {item.source === 'content' ? (
          <>
            <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">{item.channel || 'No channel'}</span>
            <TypeBadge type={item.typeLabel} />
            {row.content_uid ? <IdBox uid={row.content_uid} small /> : null}
          </>
        ) : (
          <>
            <span className="rounded-md bg-fuchsia-500/20 px-1.5 py-0.5 text-[11px] font-bold text-fuchsia-300">{item.typeLabel}</span>
            <span className="text-[11px] text-zinc-500">{B.entryTag}</span>
          </>
        )}
      </div>
      <div title={item.title} className="line-clamp-2 break-words text-[15px] font-bold uppercase tracking-wide text-white max-[1439px]:text-[14px]">
        {item.title}
        {row && episodeTag(row) ? <span className="ml-2 align-middle rounded-md bg-indigo-500/20 px-1.5 py-0.5 text-[11px] font-bold tracking-normal text-indigo-300">{episodeTag(row)}</span> : null}
      </div>
      {item.location ? <div className="text-[11.5px] text-zinc-400"><span className="text-zinc-600">at </span>{item.location}</div> : null}
      {item.source === 'entry' && item.entry.note ? <div className="line-clamp-2 text-[11.5px] text-zinc-500">{item.entry.note}</div> : null}
    </div>
  );
}

function TimeCell({ item }) {
  const duration = formatShootDuration(item.startedAt, item.finishedAt);
  return (
    <div className="tabular-nums">
      {item.plannedAt ? (
        <>
          <div className="font-medium text-white">
            {formatTime(item.plannedAt)}
            {item.plannedEndAt ? <span className="text-zinc-400"> – {formatTime(item.plannedEndAt)}</span> : null}
          </div>
          <div className="text-[11px] text-zinc-500">{formatDay(item.plannedAt)}</div>
        </>
      ) : (
        <div className="text-[12px] text-zinc-500">No time set</div>
      )}
      {item.startedAt ? (
        <div className="mt-1 text-[11px] text-emerald-300/90">
          Actual {formatTime(item.startedAt)}{item.finishedAt ? ` – ${formatTime(item.finishedAt)}` : ''}{duration ? ` · ${duration}` : ''}
        </div>
      ) : null}
    </div>
  );
}

const pill = 'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition active:scale-[0.98]';
const pillReady = `${pill} border-sky-400/50 bg-sky-500/20 text-sky-100 hover:bg-sky-500/30`;
const pillGhost = `${pill} border-white/[0.14] bg-white/[0.05] text-zinc-200 hover:bg-white/[0.1]`;

/* The 5 buttons of the Drawer's Production tab, inside the row (N203): Production ready?, Start shoot, Play script, Finish shoot, Files delivered. */
function ContentSteps({ row, actor, photoTemplates, onRun, onPatchRow, onPlay, state }) {
  const actions = useMemo(() => getActions(row, actor, { photoTemplates }), [row, actor, photoTemplates]);
  const steps = useMemo(() => stepsFor('production', row), [row]);
  const filesReason = row.files_delivered_at
    ? 'Done'
    : !canTickFilesDelivered(actor, row)
    ? 'Only the crew (Camera Operator, Data Wrangler, Producer, Production Manager) or a Manager can tick this'
    : !(FILES_DELIVERED_STATUSES.includes(row.status) || (row.content_type === 'UNCUT' && row.status === 'Draft'))
    ? 'Available from Shooting onwards'
    : '';
  const stepHandlers = {
    files: { enabled: !filesReason, reason: filesReason, run: () => onPatchRow(row.id, { files_delivered_at: new Date().toISOString() }) },
  };
  const toolHandlers = {
    play: { enabled: isFeatureEnabled('teleprompter'), reason: 'The teleprompter is switched off', run: () => onPlay(row) },
  };
  const showFixed = state === 'problem' && canFixFilesProblem(actor, row);
  const showBack = state === 'reshoot' ? actions.find((a) => a.id === 'back_to_shoot' && a.allowed && !a.blocked) : null;
  return (
    <div className="flex flex-col items-start gap-1.5">
      <TabSteps compact tab="production" steps={steps} actions={actions} onRun={(a) => onRun(row, a)} toolHandlers={toolHandlers} stepHandlers={stepHandlers} />
      {showBack || showFixed ? (
        <div className="flex flex-wrap gap-1.5">
          {showBack ? <button type="button" className={pillReady} onClick={() => onRun(row, showBack)}>{showBack.label}</button> : null}
          {showFixed ? <button type="button" className={pillReady} onClick={() => onPatchRow(row.id, { files_problem_at: null })}>{L.markFixedBtn}</button> : null}
        </div>
      ) : null}
    </div>
  );
}

/* Buttons of a shoot entry: Start / Finish / Cancel / Edit, and "Make content" when it was shot. */
function EntrySteps({ item, canManage, canMake, onEntryAction, onMake }) {
  const e = item.entry;
  if (!canManage) return <span className="text-[11.5px] text-zinc-600">—</span>;
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {e.status === 'planned' ? <button type="button" className={pillReady} onClick={() => onEntryAction(e, 'start')}>{B.startShoot}</button> : null}
      {e.status === 'shooting' ? <button type="button" className={pillReady} onClick={() => onEntryAction(e, 'finish')}>{B.finishShoot}</button> : null}
      {e.status === 'shot' && canMake && !e.converted_content_id ? <button type="button" className={pillReady} onClick={() => onMake(e)}>{B.makeContent}</button> : null}
      {e.status === 'shot' && e.converted_content_id ? <span className="text-[11px] font-semibold text-emerald-300">{B.contentMade}</span> : null}
      {e.status !== 'shot' ? <button type="button" className={pillGhost} onClick={() => onEntryAction(e, 'cancel')}>{B.cancelShoot}</button> : null}
      <button type="button" className={pillGhost} onClick={() => onEntryAction(e, 'edit')}>{B.edit}</button>
    </div>
  );
}

function StateChip({ state }) {
  const chip = STATE_CHIP[state];
  if (!chip) return null;
  return <span className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${chip.cls}`}>{chip.label}</span>;
}

function SectionBar({ title, subtitle, count, dotClass }) {
  return (
    <div className="flex items-center gap-2.5 px-1 pb-2">
      <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${dotClass}`} />
      <h2 className="text-[14px] font-bold uppercase tracking-wider text-white">{title}</h2>
      <span className="rounded-full bg-white/[0.08] px-2.5 py-0.5 text-[11px] font-bold tabular-nums text-zinc-300">{count}</span>
      {subtitle ? <span className="truncate text-[12px] text-zinc-500">{subtitle}</span> : null}
    </div>
  );
}

export function ProductionPage({
  rows = [],
  loading = false,
  actor,
  team = [],
  photoTemplates = [],
  orgId = null,
  onBack,
  onOpen,
  onRun,
  onPatchRow,
  notify,
  onMakeContent,
}) {
  const today = todayDhaka();
  const [preset, setPreset] = useState('today');
  const [custom, setCustom] = useState({ start: today, end: today });
  const [rangeRows, setRangeRows] = useState([]);
  const [entries, setEntries] = useState([]);
  const [tick, setTick] = useState(0);
  const [onlyMine, setOnlyMine] = useState(() => !canAssignPublisher(actor));
  const [channel, setChannel] = useState('all');
  const [prompter, setPrompter] = useState(null);
  const [entryForm, setEntryForm] = useState(null);
  const [showReport, setShowReport] = useState(false);
  const canManage = canManageShoots(actor);
  const canMake = canAssignPublisher(actor);
  const say = useCallback((m, kind) => { if (notify) notify(m, kind); }, [notify]);

  useEffect(() => {
    setOnlyMine(!canAssignPublisher(actor));
  }, [actor?.id, actor?.role]);

  const range = useMemo(() => boardRange(preset, today, custom, addDaysYmd), [preset, custom, today]);
  const rangeOk = !!range.start && !!range.end && range.start <= range.end;

  /* What was shot in the chosen days comes from the database; the live rows of the page are laid over them. */
  useEffect(() => {
    if (!rangeOk) return undefined;
    let cancelled = false;
    (async () => {
      const [res, ent] = await Promise.all([fetchProductionRange(orgId, range.start, range.end), fetchShootEntries(orgId, range.start)]);
      if (cancelled) return;
      setRangeRows(res.error || res.demo ? [] : (res.data || []).map(normalizeRow));
      if (!ent.error) setEntries(ent.data || []);
    })();
    return () => {
      cancelled = true;
    };
  }, [orgId, range.start, range.end, rangeOk, tick]);

  const merged = useMemo(() => {
    const byId = new Map();
    rangeRows.forEach((r) => byId.set(r.id, r));
    (rows || []).forEach((r) => byId.set(r.id, r));
    return Array.from(byId.values());
  }, [rangeRows, rows]);

  const board = useMemo(
    () => buildBoard(merged, entries, { range: rangeOk ? range : { start: today, end: today }, today, actor, team, onlyMine, channel }),
    [merged, entries, range, rangeOk, today, actor, team, onlyMine, channel]
  );

  useEffect(() => {
    if (channel !== 'all' && !board.channelCounts.some((c) => c.name === channel)) setChannel('all');
  }, [channel, board.channelCounts]);

  const refreshSoon = useCallback(() => {
    setTimeout(() => setTick((t) => t + 1), 1200);
  }, []);

  const handlePatch = async (id, patch) => {
    if (!onPatchRow) return;
    try {
      await onPatchRow(id, patch);
    } finally {
      refreshSoon();
    }
  };
  const handleRun = (row, action) => {
    if (onRun) onRun(row, action);
    refreshSoon();
  };

  /* Play script: the page rows do not carry the script, so it is read when the button is pressed. */
  const handlePlay = async (row) => {
    if (typeof document !== 'undefined') {
      const docEl = document.documentElement;
      if (docEl.requestFullscreen) docEl.requestFullscreen().catch(() => {});
      else if (docEl.webkitRequestFullscreen) docEl.webkitRequestFullscreen();
    }
    const { data, error } = await fetchContentScript(row.id);
    const text = scriptToPlainText(data || '');
    if (error || !text.trim()) {
      if (typeof document !== 'undefined' && document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => {});
      say(error ? 'Could not load the script' : B.noPlay, 'error');
      return;
    }
    setPrompter(text);
  };

  /* Shoot entries */
  const replaceEntry = (saved) => setEntries((list) => [...list.filter((x) => x.id !== saved.id), saved]);
  const saveEntry = async (fields, existing) => {
    const res = existing ? await updateShootEntry(existing.id, fields) : await createShootEntry(orgId, fields);
    if (res.error) {
      say(`Could not save: ${res.error.message || 'error'}`, 'error');
      return false;
    }
    replaceEntry(res.data);
    say(existing ? 'Shoot entry saved' : 'Shoot entry added', 'success');
    return true;
  };
  const removeEntry = async (entry) => {
    const res = await deleteShootEntry(entry.id);
    if (res.error) {
      say(`Could not delete: ${res.error.message || 'error'}`, 'error');
      return false;
    }
    setEntries((list) => list.filter((x) => x.id !== entry.id));
    say('Shoot entry deleted', 'success');
    return true;
  };
  const handleEntryAction = async (entry, what) => {
    if (what === 'edit') {
      setEntryForm(entry);
      return;
    }
    const now = new Date().toISOString();
    const patch =
      what === 'start' ? { status: 'shooting', started_at: now }
      : what === 'finish' ? { status: 'shot', started_at: entry.started_at || now, finished_at: now }
      : { status: 'cancelled' };
    const res = await updateShootEntry(entry.id, patch);
    if (res.error) {
      say(`Could not update: ${res.error.message || 'error'}`, 'error');
      return;
    }
    replaceEntry(res.data);
  };
  /* "Make content": opens New Content with the title, presenter, place, time and crew of the entry; the entry then remembers the content. */
  const handleMake = (entry) => {
    if (!onMakeContent) return;
    const pre = contentPrefillFromEntry(entry, team);
    const extra = {};
    ['shoot_location', 'shoot_planned_at', 'shoot_planned_end_at', 'camera_operator', 'producer', 'production_manager'].forEach((k) => {
      if (pre[k]) extra[k] = pre[k];
    });
    onMakeContent(pre, extra, async (saved) => {
      const res = await updateShootEntry(entry.id, { converted_content_id: String(saved.id) });
      if (!res.error) replaceEntry(res.data);
    });
  };

  const empty = loading && rows.length === 0 && rangeRows.length === 0 && entries.length === 0;
  const isToday = preset === 'today';
  const logTitle = isToday ? B.log.titleToday : B.log.title;

  const stepsFor_ = (item, state) =>
    item.source === 'content' ? (
      <ContentSteps row={item.row} actor={actor} photoTemplates={photoTemplates} onRun={handleRun} onPatchRow={handlePatch} onPlay={handlePlay} state={state} />
    ) : (
      <EntrySteps item={item} canManage={canManage} canMake={canMake} onEntryAction={handleEntryAction} onMake={handleMake} />
    );
  const openItem = (item) => { if (item.source === 'content' && onOpen) onOpen(item.id); };

  /* "To shoot" and "Files follow-up" share one table */
  const renderActionTable = (list, { grouped }) => {
    let lastGroup = '';
    return (
      <div className="hidden overflow-x-auto rounded-2xl border border-white/[0.08] bg-panel md:block">
        <table className="w-full min-w-[980px] table-fixed text-left text-[13px]">
          <thead>
            <tr className="border-b border-white/[0.06] text-[11px] uppercase tracking-wider text-zinc-500">
              <th className="w-[150px] px-3 py-2 font-medium">{B.cols.time}</th>
              <th className="px-3 py-2 font-medium">{B.cols.shoot}</th>
              <th className="w-[190px] px-3 py-2 font-medium">{B.cols.crew}</th>
              <th className="w-[330px] px-3 py-2 font-medium">{B.cols.steps}</th>
            </tr>
          </thead>
          <tbody>
            {list.map((item, idx) => {
              const header = grouped && item.group !== lastGroup;
              lastGroup = item.group;
              return (
                <React.Fragment key={item.key}>
                  {header ? (
                    <tr>
                      <td colSpan={4} className="bg-white/[0.03] px-3 py-1.5">
                        <span className="inline-flex items-center gap-2 text-[12px] font-semibold text-zinc-200">
                          <span className={`h-2 w-2 rounded-full ${GROUP_DOT[item.group]}`} />
                          {B.groups[item.group]}
                          <span className="text-zinc-500">· {list.filter((x) => x.group === item.group).length}</span>
                        </span>
                      </td>
                    </tr>
                  ) : null}
                  <tr
                    onClick={() => openItem(item)}
                    className={`border-b border-white/[0.14] transition last:border-0 hover:bg-white/[0.04] ${item.source === 'content' ? 'cursor-pointer' : ''}${idx % 2 === 1 ? ' rd-alt' : ''}`}
                  >
                    <td className="border-r border-white/5 px-3 py-2 align-top">
                      <TimeCell item={item} />
                      <div className="mt-1.5"><StateChip state={item.state} /></div>
                    </td>
                    <td className="relative border-r border-white/5 px-3 py-2 align-top">
                      {item.source === 'content' ? <div className={`absolute inset-y-0 left-0 w-1 ${STATUS_META[item.row.status]?.dot || 'bg-zinc-500'}`} /> : null}
                      <div className="pl-2"><ShootTitle item={item} /></div>
                    </td>
                    <td className="border-r border-white/5 px-3 py-2 align-top">
                      <div className="flex flex-col gap-1">
                        <PersonCell name={item.crew.presenter} team={team} />
                        <PersonCell name={item.source === 'content' ? item.row.camera_operator : (team.find((m) => m.id === item.entry.camera_operator_id) || {}).full_name} team={team} />
                        <PersonCell name={item.crew.producer} team={team} />
                      </div>
                    </td>
                    <td className="px-3 py-2 align-top" onClick={(e) => e.stopPropagation()}>{stepsFor_(item, item.state)}</td>
                  </tr>
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    );
  };

  const renderCards = (list, { grouped }) => (
    <div className="space-y-3 md:hidden">
      {list.map((item) => (
        <div
          key={item.key}
          onClick={() => openItem(item)}
          className="rounded-2xl border border-white/[0.08] bg-panel p-3.5"
        >
          <div className="mb-2 flex items-start justify-between gap-2">
            <ShootTitle item={item} />
            <StateChip state={item.state} />
          </div>
          <div className="mb-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] text-zinc-400">
            <span>{item.plannedAt ? `${formatDay(item.plannedAt)} ${formatTime(item.plannedAt)}` : 'No time set'}</span>
            {grouped ? <span className="text-zinc-500">· {B.groups[item.group]}</span> : null}
          </div>
          <div className="mb-2 flex flex-wrap gap-x-4 gap-y-1">
            <PersonCell name={item.crew.presenter} team={team} />
            <PersonCell name={item.crew.producer} team={team} />
          </div>
          <div onClick={(e) => e.stopPropagation()}>{stepsFor_(item, item.state)}</div>
        </div>
      ))}
    </div>
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title={L.pageTitle}
        subtitle={L.pageSubtitle}
        backLabel={L.backToRundown}
        onBack={onBack}
        right={canManage ? (
          <button type="button" className={`${btnPrimary} !px-3.5 !py-1.5 !text-[12px]`} onClick={() => setEntryForm('new')}>
            <Icon name="plus" className="h-3.5 w-3.5" />
            <span>{B.addEntry}</span>
          </button>
        ) : null}
      />

      {/* Time range of the production log */}
      <div className="flex flex-wrap items-center gap-2">
        {B.presets.map((p) => (
          <FilterChip key={p.id} active={preset === p.id} label={p.label} onClick={() => setPreset(p.id)} />
        ))}
        {preset === 'custom' ? (
          <span className="flex items-center gap-2 text-[12px] text-zinc-400">
            <input type="date" value={custom.start} max={custom.end} onChange={(e) => e.target.value && setCustom((c) => ({ ...c, start: e.target.value }))} className="rounded-xl border border-white/[0.1] bg-white/[0.04] px-2.5 py-1 text-[12px] text-white [color-scheme:dark]" />
            <span>to</span>
            <input type="date" value={custom.end} min={custom.start} onChange={(e) => e.target.value && setCustom((c) => ({ ...c, end: e.target.value }))} className="rounded-xl border border-white/[0.1] bg-white/[0.04] px-2.5 py-1 text-[12px] text-white [color-scheme:dark]" />
          </span>
        ) : null}
        <span className="ml-1 text-[14px] font-bold text-white">{rangeTitle(rangeOk ? range : { start: today, end: today })}</span>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label={B.stats.toShoot} count={board.counts.toShoot} dotClass="bg-red-400" />
        <StatCard label={B.stats.shootingNow} count={board.counts.shootingNow} dotClass="bg-orange-400" />
        <StatCard label={B.stats.shot} count={board.counts.log} dotClass="bg-emerald-400" />
        <StatCard label={B.stats.followup} count={board.counts.followup} dotClass="bg-amber-400" />
      </div>

      <CrewToTellBox rows={rows} actor={actor} team={team} onOpen={onOpen} />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-2 overflow-x-auto pb-1">
          <FilterChip active={channel === 'all'} label={L.allChannels} count={board.totalBeforeChannel} onClick={() => setChannel('all')} />
          {board.channelCounts.map((c) => (
            <FilterChip key={c.name} active={channel === c.name} label={c.name} count={c.count} onClick={() => setChannel(c.name)} />
          ))}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <FilterChip active={onlyMine} label={L.onlyMine} onClick={() => setOnlyMine((v) => !v)} />
        </div>
      </div>

      {empty ? (
        <div className="rounded-2xl border border-white/[0.08] bg-panel/80 px-6 py-14 text-center text-[13px] text-zinc-500">{L.loading}</div>
      ) : (
        <>
          {/* 1. To shoot: today first, then older days, then the future */}
          <section>
            <SectionBar title={B.toShoot.title} count={board.toShoot.length} dotClass="bg-red-400" />
            {board.toShoot.length === 0 ? (
              <p className="rounded-2xl border border-white/[0.08] bg-panel/80 px-6 py-8 text-center text-[13px] text-zinc-500">{B.toShoot.empty}</p>
            ) : (
              <>
                {renderActionTable(board.toShoot, { grouped: true })}
                {renderCards(board.toShoot, { grouped: true })}
              </>
            )}
          </section>

          {/* 2. Production log: what was shot in the range, numbered */}
          <section>
            <SectionBar title={logTitle} subtitle={rangeTitle(rangeOk ? range : { start: today, end: today })} count={board.log.length} dotClass="bg-emerald-400" />
            {board.typeCounts.length > 0 ? (
              <div className="mb-2 flex flex-wrap items-center gap-1.5">
                {board.typeCounts.map((t) => (
                  <span key={t.label} className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.1] bg-white/[0.04] px-2.5 py-1 text-[11.5px] font-semibold text-zinc-200">
                    {t.label}
                    <span className="rounded-full bg-white/[0.1] px-1.5 text-[11px] tabular-nums text-white">{t.count}</span>
                  </span>
                ))}
              </div>
            ) : null}
            {board.log.length === 0 ? (
              <p className="rounded-2xl border border-white/[0.08] bg-panel/80 px-6 py-8 text-center text-[13px] text-zinc-500">{B.log.empty}</p>
            ) : (
              <>
                <div className="hidden overflow-x-auto rounded-2xl border border-white/[0.08] bg-panel md:block">
                  <table className="w-full min-w-[1180px] table-fixed text-left text-[13px]">
                    <thead>
                      <tr className="border-b border-white/[0.06] text-[11px] uppercase tracking-wider text-zinc-500">
                        <th className="w-[56px] px-3 py-2 font-medium">{B.cols.no}</th>
                        <th className="w-[130px] px-3 py-2 font-medium">{B.cols.time}</th>
                        <th className="w-[120px] px-3 py-2 font-medium">{B.cols.type}</th>
                        <th className="px-3 py-2 font-medium">{B.cols.shoot}</th>
                        <th className="w-[130px] px-3 py-2 font-medium">{B.cols.productionManager}</th>
                        <th className="w-[130px] px-3 py-2 font-medium">{B.cols.producer}</th>
                        <th className="w-[130px] px-3 py-2 font-medium">{B.cols.writer}</th>
                        <th className="w-[130px] px-3 py-2 font-medium">{B.cols.presenter}</th>
                        <th className="w-[170px] px-3 py-2 font-medium">{B.cols.files}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {board.log.map((item, idx) => (
                        <tr key={item.key} onClick={() => openItem(item)} className={`border-b border-white/[0.14] transition last:border-0 hover:bg-white/[0.04] ${item.source === 'content' ? 'cursor-pointer' : ''}${idx % 2 === 1 ? ' rd-alt' : ''}`}>
                          <td className="border-r border-white/5 px-3 py-2 align-top text-[14px] font-bold tabular-nums text-white">{item.no}</td>
                          <td className="border-r border-white/5 px-3 py-2 align-top text-[12px] tabular-nums text-zinc-300">
                            <div className="font-medium text-white">{formatTime(shotAt(item))}</div>
                            <div className="text-[11px] text-zinc-500">{formatDay(shotAt(item))}</div>
                          </td>
                          <td className="border-r border-white/5 px-3 py-2 align-top">
                            {item.source === 'content' ? <TypeBadge type={item.typeLabel} /> : <span className="rounded-md bg-fuchsia-500/20 px-1.5 py-0.5 text-[11px] font-bold text-fuchsia-300">{item.typeLabel}</span>}
                          </td>
                          <td className="border-r border-white/5 px-3 py-2 align-top"><ShootTitle item={item} /></td>
                          <td className="border-r border-white/5 px-3 py-2 align-top"><PersonCell name={item.crew.production_manager} team={team} /></td>
                          <td className="border-r border-white/5 px-3 py-2 align-top"><PersonCell name={item.crew.producer} team={team} /></td>
                          <td className="border-r border-white/5 px-3 py-2 align-top"><PersonCell name={item.crew.writer} team={team} /></td>
                          <td className="border-r border-white/5 px-3 py-2 align-top"><PersonCell name={item.crew.presenter} team={team} /></td>
                          <td className="px-3 py-2 align-top" onClick={(e) => e.stopPropagation()}>
                            <div className="flex flex-col items-start gap-1.5">
                              <StateChip state={item.state} />
                              {item.source === 'content' && item.state === 'files' && canTickFilesDelivered(actor, item.row) && FILES_DELIVERED_STATUSES.includes(item.row.status) ? (
                                <button type="button" className={pillReady} onClick={() => handlePatch(item.id, { files_delivered_at: new Date().toISOString() })}>{L.filesDeliveredBtn}</button>
                              ) : null}
                              {item.source === 'content' && item.state === 'problem' && canFixFilesProblem(actor, item.row) ? (
                                <button type="button" className={pillReady} onClick={() => handlePatch(item.id, { files_problem_at: null })}>{L.markFixedBtn}</button>
                              ) : null}
                              {item.source === 'entry' ? stepsFor_(item, 'shot') : null}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="space-y-3 md:hidden">
                  {board.log.map((item) => (
                    <div key={item.key} onClick={() => openItem(item)} className="rounded-2xl border border-white/[0.08] bg-panel p-3.5">
                      <div className="mb-2 flex items-start justify-between gap-2">
                        <div className="flex min-w-0 items-start gap-2.5">
                          <span className="text-[16px] font-bold tabular-nums text-white">{item.no}.</span>
                          <ShootTitle item={item} />
                        </div>
                        <StateChip state={item.state} />
                      </div>
                      <div className="mb-1 grid grid-cols-2 gap-x-3 gap-y-1 text-[11.5px]">
                        <div><span className="text-zinc-500">{B.cols.productionManager}: </span><PersonCell name={item.crew.production_manager} team={team} /></div>
                        <div><span className="text-zinc-500">{B.cols.producer}: </span><PersonCell name={item.crew.producer} team={team} /></div>
                        <div><span className="text-zinc-500">{B.cols.writer}: </span><PersonCell name={item.crew.writer} team={team} /></div>
                        <div><span className="text-zinc-500">{B.cols.presenter}: </span><PersonCell name={item.crew.presenter} team={team} /></div>
                      </div>
                      {item.source === 'entry' ? <div onClick={(e) => e.stopPropagation()}>{stepsFor_(item, 'shot')}</div> : null}
                    </div>
                  ))}
                </div>
              </>
            )}
          </section>

          {/* 3. Files follow-up: shot before the range, files still to come */}
          {board.followup.length > 0 ? (
            <section>
              <SectionBar title={B.followup.title} subtitle={B.followup.subtitle} count={board.followup.length} dotClass="bg-amber-400" />
              {renderActionTable(board.followup, { grouped: false })}
              {renderCards(board.followup, { grouped: false })}
            </section>
          ) : null}
        </>
      )}

      {/* Daily Production Report (the same report is also in Reports) */}
      {canManage ? (
        <section className="rounded-2xl border border-white/[0.08] bg-panel/60 p-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-[14px] font-bold uppercase tracking-wider text-white">{B.report.title}</h2>
            <button type="button" className={`${btnGhost} !px-3 !py-1.5 !text-[12px]`} aria-expanded={showReport} onClick={() => setShowReport((v) => !v)}>
              {showReport ? B.report.close : B.report.open}
            </button>
          </div>
          {showReport ? <div className="mt-4"><ProductionReportPage /></div> : null}
        </section>
      ) : null}

      {entryForm ? (
        <ShootEntryForm
          entry={entryForm === 'new' ? null : entryForm}
          team={team}
          onClose={() => setEntryForm(null)}
          onSave={(fields) => saveEntry(fields, entryForm === 'new' ? null : entryForm)}
          onDelete={isManager(actor) && entryForm !== 'new' ? removeEntry : null}
        />
      ) : null}
      {prompter ? <Teleprompter text={prompter} onClose={() => setPrompter(null)} /> : null}
    </div>
  );
}
