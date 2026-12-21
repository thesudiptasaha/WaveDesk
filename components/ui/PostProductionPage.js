'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { isManager, getActions, canMarkFilesReceived, formatTime, formatDay, formatStamp, STATUS_META } from '../../lib/core';
import { buildPostTable, postStatus, postFilesState, scriptLength, latestRevision } from '../../lib/post';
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

const FILE_CHIP = {
  received: { label: 'Received', cls: 'bg-emerald-500/15 text-emerald-300' },
  delivered: { label: 'Delivered, not received', cls: 'bg-sky-500/15 text-sky-300' },
  missing: { label: 'Not delivered yet', cls: 'bg-amber-500/15 text-amber-300' },
  problem: { label: 'File problem', cls: 'bg-rose-500/20 text-rose-300' },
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

/* A short readable form of a link: "drive.google.com/…" */
function linkLabel(url) {
  const t = String(url || '').trim().replace(/^https?:\/\//, '').replace(/^www\./, '');
  return t.length > 28 ? `${t.slice(0, 28)}…` : t;
}

function PublishCell({ row }) {
  const t = row.scheduled_publish_time;
  const late = t && new Date(t).getTime() < Date.now();
  if (!t) return <div className="text-[12px] text-zinc-500">{POST_LABELS.noTime}</div>;
  return (
    <>
      <div className={`font-medium ${late ? 'text-rose-300' : 'text-white'}`}>{formatTime(t)}</div>
      <div className="text-[11px] text-zinc-500">{formatDay(t)}</div>
      {late ? <div className="mt-0.5 text-[10.5px] font-semibold text-rose-300/90">{POST_LABELS.late}</div> : null}
    </>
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

function FilesCell({ row }) {
  const st = postFilesState(row);
  const chip = FILE_CHIP[st];
  return (
    <div className="flex flex-col gap-1">
      <span className={`inline-flex w-fit rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${chip.cls}`}>{chip.label}</span>
      {st === 'problem' && row.files_problem_note ? <div className="line-clamp-2 text-[11px] text-rose-300/80">{row.files_problem_note}</div> : null}
      {row.raw_footage_link ? (
        <a
          href={row.raw_footage_link}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => e.stopPropagation()}
          title={row.raw_footage_link}
          className="truncate text-[11.5px] text-sky-300 underline-offset-2 hover:underline"
        >
          {linkLabel(row.raw_footage_link)}
        </a>
      ) : (
        <span className="text-[11.5px] italic text-zinc-600">No raw footage link</span>
      )}
    </div>
  );
}

function BriefCell({ row }) {
  const len = scriptLength(row);
  return (
    <div className="flex flex-col gap-0.5 text-[12px]">
      {len ? <div className="text-zinc-300"><span className="text-zinc-500">Script </span>~{len}</div> : <div className="text-[11.5px] italic text-zinc-600">No script length</div>}
      {row.production_notes ? <div title={row.production_notes} className="line-clamp-3 break-words text-[11.5px] text-zinc-400">{row.production_notes}</div> : null}
    </div>
  );
}

function RevisionCell({ row, status }) {
  const rev = latestRevision(row);
  if (status !== 'revision' || !rev) return <span className="text-[11.5px] text-zinc-600">—</span>;
  return (
    <div className="flex flex-col gap-0.5">
      <div title={rev.note} className="line-clamp-3 break-words text-[12px] text-orange-200">{rev.note}</div>
      <div className="text-[10.5px] text-zinc-500">{rev.actor ? `${rev.actor} · ` : ''}{rev.time ? formatStamp(rev.time) : ''}</div>
    </div>
  );
}

function TitleCell({ row }) {
  return (
    <div className="flex flex-col gap-0.5">
      {row.title ? <div title={row.title} className="line-clamp-2 break-words text-[12.5px] font-medium text-zinc-100">{row.title}</div> : <div className="text-[11.5px] italic text-zinc-600">No title yet</div>}
      {row.thumbnail_text ? <div title={row.thumbnail_text} className="line-clamp-2 break-words text-[11.5px] text-zinc-400"><span className="text-zinc-600">Thumb: </span>{row.thumbnail_text}</div> : null}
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
      <td className="w-[110px] border-r border-white/5 px-2 py-1.5 align-top tabular-nums"><PublishCell row={row} /></td>
      <td className="relative min-w-[230px] border-r border-white/5 px-3 py-1.5 align-top">
        <div className={`absolute inset-y-0 left-0 w-1 ${STATUS_META[row.status]?.dot || 'bg-zinc-500'}`} />
        <div className="pl-3"><SlugCell row={row} /></div>
      </td>
      <td className="w-[130px] border-r border-white/5 px-3 py-1.5 align-top"><CreditCell name={row.data_wrangler} team={team} /></td>
      <td className="w-[130px] border-r border-white/5 px-3 py-1.5 align-top"><CreditCell name={row.video_editor} team={team} /></td>
      <td className="w-[170px] border-r border-white/5 px-3 py-1.5 align-top"><FilesCell row={row} /></td>
      <td className="w-[170px] border-r border-white/5 px-3 py-1.5 align-top"><BriefCell row={row} /></td>
      <td className="w-[170px] border-r border-white/5 px-3 py-1.5 align-top"><RevisionCell row={row} status={status} /></td>
      <td className="w-[190px] border-r border-white/5 px-3 py-1.5 align-top"><TitleCell row={row} /></td>
      <td className="w-[110px] border-r border-white/5 px-3 py-1.5 align-top"><StatusChip status={status} /></td>
      <td className="w-[180px] px-3 py-1.5 align-top"><RowActions row={row} actor={actor} photoTemplates={photoTemplates} onRun={onRun} onPatchRow={onPatchRow} busyId={busyId} /></td>
    </tr>
  );
}

function PostRowCard({ row, actor, team, photoTemplates, onOpen, onRun, onPatchRow, busyId }) {
  const status = postStatus(row);
  return (
    <div onClick={() => onOpen && onOpen(row.id)} className="cursor-pointer space-y-2 rounded-xl border border-white/[0.08] bg-white/[0.03] p-3">
      <div className="flex items-start justify-between gap-2">
        <SlugCell row={row} />
        <StatusChip status={status} />
      </div>
      <div className="text-[12px] tabular-nums"><PublishCell row={row} /></div>
      <div className="flex flex-wrap gap-x-4 gap-y-1">
        <span className="text-[11.5px] text-zinc-500">Data Wrangler: <CreditCell name={row.data_wrangler} team={team} /></span>
        <span className="text-[11.5px] text-zinc-500">Editor: <CreditCell name={row.video_editor} team={team} /></span>
      </div>
      <FilesCell row={row} />
      <BriefCell row={row} />
      {status === 'revision' ? <RevisionCell row={row} status={status} /> : null}
      <TitleCell row={row} />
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
            <table className="w-full min-w-[1400px] table-fixed text-left text-[13px]">
              <thead>
                <tr className="border-b border-white/[0.06] text-[11px] uppercase tracking-wider text-zinc-500">
                  <th className="w-[110px] px-2 py-2 font-medium">{c.publish}</th>
                  <th className="min-w-[230px] px-3 py-2 font-medium">{c.slug}</th>
                  <th className="w-[130px] px-3 py-2 font-medium">{c.wrangler}</th>
                  <th className="w-[130px] px-3 py-2 font-medium">{c.editor}</th>
                  <th className="w-[170px] px-3 py-2 font-medium">{c.files}</th>
                  <th className="w-[170px] px-3 py-2 font-medium">{c.brief}</th>
                  <th className="w-[170px] px-3 py-2 font-medium">{c.revision}</th>
                  <th className="w-[190px] px-3 py-2 font-medium">{c.title}</th>
                  <th className="w-[110px] px-3 py-2 font-medium">{c.status}</th>
                  <th className="w-[180px] px-3 py-2 font-medium">{c.action}</th>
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
    </div>
  );
}
