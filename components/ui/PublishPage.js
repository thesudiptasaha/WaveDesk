'use client';

import React, { useState, useMemo, useEffect } from 'react';
import {
  isManager,
  getActions,
  canTakeOverPublisher,
  canAnswerPublishCheckNow,
  publishCheckState,
  getPublishedLinks,
  safeHttpUrl,
  formatTime,
  formatStamp,
} from '../../lib/core';
import { groupPublishRows, formatRelativePublishTime, publishedMoment } from '../../lib/publish';
import { PUBLISH_LABELS } from '../../utils/constants';
import { StatusBadge, TypeBadge, IdBox } from './Badges';
import { btnGhost, Avatar, PersonName, ActionButtons } from './Shared';
import { PageHeader, StatCard, FilterChip, SectionHeader } from './ProductionPage';

const PUBLISH_ACTION_IDS = ['publish', 'schedule', 'unschedule'];

function PublisherSlot({ name, team }) {
  const member = name ? (team || []).find((m) => m.full_name === name) : null;
  return (
    <div className="inline-flex items-center gap-1.5 text-[11.5px] text-zinc-300">
      <span className="text-zinc-500">Publisher:</span>
      {name ? (
        <span className="inline-flex items-center gap-1.5">
          <Avatar member={member} name={name} size="h-5 w-5" text="text-[9px]" />
          <PersonName name={name} team={team} hideDesignation />
        </span>
      ) : (
        <span className="font-medium text-red-300">{PUBLISH_LABELS.noPublisher}</span>
      )}
    </div>
  );
}

function PublishRowCard({ row, sectionKey, actor, team, photoTemplates, nowMs, onOpen, onRun, onTakeOver, onAnswerCheck }) {
  const actions = useMemo(
    () => (sectionKey === 'today' ? [] : getActions(row, actor, { photoTemplates }).filter((a) => PUBLISH_ACTION_IDS.includes(a.id))),
    [row, actor, photoTemplates, sectionKey]
  );
  const checkState = publishCheckState(row, nowMs);
  const canAnswer = checkState ? canAnswerPublishCheckNow(actor, row, nowMs) : false;
  const canTake = sectionKey !== 'today' && canTakeOverPublisher(actor, row);
  const relative = sectionKey === 'today' ? '' : formatRelativePublishTime(row.scheduled_publish_time, nowMs);
  const late = relative.endsWith('late');
  const links = sectionKey === 'today' ? Object.entries(getPublishedLinks(row)).filter(([, u]) => safeHttpUrl(u)) : [];
  const platforms = Array.isArray(row.target_platforms) ? row.target_platforms : [];
  const notScheduled = row.status === 'Ready to Publish' && sectionKey !== 'today';

  return (
    <div
      onClick={() => onOpen && onOpen(row.id)}
      className="group relative cursor-pointer rounded-2xl border border-white/[0.08] bg-panel p-3.5 transition hover:border-white/[0.22] hover:bg-white/[0.03]"
    >
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">{row.channel || 'No channel'}</span>
            <TypeBadge type={row.content_type} />
            {row.content_uid ? <IdBox uid={row.content_uid} small /> : null}
          </div>
          <StatusBadge compact status={row.status} flash={checkState === 'unanswered'} />
        </div>

        <div className="line-clamp-2 break-words text-[15px] font-bold uppercase tracking-wide text-white transition group-hover:text-sky-300">
          {row.slug_name || row.title || 'UNTITLED'}
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11.5px] text-zinc-400">
          {sectionKey === 'today' ? (
            <>
              <span>
                <span className="text-zinc-500">Went live: </span>
                <span className="font-medium text-white">{formatTime(publishedMoment(row))}</span>
              </span>
              {row.published_by ? (
                <span>
                  <span className="text-zinc-500">Pressed by: </span>
                  <span className="text-zinc-300">{row.published_by}</span>
                </span>
              ) : null}
            </>
          ) : row.scheduled_publish_time ? (
            <span>
              <span className="text-zinc-500">Publish time: </span>
              <span className="font-medium text-white">{formatStamp(row.scheduled_publish_time)}</span>
              {relative ? <span className={`ml-1.5 font-semibold ${late ? 'text-red-300' : 'text-emerald-300'}`}>{relative}</span> : null}
            </span>
          ) : (
            <span className="text-zinc-500">No publish time</span>
          )}
          {platforms.length > 0 ? (
            <span>
              <span className="text-zinc-500">On: </span>
              <span className="text-zinc-300">{platforms.join(', ')}</span>
            </span>
          ) : null}
        </div>

        {links.length > 0 ? (
          <div className="flex flex-wrap gap-1.5" onClick={(e) => e.stopPropagation()}>
            {links.map(([k, u]) => (
              <a
                key={k}
                href={safeHttpUrl(u)}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-full border border-white/[0.1] bg-white/[0.04] px-2.5 py-0.5 text-[11px] font-medium text-sky-300 transition hover:bg-white/[0.09]"
              >
                {k}
              </a>
            ))}
          </div>
        ) : null}

        {notScheduled && sectionKey !== 'attention' ? (
          <div className="inline-flex w-fit items-center rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-[11.5px] font-medium text-amber-300">
            {PUBLISH_LABELS.notScheduled}
          </div>
        ) : null}

        {checkState ? (
          <div className="rounded-xl border border-red-500/25 bg-red-500/[0.08] px-3 py-2 text-[12px] text-red-200">
            {checkState === 'waiting_manager' ? 'Waiting for a Manager to decide.' : 'The publish time has passed. Did it go out?'}
          </div>
        ) : null}

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.05] pt-2">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
            <PublisherSlot name={row.publisher} team={team} />
            {canTake ? (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onTakeOver && onTakeOver(row);
                }}
                className={`${btnGhost} !px-2.5 !py-1 !text-[11px]`}
              >
                {PUBLISH_LABELS.takeOver}
              </button>
            ) : null}
          </div>
          <div className="flex flex-wrap items-center gap-2" onClick={(e) => e.stopPropagation()}>
            {checkState && canAnswer ? (
              <button
                type="button"
                className="inline-flex items-center justify-center rounded-full bg-white px-3 py-1 text-[12px] font-semibold text-black transition hover:bg-zinc-200 active:scale-[0.98]"
                onClick={() => onAnswerCheck && onAnswerCheck(row)}
              >
                {checkState === 'waiting_manager' ? PUBLISH_LABELS.decide : PUBLISH_LABELS.answer}
              </button>
            ) : null}
            {actions.length > 0 && !checkState ? <ActionButtons compact actions={actions} onRun={(a) => onRun && onRun(row, a)} /> : null}
          </div>
        </div>
      </div>
    </div>
  );
}

export function PublishPage({ rows = [], loading = false, actor, team = [], photoTemplates = [], onBack, onOpen, onRun, onTakeOver, onAnswerCheck }) {
  const isPublisherOnly = !isManager(actor);
  const [onlyMine, setOnlyMine] = useState(() => isPublisherOnly);
  const [channel, setChannel] = useState('all');
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    setOnlyMine(!isManager(actor));
  }, [actor?.id, actor?.role]);

  useEffect(() => {
    const t = setInterval(() => setNowMs(Date.now()), 30000);
    return () => clearInterval(t);
  }, []);

  const grouped = useMemo(
    () => groupPublishRows(rows, { actor, onlyMine, channel, now: new Date(nowMs) }),
    [rows, actor, onlyMine, channel, nowMs]
  );

  useEffect(() => {
    if (channel !== 'all' && !grouped.channelCounts.some((c) => c.name === channel)) setChannel('all');
  }, [channel, grouped.channelCounts]);

  const sectionSpecs = [
    { key: 'check', dotClass: 'bg-red-500 live-dot', badgeClass: 'bg-red-500/20 text-red-300' },
    { key: 'next', dotClass: 'bg-sky-400', badgeClass: 'bg-sky-500/20 text-sky-300' },
    { key: 'attention', dotClass: 'bg-amber-400', badgeClass: 'bg-amber-500/20 text-amber-300' },
    { key: 'scheduled', dotClass: 'bg-zinc-400', badgeClass: 'bg-white/[0.08] text-zinc-300' },
    { key: 'cards', dotClass: 'bg-violet-400', badgeClass: 'bg-violet-500/20 text-violet-300' },
    { key: 'today', dotClass: 'bg-emerald-400', badgeClass: 'bg-emerald-500/20 text-emerald-300' },
  ];

  return (
    <div className="space-y-5">
      <PageHeader title={PUBLISH_LABELS.pageTitle} subtitle={PUBLISH_LABELS.pageSubtitle} backLabel={PUBLISH_LABELS.backToRundown} onBack={onBack} />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label={PUBLISH_LABELS.statNext} count={grouped.counts.next} dotClass="bg-sky-400" />
        <StatCard label={PUBLISH_LABELS.statCheck} count={grouped.counts.check} dotClass="bg-red-400" />
        <StatCard label={PUBLISH_LABELS.statAttention} count={grouped.counts.attention} dotClass="bg-amber-400" />
        <StatCard label={PUBLISH_LABELS.statToday} count={grouped.counts.today} dotClass="bg-emerald-400" />
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-2 overflow-x-auto pb-1">
          <FilterChip active={channel === 'all'} label={PUBLISH_LABELS.allChannels} count={grouped.totalBeforeChannel} onClick={() => setChannel('all')} />
          {grouped.channelCounts.map((c) => (
            <FilterChip key={c.name} active={channel === c.name} label={c.name} count={c.count} onClick={() => setChannel(c.name)} />
          ))}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <FilterChip active={onlyMine} label={PUBLISH_LABELS.onlyMine} onClick={() => setOnlyMine((v) => !v)} />
        </div>
      </div>

      {loading && rows.length === 0 ? (
        <div className="rounded-2xl border border-white/[0.08] bg-panel/80 px-6 py-14 text-center text-[13px] text-zinc-500">{PUBLISH_LABELS.loading}</div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {sectionSpecs.map((sec) => {
            const meta = PUBLISH_LABELS.sections[sec.key];
            const list = grouped.sections[sec.key];
            return (
              <section key={sec.key} className="flex flex-col rounded-2xl border border-white/[0.08] bg-panel/80 p-4">
                <SectionHeader title={meta.title} count={list.length} dotClass={sec.dotClass} badgeClass={sec.badgeClass} />
                {list.length === 0 ? (
                  <p className="py-6 text-center text-[13px] text-zinc-500">{meta.empty}</p>
                ) : (
                  <div className="space-y-3">
                    {list.map((r) => (
                      <PublishRowCard
                        key={r.id}
                        row={r}
                        sectionKey={sec.key}
                        actor={actor}
                        team={team}
                        photoTemplates={photoTemplates}
                        nowMs={nowMs}
                        onOpen={onOpen}
                        onRun={onRun}
                        onTakeOver={onTakeOver}
                        onAnswerCheck={onAnswerCheck}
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
