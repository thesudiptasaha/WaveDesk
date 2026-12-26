'use client';

import { PageReportBox } from './PageReportBox';
import React, { useState, useMemo, useEffect } from 'react';
import { isManager, getActions, canMarkFilesReceived, formatTime, formatDay, STATUS_META } from '../../lib/core';
import { buildPostTable, postStatus, scriptLength } from '../../lib/post';
import { POST_LABELS } from '../../utils/constants';
import { episodeTag } from '../../lib/podcasts';
import { TypeBadge, IdBox } from './Badges';
import { btnPrimary, Avatar, PersonName, ActionButtons } from './Shared';
import { PageHeader, StatCard, FilterChip, SectionHeader } from './ProductionPage';

const STATUS_CHIP = {
  assign: { label: 'Assign editor', cls: 'bg-amber-500/15 text-amber-300' },
  editing: { label: 'Editing', cls: 'bg-sky-500/15 text-sky-300' },
  revision: { label: 'Revision', cls: 'bg-orange-500/20 text-orange-300' },
  review: { label: 'Video review', cls: 'bg-violet-500/15 text-violet-300' },
};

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

/* Publish time, status and duration in one column. The duration is the estimate from the script. */
function PublishCell({ row, status }) {
  const t = row.scheduled_publish_time;
  const late = t && new Date(t).getTime() < Date.now();
  const len = scriptLength(row);
  return (
    <div className="flex flex-col items-start gap-1">
      {t ? (
        <div>
          <span className={`font-medium ${late ? 'text-rose-300' : 'text-white'}`}>{formatTime(t)}</span>
          <span className="ml-2 text-[11px] text-zinc-500">{formatDay(t)}</span>
        </div>
      ) : <div className="text-[12px] text-zinc-500">{POST_LABELS.noTime}</div>}
      {late ? <div className="text-[10.5px] font-semibold text-rose-300/90">{POST_LABELS.late}</div> : null}
      <StatusChip status={status} />
      <div className="text-[11.5px] text-zinc-400">{len ? `Duration ~${len}` : 'Duration not known'}</div>
    </div>
  );
}

const CREDIT_LINES = [['Writer', 'writer'], ['Presenter', 'presenter_name'], ['Voice Artist', 'voice_over_artist'], ['Video Editor', 'video_editor']];

function CreditsCell({ row, team }) {
  return (
    <div className="flex flex-col gap-1">
      {CREDIT_LINES.map(([label, field]) => (
        <div key={field} className="flex items-center gap-2">
          <span className="w-[78px] shrink-0 text-[10.5px] uppercase tracking-wider text-zinc-500">{label}</span>
          <CreditCell name={row[field]} team={team} />
        </div>
      ))}
    </div>
  );
}

function SlugCell({ row }) {
  return (
    <div className="flex flex-col gap-0.5">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">{row.channel || 'No channel'}</span>
        <TypeBadge type={row.content_type} />
        {row.content_uid ? <IdBox uid={row.content_uid} small /> : null}
      </div>
      <div title={row.slug_name || ''} className="line-clamp-2 break-words text-[15px] font-bold uppercase tracking-wide text-white max-[1439px]:text-[14px]">
        {row.slug_name || row.title || 'UNTITLED'}
        {episodeTag(row) ? <span className="ml-2 align-middle rounded-md bg-indigo-500/20 px-1.5 py-0.5 text-[11px] font-bold tracking-normal text-indigo-300">{episodeTag(row)}</span> : null}
      </div>
    </div>
  );
}

function RowActions({ row, actor, photoTemplates, onRun, onPatchRow, busyId }) {
  const actions = useMemo(
    () => getActions(row, actor, { photoTemplates }).filter((a) => ['start_edit', 'submit_video', 'approve_video', 'revise'].includes(a.id)),
    [row, actor, photoTemplates]
  );
  const showReceived = !!row.files_delivered_at && !row.files_received_at && canMarkFilesReceived(actor, row);
  const key = `post:${row.id}`;
  const isBusy = busyId === key;
  return (
    <div className="flex flex-wrap items-center gap-2" onClick={(e) => e.stopPropagation()}>
      {showReceived ? (
        <button type="button" disabled={isBusy} onClick={() => onPatchRow && onPatchRow(row.id, { files_received_at: new Date().toISOString() }, key)} className={`${btnPrimary} !px-2.5 !py-1 !text-[11px]`}>
          {isBusy ? 'Saving...' : POST_LABELS.filesReceivedBtn}
        </button>
      ) : null}
      {actions.length > 0 ? <ActionButtons compact actions={actions} onRun={(a) => onRun && onRun(row, a)} /> : null}
    </div>
  );
}

function StatusChip({ status }) {
  const chip = STATUS_CHIP[status];
  return <span className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${chip.cls}`}>{chip.label}</span>;
}

function PostTableRow({ row, alt, actor, team, photoTemplates, onOpen, onRun, onPatchRow, busyId }) {
  const status = postStatus(row);
  return (
    <tr onClick={() => onOpen && onOpen(row.id)} className={`cursor-pointer border-b border-white/[0.14] transition last:border-0 hover:bg-white/[0.04]${alt ? ' rd-alt' : ''}`}>
      <td className="w-[190px] border-r border-white/5 px-3 py-2 align-top tabular-nums"><PublishCell row={row} status={status} /></td>
      <td className="relative min-w-[260px] border-r border-white/5 px-3 py-2 align-top">
        <div className={`absolute inset-y-0 left-0 w-1 ${STATUS_META[row.status]?.dot || 'bg-zinc-500'}`} />
        <div className="pl-3"><SlugCell row={row} /></div>
      </td>
      <td className="w-[300px] border-r border-white/5 px-3 py-2 align-top"><CreditsCell row={row} team={team} /></td>
      <td className="w-[200px] px-3 py-2 align-top"><RowActions row={row} actor={actor} photoTemplates={photoTemplates} onRun={onRun} onPatchRow={onPatchRow} busyId={busyId} /></td>
    </tr>
  );
}

function PostRowCard({ row, actor, team, photoTemplates, onOpen, onRun, onPatchRow, busyId }) {
  const status = postStatus(row);
  return (
    <div onClick={() => onOpen && onOpen(row.id)} className="cursor-pointer space-y-3 rounded-xl border border-white/[0.08] bg-white/[0.03] p-3">
      <SlugCell row={row} />
      <PublishCell row={row} status={status} />
      <CreditsCell row={row} team={team} />
      <RowActions row={row} actor={actor} photoTemplates={photoTemplates} onRun={onRun} onPatchRow={onPatchRow} busyId={busyId} />
    </div>
  );
}

export function PostProductionPage({ rows = [], loading = false, actor, team = [], photoTemplates = [], onBack, onOpen, onRun, onPatchRow }) {
  const [onlyMine, setOnlyMine] = useState(() => !isManager(actor));
  const [channel, setChannel] = useState('all');
  const [busyId, setBusyId] = useState(null);

  useEffect(() => {
    setOnlyMine(!isManager(actor));
  }, [actor?.id, actor?.role]);

  const table = useMemo(() => buildPostTable(rows, { actor, onlyMine, channel }), [rows, actor, onlyMine, channel]);

  useEffect(() => {
    if (channel !== 'all' && !table.channelCounts.some((c) => c.name === channel)) setChannel('all');
  }, [channel, table.channelCounts]);

  const handlePatch = async (id, patch, key) => {
    if (!onPatchRow || busyId) return;
    setBusyId(key);
    try {
      await onPatchRow(id, patch);
    } finally {
      setBusyId(null);
    }
  };

  const c = POST_LABELS.cols;
  const empty = loading && rows.length === 0;

  return (
    <div className="space-y-5">
      <PageHeader title={POST_LABELS.pageTitle} subtitle={POST_LABELS.pageSubtitle} backLabel={POST_LABELS.backToRundown} onBack={onBack} />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label={POST_LABELS.statTotal} count={table.counts.total} dotClass="bg-sky-400" />
        <StatCard label={POST_LABELS.statAssign} count={table.counts.assign} dotClass="bg-amber-400" />
        <StatCard label={POST_LABELS.statEditing} count={table.counts.editing} dotClass="bg-blue-400" />
        <StatCard label={POST_LABELS.statReview} count={table.counts.review} dotClass="bg-violet-400" />
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-2 overflow-x-auto pb-1">
          <FilterChip active={channel === 'all'} label={POST_LABELS.allChannels} count={table.totalBeforeChannel} onClick={() => setChannel('all')} />
          {table.channelCounts.map((ch) => (
            <FilterChip key={ch.name} active={channel === ch.name} label={ch.name} count={ch.count} onClick={() => setChannel(ch.name)} />
          ))}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <FilterChip active={onlyMine} label={POST_LABELS.onlyMine} onClick={() => setOnlyMine((v) => !v)} />
        </div>
      </div>

      {empty ? (
        <div className="rounded-2xl border border-white/[0.08] bg-panel/80 px-6 py-14 text-center text-[13px] text-zinc-500">{POST_LABELS.loading}</div>
      ) : table.rows.length === 0 ? (
        <div className="rounded-2xl border border-white/[0.08] bg-panel/80 px-6 py-14 text-center text-[13px] text-zinc-500">{POST_LABELS.empty}</div>
      ) : (
        <>
          <div className="hidden overflow-x-auto rounded-2xl border border-white/[0.08] bg-panel md:block">
            <table className="w-full min-w-[900px] table-fixed text-left text-[13px]">
              <thead>
                <tr className="border-b border-white/[0.06] text-[11px] uppercase tracking-wider text-zinc-500">
                  <th className="w-[190px] px-3 py-2 font-medium">{c.publish}</th>
                  <th className="min-w-[260px] px-3 py-2 font-medium">{c.slug}</th>
                  <th className="w-[300px] px-3 py-2 font-medium">{c.credits}</th>
                  <th className="w-[200px] px-3 py-2 font-medium">{c.action}</th>
                </tr>
              </thead>
              <tbody>
                {table.rows.map((r, idx) => (
                  <PostTableRow key={r.id} row={r} alt={idx % 2 === 1} actor={actor} team={team} photoTemplates={photoTemplates} onOpen={onOpen} onRun={onRun} onPatchRow={handlePatch} busyId={busyId} />
                ))}
              </tbody>
            </table>
          </div>

          <section className="space-y-3 md:hidden">
            <SectionHeader title={POST_LABELS.pageTitle} count={table.rows.length} dotClass="bg-sky-400" />
            {table.rows.map((r) => (
              <PostRowCard key={r.id} row={r} actor={actor} team={team} photoTemplates={photoTemplates} onOpen={onOpen} onRun={onRun} onPatchRow={handlePatch} busyId={busyId} />
            ))}
          </section>
        </>
      )}
      <PageReportBox kind="editors" actor={actor} />
    </div>
  );
}
