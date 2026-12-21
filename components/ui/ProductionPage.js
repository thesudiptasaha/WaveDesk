'use client';

import React, { useState, useMemo, useEffect, useCallback } from 'react';
import {
  isManager,
  getActions,
  isRemovedPublished,
  canTickFilesDelivered,
  canFixFilesProblem,
  FILES_DELIVERED_STATUSES,
  formatTime,
  formatDay,
  formatStamp,
  normalizeRow,
  todayDhaka,
  addDaysYmd,
  STATUS_META,
} from '../../lib/core';
import { formatShootDuration, plannedShootText } from '../../lib/production';
import { buildDayTable, shootStatus } from '../../lib/productionTable';
import { fetchProductionDay } from '../../services/contentService';
import { PRODUCTION_LABELS } from '../../utils/constants';
import { Icon } from './Icons';
import { episodeTag } from '../../lib/podcasts';
import { CrewToTellBox } from './CrewNoticeCard';
import { StatusBadge, TypeBadge, IdBox } from './Badges';
import { btnPrimary, btnGhost, Avatar, PersonName, ActionButtons } from './Shared';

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

function CrewSlot({ label, name, team }) {
  const member = name ? (team || []).find((m) => m.full_name === name) : null;
  return (
    <div className="inline-flex items-center gap-1.5 text-[11.5px] text-zinc-300">
      <span className="text-zinc-500">{label}:</span>
      {name ? (
        <span className="inline-flex items-center gap-1.5">
          <Avatar member={member} name={name} size="h-5 w-5" text="text-[9px]" />
          <PersonName name={name} team={team} hideDesignation />
        </span>
      ) : (
        <span className="italic text-zinc-600">Unassigned</span>
      )}
    </div>
  );
}

function ProductionRowCard({
  row,
  sectionKey,
  actor,
  team,
  photoTemplates,
  onOpen,
  onRun,
  onPatchRow,
  busyId,
}) {
  const actions = useMemo(() => {
    const all = getActions(row, actor, { photoTemplates });
    if (sectionKey === 'waiting') return all.filter((a) => a.id === 'start_shoot');
    if (sectionKey === 'shooting') return all.filter((a) => a.id === 'finish_shoot');
    if (sectionKey === 'reshoot') return all.filter((a) => a.id === 'back_to_shoot');
    return [];
  }, [row, actor, photoTemplates, sectionKey]);

  const showCameraMissing = sectionKey === 'waiting' && !String(row.camera_operator || '').trim();
  const showFilesDeliveredBtn =
    sectionKey === 'filesPending' &&
    canTickFilesDelivered(actor, row) &&
    FILES_DELIVERED_STATUSES.includes(row.status);
  const showMarkFixedBtn = sectionKey === 'problems' && canFixFilesProblem(actor, row);
  const durationText = formatShootDuration(row.shoot_started_at, row.shoot_finished_at);
  const isBusy = busyId === `${sectionKey}:${row.id}`;

  return (
    <div
      onClick={() => onOpen && onOpen(row.id)}
      className="group relative cursor-pointer rounded-2xl border border-white/[0.08] bg-panel p-3.5 transition hover:border-white/[0.22] hover:bg-white/[0.03]"
    >
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
              {row.channel || 'No channel'}
            </span>
            <TypeBadge type={row.content_type} />
            {row.content_uid ? <IdBox uid={row.content_uid} small /> : null}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <StatusBadge compact status={row.status} removed={isRemovedPublished(row)} />
          </div>
        </div>

        <div className="text-[15px] font-bold uppercase tracking-wide text-white transition group-hover:text-sky-300 line-clamp-2 break-words">
          {row.slug_name || row.title || 'UNTITLED'}
          {episodeTag(row) ? <span className="ml-2 align-middle rounded-md bg-indigo-500/20 px-1.5 py-0.5 text-[11px] font-bold tracking-normal text-indigo-300">{episodeTag(row)}</span> : null}
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11.5px] text-zinc-400">
          {row.shoot_location ? (
            <span className="inline-flex items-center gap-1 text-zinc-300">
              <span className="text-zinc-500">Location:</span>
              <span className="font-medium">{row.shoot_location}</span>
            </span>
          ) : null}

          {sectionKey === 'waiting' && row.shoot_planned_at ? (
            <span className="font-medium text-sky-300">
              <span className="text-zinc-500">Planned shoot: </span>
              {plannedShootText(row, formatStamp, formatTime)}
            </span>
          ) : null}

          {sectionKey === 'waiting' && row.scheduled_publish_time ? (
            <span>
              <span className="text-zinc-500">Scheduled publish: </span>
              <span className="text-zinc-300">{formatStamp(row.scheduled_publish_time)}</span>
            </span>
          ) : null}

          {sectionKey === 'shooting' && row.shoot_started_at ? (
            <span>
              <span className="text-zinc-500">Started: </span>
              <span className="text-zinc-300">{formatTime(row.shoot_started_at)}</span>
            </span>
          ) : null}

          {sectionKey === 'shotToday' ? (
            <>
              {row.shoot_started_at ? (
                <span>
                  <span className="text-zinc-500">Start: </span>
                  <span className="text-zinc-300">{formatTime(row.shoot_started_at)}</span>
                </span>
              ) : null}
              {row.shoot_finished_at ? (
                <span>
                  <span className="text-zinc-500">Finish: </span>
                  <span className="text-zinc-300">{formatTime(row.shoot_finished_at)}</span>
                </span>
              ) : null}
              {durationText ? (
                <span>
                  <span className="text-zinc-500">Duration: </span>
                  <span className="font-medium text-white">{durationText}</span>
                </span>
              ) : null}
            </>
          ) : null}

          {sectionKey === 'filesPending' && row.shoot_started_at ? (
            <span>
              <span className="text-zinc-500">Shot: </span>
              <span className="text-zinc-300">{formatStamp(row.shoot_started_at)}</span>
            </span>
          ) : null}
        </div>

        {showCameraMissing ? (
          <div className="inline-flex w-fit items-center gap-1.5 rounded-lg border border-red-500/30 bg-red-500/10 px-2.5 py-1 text-[11.5px] font-medium text-red-300">
            <span>{PRODUCTION_LABELS.cameraNotSet}</span>
          </div>
        ) : null}

        {sectionKey === 'problems' ? (
          <div className="rounded-xl border border-red-500/25 bg-red-500/[0.08] px-3 py-2 text-[12px] text-red-200">
            <div className="text-[11px] font-semibold text-red-300">
              Reported by {row.files_problem_by || 'Unknown'}
              {row.files_problem_at ? ` · ${formatStamp(row.files_problem_at)}` : ''}
            </div>
            {row.files_problem_note ? (
              <p className="mt-1 whitespace-pre-wrap break-words text-zinc-200">{row.files_problem_note}</p>
            ) : null}
          </div>
        ) : null}

        {sectionKey === 'reshoot' && row.reshoot_reason ? (
          <div className="rounded-xl border border-amber-500/25 bg-amber-500/[0.08] px-3 py-2 text-[12px] text-amber-200">
            <span className="font-semibold text-amber-300">Reason: </span>
            <span className="break-words text-zinc-200">{row.reshoot_reason}</span>
          </div>
        ) : null}

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.05] pt-2">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
            <CrewSlot label="Camera" name={row.camera_operator} team={team} />
            <CrewSlot label="Producer" name={row.producer} team={team} />
            <CrewSlot label="Presenter" name={row.presenter_name} team={team} />
          </div>

          <div className="flex flex-wrap items-center gap-2" onClick={(e) => e.stopPropagation()}>
            {actions.length > 0 ? (
              <ActionButtons compact actions={actions} onRun={(a) => onRun && onRun(row, a)} />
            ) : null}

            {showFilesDeliveredBtn ? (
              <button
                type="button"
                disabled={isBusy}
                onClick={(e) => {
                  e.stopPropagation();
                  if (onPatchRow) {
                    onPatchRow(row.id, { files_delivered_at: new Date().toISOString() }, `${sectionKey}:${row.id}`);
                  }
                }}
                className={`${btnPrimary} !px-2.5 !py-1 !text-[11px]`}
              >
                {isBusy ? 'Saving...' : PRODUCTION_LABELS.filesDeliveredBtn}
              </button>
            ) : null}

            {showMarkFixedBtn ? (
              <button
                type="button"
                disabled={isBusy}
                onClick={(e) => {
                  e.stopPropagation();
                  if (onPatchRow) {
                    onPatchRow(row.id, { files_problem_at: null }, `${sectionKey}:${row.id}`);
                  }
                }}
                className={`${btnPrimary} !px-2.5 !py-1 !text-[11px]`}
              >
                {isBusy ? 'Saving...' : PRODUCTION_LABELS.markFixedBtn}
              </button>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}

const STATUS_CHIP = {
  waiting: { label: 'Waiting', cls: 'bg-red-500/15 text-red-300', section: 'waiting' },
  shooting: { label: 'Shooting', cls: 'bg-red-500/25 text-red-200', section: 'shooting' },
  shot: { label: 'Shot', cls: 'bg-emerald-500/15 text-emerald-300', section: 'shotToday' },
  files: { label: 'Files pending', cls: 'bg-amber-500/15 text-amber-300', section: 'filesPending' },
  problem: { label: 'File problem', cls: 'bg-rose-500/20 text-rose-300', section: 'problems' },
  reshoot: { label: 'Re-shoot', cls: 'bg-orange-500/15 text-orange-300', section: 'reshoot' },
  notready: { label: 'Not ready', cls: 'bg-white/[0.06] text-zinc-400', section: 'shotToday' },
};

const BAND_SPECS = [
  { key: 'notime', dotClass: 'bg-zinc-400' },
  { key: 'overdue', dotClass: 'bg-orange-400' },
  { key: 'followup', dotClass: 'bg-amber-400' },
  { key: 'day', dotClass: 'bg-sky-400' },
];

/* "Tue 22 Dec 2026" for a YYYY-MM-DD. */
function dayTitle(ymd) {
  const d = new Date(`${ymd}T12:00:00+06:00`);
  if (Number.isNaN(d.getTime())) return ymd;
  return new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Dhaka', weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' }).format(d);
}

function CreditCell({ name, team }) {
  const member = name ? (team || []).find((m) => m.full_name === name) : null;
  if (!name) return <span className="text-[11.5px] italic text-zinc-600">Unassigned</span>;
  return (
    <span className="inline-flex min-w-0 items-center gap-1.5 text-[12px] text-zinc-200">
      <Avatar member={member} name={name} size="h-5 w-5" text="text-[9px]" />
      <span className="truncate"><PersonName name={name} team={team} hideDesignation /></span>
    </span>
  );
}

function ProductionTableRow({ row, status, alt, actor, team, photoTemplates, onOpen, onRun, onPatchRow, busyId }) {
  const chip = STATUS_CHIP[status];
  const actions = useMemo(() => {
    const all = getActions(row, actor, { photoTemplates });
    if (status === 'waiting') return all.filter((a) => a.id === 'start_shoot');
    if (status === 'shooting') return all.filter((a) => a.id === 'finish_shoot');
    if (status === 'reshoot') return all.filter((a) => a.id === 'back_to_shoot');
    return [];
  }, [row, actor, photoTemplates, status]);
  const showFiles = status === 'files' && canTickFilesDelivered(actor, row) && FILES_DELIVERED_STATUSES.includes(row.status);
  const showFixed = status === 'problem' && canFixFilesProblem(actor, row);
  const key = `${chip.section}:${row.id}`;
  const isBusy = busyId === key;
  const planned = plannedShootText(row, formatStamp, formatTime);
  const duration = formatShootDuration(row.shoot_started_at, row.shoot_finished_at);

  return (
    <tr
      onClick={() => onOpen && onOpen(row.id)}
      className={`cursor-pointer border-b border-white/[0.14] transition last:border-0 hover:bg-white/[0.04]${alt ? ' rd-alt' : ''}`}
    >
      <td className="w-[150px] border-r border-white/5 px-2 py-1.5 align-top tabular-nums">
        {row.shoot_planned_at ? (
          <>
            <div className="font-medium text-white">{formatTime(row.shoot_planned_at)}{row.shoot_planned_end_at ? <span className="text-zinc-400"> – {formatTime(row.shoot_planned_end_at)}</span> : null}</div>
            <div className="text-[11px] text-zinc-500" title={planned}>{formatDay(row.shoot_planned_at)}</div>
          </>
        ) : (
          <div className="text-[12px] text-zinc-500">No time set</div>
        )}
        {row.shoot_started_at ? (
          <div className="mt-1 text-[11px] text-emerald-300/90">
            Actual {formatTime(row.shoot_started_at)}{row.shoot_finished_at ? ` – ${formatTime(row.shoot_finished_at)}` : ''}{duration ? ` · ${duration}` : ''}
          </div>
        ) : null}
      </td>
      <td className="relative min-w-[240px] max-w-[340px] border-r border-white/5 px-3 py-1.5 align-top">
        <div className={`absolute inset-y-0 left-0 w-1 ${STATUS_META[row.status]?.dot || 'bg-zinc-500'}`} />
        <div className="flex flex-col gap-0.5 pl-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">{row.channel || 'No channel'}</span>
            <TypeBadge type={row.content_type} />
            {row.content_uid ? <IdBox uid={row.content_uid} small /> : null}
          </div>
          <div title={row.slug_name || ''} className="line-clamp-2 break-words text-[15px] font-bold uppercase tracking-wide text-white max-[1439px]:text-[14px]">
            {row.slug_name || row.title || 'UNTITLED'}
            {episodeTag(row) ? <span className="ml-2 align-middle rounded-md bg-indigo-500/20 px-1.5 py-0.5 text-[11px] font-bold tracking-normal text-indigo-300">{episodeTag(row)}</span> : null}
          </div>
          {row.shoot_location ? <div className="text-[11.5px] text-zinc-400"><span className="text-zinc-600">at </span>{row.shoot_location}</div> : null}
        </div>
      </td>
      <td className="w-[140px] border-r border-white/5 px-3 py-1.5 align-top"><CreditCell name={row.presenter_name} team={team} /></td>
      <td className="w-[140px] border-r border-white/5 px-3 py-1.5 align-top"><CreditCell name={row.camera_operator} team={team} /></td>
      <td className="w-[140px] border-r border-white/5 px-3 py-1.5 align-top"><CreditCell name={row.makeup_artist} team={team} /></td>
      <td className="w-[140px] border-r border-white/5 px-3 py-1.5 align-top"><CreditCell name={row.producer} team={team} /></td>
      <td className="w-[120px] border-r border-white/5 px-3 py-1.5 align-top">
        <span className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${chip.cls}`}>{chip.label}</span>
        {status === 'problem' && row.files_problem_note ? <div className="mt-1 line-clamp-2 text-[11px] text-rose-300/80">{row.files_problem_note}</div> : null}
      </td>
      <td className="w-[190px] px-3 py-1.5 align-top">
        <div className="flex flex-wrap items-center gap-2" onClick={(e) => e.stopPropagation()}>
          {actions.length > 0 ? <ActionButtons compact actions={actions} onRun={(a) => onRun && onRun(row, a)} /> : null}
          {showFiles ? (
            <button type="button" disabled={isBusy} onClick={() => onPatchRow && onPatchRow(row.id, { files_delivered_at: new Date().toISOString() }, key)} className={`${btnPrimary} !px-2.5 !py-1 !text-[11px]`}>
              {isBusy ? 'Saving...' : PRODUCTION_LABELS.filesDeliveredBtn}
            </button>
          ) : null}
          {showFixed ? (
            <button type="button" disabled={isBusy} onClick={() => onPatchRow && onPatchRow(row.id, { files_problem_at: null }, key)} className={`${btnPrimary} !px-2.5 !py-1 !text-[11px]`}>
              {isBusy ? 'Saving...' : PRODUCTION_LABELS.markFixedBtn}
            </button>
          ) : null}
        </div>
      </td>
    </tr>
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
}) {
  const today = todayDhaka();
  const [day, setDay] = useState(today);
  const [dayRows, setDayRows] = useState([]);
  const [dayLoading, setDayLoading] = useState(false);
  const [tick, setTick] = useState(0);
  const [onlyMine, setOnlyMine] = useState(() => !isManager(actor));
  const [channel, setChannel] = useState('all');
  const [collapsed, setCollapsed] = useState({});
  const [busyId, setBusyId] = useState(null);

  useEffect(() => {
    setOnlyMine(!isManager(actor));
  }, [actor?.id, actor?.role]);

  /* The rows of the chosen day (planned or shot that day) come from the database; the live rows of the page are laid over them. */
  useEffect(() => {
    let cancelled = false;
    setDayLoading(true);
    (async () => {
      const res = await fetchProductionDay(orgId, day);
      if (cancelled) return;
      setDayRows(res.error || res.demo ? [] : (res.data || []).map(normalizeRow));
      setDayLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [orgId, day, tick]);

  const merged = useMemo(() => {
    const byId = new Map();
    dayRows.forEach((r) => byId.set(r.id, r));
    (rows || []).forEach((r) => byId.set(r.id, r));
    return Array.from(byId.values());
  }, [dayRows, rows]);

  const table = useMemo(
    () => buildDayTable(merged, { day, today, actor, onlyMine, channel }),
    [merged, day, today, actor, onlyMine, channel]
  );

  useEffect(() => {
    if (channel !== 'all' && !table.channelCounts.some((c) => c.name === channel)) setChannel('all');
  }, [channel, table.channelCounts]);

  const refreshSoon = useCallback(() => {
    setTimeout(() => setTick((t) => t + 1), 1200);
  }, []);

  const handlePatch = async (id, patch, key) => {
    if (!onPatchRow || busyId) return;
    setBusyId(key);
    try {
      await onPatchRow(id, patch);
    } finally {
      setBusyId(null);
      refreshSoon();
    }
  };
  const handleRun = (row, action) => {
    if (onRun) onRun(row, action);
    refreshSoon();
  };

  const bandTitle = (key) => (key === 'day' ? `Shoots on ${dayTitle(day)}` : PRODUCTION_LABELS.bands[key].title);
  const bandEmpty = (key) => (key === 'day' ? PRODUCTION_LABELS.bands.day.empty : PRODUCTION_LABELS.bands[key].empty);
  const shownBands = BAND_SPECS.filter((b) => b.key === 'day' || table.bands[b.key].length > 0);
  const empty = loading && rows.length === 0 && dayRows.length === 0;

  return (
    <div className="space-y-5">
      <PageHeader
        title={PRODUCTION_LABELS.pageTitle}
        subtitle={PRODUCTION_LABELS.pageSubtitle}
        backLabel={PRODUCTION_LABELS.backToRundown}
        onBack={onBack}
      />

      {/* Day picker: the plan of one day */}
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" aria-label="Previous day" onClick={() => setDay(addDaysYmd(day, -1))} className={`${btnGhost} !px-2.5 !py-1.5`}>
          <Icon name="chevronLeft" className="h-4 w-4" />
        </button>
        <input
          type="date"
          value={day}
          onChange={(e) => e.target.value && setDay(e.target.value)}
          className="rounded-xl border border-white/[0.1] bg-white/[0.04] px-3 py-1.5 text-[13px] font-medium text-white [color-scheme:dark]"
        />
        <button type="button" aria-label="Next day" onClick={() => setDay(addDaysYmd(day, 1))} className={`${btnGhost} !px-2.5 !py-1.5`}>
          <Icon name="chevronRight" className="h-4 w-4" />
        </button>
        <button type="button" disabled={day === today} onClick={() => setDay(today)} className={`${btnGhost} !px-3 !py-1.5 !text-[12px] disabled:opacity-40`}>
          {PRODUCTION_LABELS.today}
        </button>
        <span className="ml-1 text-[15px] font-bold text-white">{dayTitle(day)}</span>
        {dayLoading ? <span className="text-[12px] text-zinc-500">{PRODUCTION_LABELS.loading}</span> : null}
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label={PRODUCTION_LABELS.statTotal} count={table.counts.total} dotClass="bg-sky-400" />
        <StatCard label={PRODUCTION_LABELS.statWaiting} count={table.counts.waiting} dotClass="bg-red-400" />
        <StatCard label={PRODUCTION_LABELS.statShot} count={table.counts.shot + table.counts.shooting} dotClass="bg-emerald-400" />
        <StatCard label={PRODUCTION_LABELS.statFollow} count={table.counts.files + table.counts.problem} dotClass="bg-amber-400" />
      </div>

      <CrewToTellBox rows={rows} actor={actor} team={team} onOpen={onOpen} />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-2 overflow-x-auto pb-1">
          <FilterChip active={channel === 'all'} label={PRODUCTION_LABELS.allChannels} count={table.totalBeforeChannel} onClick={() => setChannel('all')} />
          {table.channelCounts.map((c) => (
            <FilterChip key={c.name} active={channel === c.name} label={c.name} count={c.count} onClick={() => setChannel(c.name)} />
          ))}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <FilterChip active={onlyMine} label={PRODUCTION_LABELS.onlyMine} onClick={() => setOnlyMine((v) => !v)} />
        </div>
      </div>

      {empty ? (
        <div className="rounded-2xl border border-white/[0.08] bg-panel/80 px-6 py-14 text-center text-[13px] text-zinc-500">{PRODUCTION_LABELS.loading}</div>
      ) : (
        <>
          <div className="hidden overflow-x-auto rounded-2xl border border-white/[0.08] bg-panel md:block">
            <table className="w-full min-w-[1200px] table-fixed text-left text-[13px]">
              <thead>
                <tr className="border-b border-white/[0.06] text-[11px] uppercase tracking-wider text-zinc-500">
                  <th className="w-[150px] px-2 py-2 font-medium">Time</th>
                  <th className="min-w-[240px] px-3 py-2 font-medium">Slug Name</th>
                  <th className="w-[140px] px-3 py-2 font-medium">Presenter</th>
                  <th className="w-[140px] px-3 py-2 font-medium">Camera</th>
                  <th className="w-[140px] px-3 py-2 font-medium">Makeup</th>
                  <th className="w-[140px] px-3 py-2 font-medium">Producer</th>
                  <th className="w-[120px] px-3 py-2 font-medium">Status</th>
                  <th className="w-[190px] px-3 py-2 font-medium">Action</th>
                </tr>
              </thead>
              <tbody>
                {shownBands.map((b) => {
                  const list = table.bands[b.key];
                  const isClosed = !!collapsed[b.key];
                  return (
                    <React.Fragment key={b.key}>
                      <tr>
                        <td colSpan={8} className="px-3 py-1.5">
                          <button
                            type="button"
                            aria-expanded={!isClosed}
                            onClick={() => setCollapsed((c) => ({ ...c, [b.key]: !c[b.key] }))}
                            className="chan-band flex min-h-[34px] w-full items-center gap-2.5 rounded-lg px-3.5 text-left"
                          >
                            <svg className="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5} aria-hidden="true">
                              {isClosed ? <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" /> : <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />}
                            </svg>
                            <span className={`h-2 w-2 shrink-0 rounded-full ${b.dotClass}`} />
                            <span className="flex-1 truncate text-[14px] font-semibold">{bandTitle(b.key)}</span>
                            <span className="chan-band-count rounded-full px-2.5 py-0.5 text-[12px] font-bold tabular-nums">{list.length}</span>
                          </button>
                        </td>
                      </tr>
                      {!isClosed && list.length === 0 ? (
                        <tr><td colSpan={8} className="px-6 py-3 text-center text-[12.5px] text-zinc-500">{bandEmpty(b.key)}</td></tr>
                      ) : null}
                      {!isClosed
                        ? list.map((r, idx) => (
                            <ProductionTableRow
                              key={r.id}
                              row={r}
                              status={shootStatus(r)}
                              alt={idx % 2 === 1}
                              actor={actor}
                              team={team}
                              photoTemplates={photoTemplates}
                              onOpen={onOpen}
                              onRun={handleRun}
                              onPatchRow={handlePatch}
                              busyId={busyId}
                            />
                          ))
                        : null}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="space-y-4 md:hidden">
            {shownBands.map((b) => {
              const list = table.bands[b.key];
              return (
                <section key={b.key} className="flex flex-col rounded-2xl border border-white/[0.08] bg-panel/80 p-4">
                  <SectionHeader title={bandTitle(b.key)} count={list.length} dotClass={b.dotClass} />
                  {list.length === 0 ? (
                    <p className="py-6 text-center text-[13px] text-zinc-500">{bandEmpty(b.key)}</p>
                  ) : (
                    <div className="space-y-3">
                      {list.map((r) => (
                        <ProductionRowCard
                          key={r.id}
                          row={r}
                          sectionKey={STATUS_CHIP[shootStatus(r)].section}
                          actor={actor}
                          team={team}
                          photoTemplates={photoTemplates}
                          onOpen={onOpen}
                          onRun={handleRun}
                          onPatchRow={handlePatch}
                          busyId={busyId}
                        />
                      ))}
                    </div>
                  )}
                </section>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
