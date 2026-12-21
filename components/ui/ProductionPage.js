'use client';

import React, { useState, useMemo, useEffect } from 'react';
import {
  isManager,
  getActions,
  isRemovedPublished,
  canTickFilesDelivered,
  canFixFilesProblem,
  FILES_DELIVERED_STATUSES,
  formatTime,
  formatStamp,
} from '../../lib/core';
import { groupProductionRows, formatShootDuration, plannedShootText } from '../../lib/production';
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

export function ProductionPage({
  rows = [],
  loading = false,
  actor,
  team = [],
  photoTemplates = [],
  onBack,
  onOpen,
  onRun,
  onPatchRow,
}) {
  const [onlyMine, setOnlyMine] = useState(() => !isManager(actor));
  const [channel, setChannel] = useState('all');
  const [busyId, setBusyId] = useState(null);

  useEffect(() => {
    setOnlyMine(!isManager(actor));
  }, [actor?.id, actor?.role]);

  const grouped = useMemo(
    () => groupProductionRows(rows, { actor, onlyMine, channel }),
    [rows, actor, onlyMine, channel]
  );

  useEffect(() => {
    if (channel !== 'all' && !grouped.channelCounts.some((c) => c.name === channel)) {
      setChannel('all');
    }
  }, [channel, grouped.channelCounts]);

  const handlePatch = async (id, patch, key) => {
    if (!onPatchRow || busyId) return;
    setBusyId(key);
    try {
      await onPatchRow(id, patch);
    } finally {
      setBusyId(null);
    }
  };

  const sectionSpecs = [
    {
      key: 'waiting',
      rows: grouped.sections.waiting,
      dotClass: 'bg-red-400',
      badgeClass: 'bg-red-500/20 text-red-300',
    },
    {
      key: 'shooting',
      rows: grouped.sections.shooting,
      dotClass: 'bg-red-500 live-dot',
      badgeClass: 'bg-red-500/20 text-red-300',
    },
    {
      key: 'shotToday',
      rows: grouped.sections.shotToday,
      dotClass: 'bg-emerald-400',
      badgeClass: 'bg-emerald-500/20 text-emerald-300',
    },
    {
      key: 'filesPending',
      rows: grouped.sections.filesPending,
      dotClass: 'bg-amber-400',
      badgeClass: 'bg-amber-500/20 text-amber-300',
    },
    {
      key: 'problems',
      rows: grouped.sections.problems,
      dotClass: 'bg-rose-400',
      badgeClass: 'bg-rose-500/20 text-rose-300',
    },
    {
      key: 'reshoot',
      rows: grouped.sections.reshoot,
      dotClass: 'bg-orange-400',
      badgeClass: 'bg-orange-500/20 text-orange-300',
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title={PRODUCTION_LABELS.pageTitle}
        subtitle={PRODUCTION_LABELS.pageSubtitle}
        backLabel={PRODUCTION_LABELS.backToRundown}
        onBack={onBack}
      />

      {/* Top 4 Stat Cards (2x2 on phone, 4 across on desktop) */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label={PRODUCTION_LABELS.statWaiting}
          count={grouped.counts.waiting}
          dotClass="bg-red-400"
        />
        <StatCard
          label={PRODUCTION_LABELS.statShotToday}
          count={grouped.counts.shotToday}
          dotClass="bg-emerald-400"
        />
        <StatCard
          label={PRODUCTION_LABELS.statFilesPending}
          count={grouped.counts.filesPending}
          dotClass="bg-amber-400"
        />
        <StatCard
          label={PRODUCTION_LABELS.statProblems}
          count={grouped.counts.problems}
          dotClass="bg-rose-400"
        />
      </div>

      <CrewToTellBox rows={rows} actor={actor} team={team} onOpen={onOpen} />

      {/* Filters: Channel chips + Only mine toggle */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-2 overflow-x-auto pb-1">
          <FilterChip
            active={channel === 'all'}
            label={PRODUCTION_LABELS.allChannels}
            count={grouped.totalBeforeChannel}
            onClick={() => setChannel('all')}
          />
          {grouped.channelCounts.map((c) => (
            <FilterChip
              key={c.name}
              active={channel === c.name}
              label={c.name}
              count={c.count}
              onClick={() => setChannel(c.name)}
            />
          ))}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <FilterChip
            active={onlyMine}
            label={PRODUCTION_LABELS.onlyMine}
            onClick={() => setOnlyMine((v) => !v)}
          />
        </div>
      </div>

      {loading && rows.length === 0 ? (
        <div className="rounded-2xl border border-white/[0.08] bg-panel/80 px-6 py-14 text-center text-[13px] text-zinc-500">
          {PRODUCTION_LABELS.loading}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {sectionSpecs.map((sec) => {
            const meta = PRODUCTION_LABELS.sections[sec.key];
            return (
              <section
                key={sec.key}
                className="flex flex-col rounded-2xl border border-white/[0.08] bg-panel/80 p-4"
              >
                <SectionHeader
                  title={meta.title}
                  count={sec.rows.length}
                  dotClass={sec.dotClass}
                  badgeClass={sec.badgeClass}
                />
                {sec.rows.length === 0 ? (
                  <p className="py-6 text-center text-[13px] text-zinc-500">{meta.empty}</p>
                ) : (
                  <div className="space-y-3">
                    {sec.rows.map((r) => (
                      <ProductionRowCard
                        key={r.id}
                        row={r}
                        sectionKey={sec.key}
                        actor={actor}
                        team={team}
                        photoTemplates={photoTemplates}
                        onOpen={onOpen}
                        onRun={onRun}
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
      )}
    </div>
  );
}
