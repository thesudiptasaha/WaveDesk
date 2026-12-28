'use client';

import { PageReportBox } from './PageReportBox';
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
  formatDay,
} from '../../lib/core';
import { groupPublishRows, formatRelativePublishTime, publishedMoment } from '../../lib/publish';
import { PUBLISH_LABELS, STATUS_META } from '../../utils/constants';
import { StatusBadge, TypeBadge, TypeBox, IdBox } from './Badges';
import { btnGhost, PersonName, ActionButtons } from './Shared';
import { PageHeader, StatCard, FilterChip, SectionHeader } from './ProductionPage';

const PUBLISH_ACTION_IDS = ['publish', 'schedule', 'unschedule'];

function PublisherSlot({ name, team }) {
  return (
    <div className="inline-flex items-center gap-1.5 text-[11.5px] text-zinc-300">
      <span className="text-zinc-500">Publisher:</span>
      {name ? (
        <PersonName name={name} team={team} hideDesignation />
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
          <StatusBadge compact type={row.content_type} status={row.status} flash={checkState === 'unanswered'} />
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

function PublishTableRow({ row, sectionKey, alt, actor, team, photoTemplates, nowMs, onOpen, onRun, onTakeOver, onAnswerCheck }) {
  const isToday = sectionKey === 'today';
  const actions = useMemo(
    () => (isToday ? [] : getActions(row, actor, { photoTemplates }).filter((a) => PUBLISH_ACTION_IDS.includes(a.id))),
    [row, actor, photoTemplates, isToday]
  );
  const checkState = publishCheckState(row, nowMs);
  const canAnswer = checkState ? canAnswerPublishCheckNow(actor, row, nowMs) : false;
  const canTake = !isToday && canTakeOverPublisher(actor, row);
  const moment = isToday ? publishedMoment(row) : row.scheduled_publish_time;
  const relative = isToday ? '' : formatRelativePublishTime(row.scheduled_publish_time, nowMs);
  const late = relative.endsWith('late');
  const links = isToday ? Object.entries(getPublishedLinks(row)).filter(([, u]) => safeHttpUrl(u)) : [];
  const platforms = Array.isArray(row.target_platforms) ? row.target_platforms : [];
  const flash = checkState === 'unanswered' && !!row.publisher && row.publisher === actor?.full_name;

  return (
    <tr
      onClick={() => onOpen && onOpen(row.id)}
      className={`cursor-pointer border-b border-white/[0.14] transition last:border-0 hover:bg-white/[0.04]${alt ? ' rd-alt' : ''}`}
    >
      <td className="w-[140px] border-r border-white/5 px-2 py-1.5 align-top tabular-nums text-zinc-300">
        {moment ? (
          <>
            <div className="font-medium text-white">{formatTime(moment)}</div>
            <div className="text-[11px] text-zinc-500">{formatDay(moment)}</div>
          </>
        ) : (
          <div className="text-[12px] text-zinc-500">No time</div>
        )}
        {relative ? <div className={`mt-0.5 text-[11.5px] font-semibold ${late ? 'text-red-300' : 'text-emerald-300'}`}>{relative}</div> : null}
        {isToday ? <div className="mt-0.5 text-[10.5px] text-zinc-500">went live</div> : null}
      </td>
      <td className="relative min-w-[260px] max-w-[380px] border-r border-white/5 px-3 py-1.5 align-top">
        <div className={`absolute inset-y-0 left-0 w-1 ${STATUS_META[row.status]?.dot || 'bg-zinc-500'}`} />
        <div className="flex flex-col gap-0.5 pl-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">{row.channel || 'No channel'}</span>
            <TypeBox type={row.content_type} />
            <IdBox uid={row.content_uid} />
          </div>
          <div title={row.slug_name || ''} className="line-clamp-2 break-words text-[15px] font-bold uppercase tracking-wide text-white max-[1439px]:text-[14px]">
            {row.slug_name || row.title || 'NO SLUG...'}
          </div>
          <div className="mt-0.5 flex flex-wrap items-center gap-2">
            <StatusBadge compact type={row.content_type} status={row.status} flash={flash} />
            {checkState === 'unanswered' ? (
              <span className="text-[10.5px] font-medium text-red-400">Waiting for answer</span>
            ) : checkState === 'waiting_manager' ? (
              <span className="text-[10.5px] font-medium text-amber-400">Waiting for Manager</span>
            ) : row.status === 'Ready to Publish' && !isToday ? (
              <span className="text-[10.5px] font-medium text-amber-300">{PUBLISH_LABELS.notScheduled}</span>
            ) : null}
          </div>
        </div>
      </td>
      <td className="w-[200px] border-r border-white/5 px-3 py-1.5 align-top">
        {platforms.length > 0 ? (
          <div className="flex flex-wrap gap-1">
            {platforms.map((pl) => (
              <span key={pl} className="rounded-md border border-white/[0.1] bg-white/[0.04] px-1.5 py-0.5 text-[11px] text-zinc-300">
                {pl}
              </span>
            ))}
          </div>
        ) : (
          <span className="text-[11.5px] text-zinc-600">-</span>
        )}
        {links.length > 0 ? (
          <div className="mt-1.5 flex flex-wrap gap-1.5" onClick={(e) => e.stopPropagation()}>
            {links.map(([k, u]) => (
              <a
                key={k}
                href={safeHttpUrl(u)}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-full border border-white/[0.1] bg-white/[0.04] px-2 py-0.5 text-[11px] font-medium text-sky-300 transition hover:bg-white/[0.09]"
              >
                {k}
              </a>
            ))}
          </div>
        ) : null}
      </td>
      <td className="w-[220px] border-r border-white/5 px-3 py-1.5 align-top">
        <PublisherSlot name={row.publisher} team={team} />
        {isToday && row.published_by ? (
          <div className="mt-1 text-[11px] text-zinc-500">
            Pressed by <span className="text-zinc-300">{row.published_by}</span>
          </div>
        ) : null}
        {canTake ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onTakeOver && onTakeOver(row);
            }}
            className={`${btnGhost} mt-1.5 !px-2.5 !py-1 !text-[11px]`}
          >
            {PUBLISH_LABELS.takeOver}
          </button>
        ) : null}
      </td>
      <td className="w-[240px] px-3 py-1.5 align-top">
        <div className="flex flex-wrap items-center gap-2 max-[1439px]:gap-1.5" onClick={(e) => e.stopPropagation()}>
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
      </td>
    </tr>
  );
}

export function PublishPage({ rows = [], loading = false, actor, team = [], photoTemplates = [], onBack, onOpen, onRun, onTakeOver, onAnswerCheck }) {
  const isPublisherOnly = !isManager(actor);
  const [onlyMine, setOnlyMine] = useState(() => isPublisherOnly);
  const [channel, setChannel] = useState('all');
  const [collapsed, setCollapsed] = useState({});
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
        <>
          <div className="hidden overflow-x-auto rounded-2xl border border-white/[0.08] bg-panel md:block">
            <table className="w-full min-w-[1000px] table-fixed text-left text-[13px]">
              <thead>
                <tr className="border-b border-white/[0.06] text-[11px] uppercase tracking-wider text-zinc-500">
                  <th className="w-[140px] px-2 py-2 font-medium">Time</th>
                  <th className="min-w-[260px] px-3 py-2 font-medium">Slug Name</th>
                  <th className="w-[200px] px-3 py-2 font-medium">Platforms</th>
                  <th className="w-[220px] px-3 py-2 font-medium">Publisher</th>
                  <th className="w-[240px] px-3 py-2 font-medium">Action</th>
                </tr>
              </thead>
              <tbody>
                {sectionSpecs.map((sec) => {
                  const meta = PUBLISH_LABELS.sections[sec.key];
                  const list = grouped.sections[sec.key];
                  const isClosed = !!collapsed[sec.key];
                  return (
                    <React.Fragment key={sec.key}>
                      <tr>
                        <td colSpan={5} className="px-3 py-1.5">
                          <button
                            type="button"
                            aria-expanded={!isClosed}
                            onClick={() => setCollapsed((c) => ({ ...c, [sec.key]: !c[sec.key] }))}
                            className="chan-band flex min-h-[34px] w-full items-center gap-2.5 rounded-lg px-3.5 text-left"
                          >
                            <svg className="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5} aria-hidden="true">
                              {isClosed ? (
                                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                              ) : (
                                <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                              )}
                            </svg>
                            <span className={`h-2 w-2 shrink-0 rounded-full ${sec.dotClass}`} />
                            <span className="flex-1 truncate text-[14px] font-semibold">{meta.title}</span>
                            <span className="chan-band-count rounded-full px-2.5 py-0.5 text-[12px] font-bold tabular-nums">{list.length}</span>
                          </button>
                        </td>
                      </tr>
                      {!isClosed && list.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="px-6 py-3 text-center text-[12.5px] text-zinc-500">
                            {meta.empty}
                          </td>
                        </tr>
                      ) : null}
                      {!isClosed
                        ? list.map((r, idx) => (
                            <PublishTableRow
                              key={r.id}
                              row={r}
                              sectionKey={sec.key}
                              alt={idx % 2 === 1}
                              actor={actor}
                              team={team}
                              photoTemplates={photoTemplates}
                              nowMs={nowMs}
                              onOpen={onOpen}
                              onRun={onRun}
                              onTakeOver={onTakeOver}
                              onAnswerCheck={onAnswerCheck}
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
        </>
      )}
      <PageReportBox kind="publishing" actor={actor} />
    </div>
  );
}
