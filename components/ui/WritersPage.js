'use client';

import { PageReportBox } from './PageReportBox';
import React, { useState, useMemo, useEffect } from 'react';
import { getActions, formatTime, formatDay, STATUS_META } from '../../lib/core';
import { buildWriterTable, writerStage, returnEntry, approvalEntry, writerWordCount, writerLength } from '../../lib/writers';
import { WRITERS_LABELS } from '../../utils/constants';
import { episodeTag } from '../../lib/podcasts';
import { TypeBadge, IdBox } from './Badges';
import { btnPrimary, CreditList, ActionButtons } from './Shared';
import { creditLines } from '../../lib/credits';
import { Icon } from './Icons';
import { PageHeader, StatCard, FilterChip, SectionHeader } from './ProductionPage';

const STAGE_CHIP = {
  returned: 'bg-rose-500/15 text-rose-300',
  draft: 'bg-zinc-500/20 text-zinc-300',
  waiting: 'bg-amber-500/15 text-amber-300',
  approved: 'bg-emerald-500/15 text-emerald-300',
};

const WRITER_ACTION_IDS = ['submit', 'ready_for_shoot', 'ready_for_live', 'approve_script', 'return_script'];

function StageCell({ row, stage }) {
  const t = row.scheduled_publish_time;
  return (
    <div className="flex flex-col items-start gap-1">
      <span className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${STAGE_CHIP[stage]}`}>{WRITERS_LABELS.stageChip[stage]}</span>
      {t ? (
        <div>
          <span className="font-medium text-white">{formatTime(t)}</span>
          <span className="ml-2 text-[11px] text-zinc-500">{formatDay(t)}</span>
        </div>
      ) : <div className="text-[12px] text-zinc-500">{WRITERS_LABELS.noTime}</div>}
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

/* The people shown in the Credit column. */
const CREDIT_SPEC = [{ label: 'Writer', field: 'writer', required: true }, { label: 'Presenter', field: 'presenter_name' }, { label: 'Voice Artist', field: 'voice_over_artist' }];

/* Words, estimated length, last save, and the reason of a return or the name of the approver. */
function ScriptCell({ row, stage, team }) {
  const words = writerWordCount(row.script);
  const len = writerLength(row);
  const ret = stage === 'returned' ? returnEntry(row) : null;
  const appr = stage === 'approved' ? approvalEntry(row) : null;
  return (
    <div className="flex flex-col gap-1">
      <div className="text-[12px] text-zinc-300">
        {words ? `${words} ${WRITERS_LABELS.words} · ~${len}` : <span className="italic text-zinc-500">{WRITERS_LABELS.noScript}</span>}
        {row.script_saved_at ? <span className="ml-2 text-[11px] text-zinc-500">{WRITERS_LABELS.savedAt} {formatDay(row.script_saved_at)} {formatTime(row.script_saved_at)}</span> : null}
      </div>
      {ret ? (
        <div className="rounded-md bg-rose-500/10 px-2 py-1 text-[11.5px] text-rose-200">
          {WRITERS_LABELS.returnedBy} {ret.actor || '—'}{ret.note ? `: ${ret.note}` : ''}
        </div>
      ) : null}
      {appr ? <div className="text-[11.5px] text-zinc-500">{WRITERS_LABELS.approvedBy} {appr.actor || '—'}</div> : null}
    </div>
  );
}

function RowActions({ row, actor, photoTemplates, onRun }) {
  const actions = useMemo(
    () => getActions(row, actor, { photoTemplates }).filter((a) => WRITER_ACTION_IDS.includes(a.id)),
    [row, actor, photoTemplates]
  );
  if (actions.length === 0) return null;
  return (
    <div className="flex flex-wrap items-center gap-2" onClick={(e) => e.stopPropagation()}>
      <ActionButtons compact actions={actions} onRun={(a) => onRun && onRun(row, a)} />
    </div>
  );
}

function WriterTableRow({ row, alt, actor, team, photoTemplates, onOpen, onRun }) {
  const stage = writerStage(row);
  return (
    <tr onClick={() => onOpen && onOpen(row.id)} className={`cursor-pointer border-b border-white/[0.14] transition last:border-0 hover:bg-white/[0.04]${alt ? ' rd-alt' : ''}`}>
      <td className="w-[190px] border-r border-white/5 px-3 py-2 align-top tabular-nums"><StageCell row={row} stage={stage} /></td>
      <td className="relative min-w-[260px] border-r border-white/5 px-3 py-2 align-top">
        <div className={`absolute inset-y-0 left-0 w-1 ${STATUS_META[row.status]?.dot || 'bg-zinc-500'}`} />
        <div className="pl-3"><SlugCell row={row} /></div>
      </td>
      <td className="w-[230px] border-r border-white/5 px-3 py-2 align-top"><CreditList lines={creditLines(row, CREDIT_SPEC)} team={team} /></td>
      <td className="w-[320px] border-r border-white/5 px-3 py-2 align-top"><ScriptCell row={row} stage={stage} team={team} /></td>
      <td className="w-[200px] px-3 py-2 align-top"><RowActions row={row} actor={actor} photoTemplates={photoTemplates} onRun={onRun} /></td>
    </tr>
  );
}

function WriterRowCard({ row, actor, team, photoTemplates, onOpen, onRun }) {
  const stage = writerStage(row);
  return (
    <div onClick={() => onOpen && onOpen(row.id)} className="cursor-pointer space-y-3 rounded-xl border border-white/[0.08] bg-white/[0.03] p-3">
      <SlugCell row={row} />
      <StageCell row={row} stage={stage} />
      <CreditList lines={creditLines(row, CREDIT_SPEC)} team={team} />
      <ScriptCell row={row} stage={stage} team={team} />
      <RowActions row={row} actor={actor} photoTemplates={photoTemplates} onRun={onRun} />
    </div>
  );
}

export function WritersPage({ rows = [], loading = false, actor, team = [], photoTemplates = [], onBack, onOpen, onRun, onNew }) {
  const [tab, setTab] = useState('mine');
  const [stage, setStage] = useState('all');
  const [channel, setChannel] = useState('all');

  const table = useMemo(() => buildWriterTable(rows, { actor, tab, stage, channel }), [rows, actor, tab, stage, channel]);

  useEffect(() => {
    if (channel !== 'all' && !table.channelCounts.some((c) => c.name === channel)) setChannel('all');
  }, [channel, table.channelCounts]);

  const c = WRITERS_LABELS.cols;
  const empty = loading && rows.length === 0;
  const newBtn = onNew ? (
    <button type="button" onClick={onNew} className={`${btnPrimary} !px-3 !py-1.5 !text-[12px]`}>
      <Icon name="plus" className="h-3.5 w-3.5" />
      <span>{WRITERS_LABELS.newContent}</span>
    </button>
  ) : null;

  return (
    <div className="space-y-5">
      <PageHeader title={WRITERS_LABELS.pageTitle} subtitle={WRITERS_LABELS.pageSubtitle} backLabel={WRITERS_LABELS.backToRundown} onBack={onBack} right={newBtn} />

      <div className="flex items-center gap-2">
        <FilterChip active={tab === 'mine'} label={WRITERS_LABELS.tabMine} onClick={() => { setTab('mine'); setStage('all'); }} />
        <FilterChip active={tab === 'all'} label={WRITERS_LABELS.tabAll} onClick={() => { setTab('all'); setStage('all'); }} />
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label={WRITERS_LABELS.stages.returned} count={table.counts.returned} dotClass="bg-rose-400" />
        <StatCard label={WRITERS_LABELS.stages.draft} count={table.counts.draft} dotClass="bg-zinc-400" />
        <StatCard label={WRITERS_LABELS.stages.waiting} count={table.counts.waiting} dotClass="bg-amber-400" />
        <StatCard label={WRITERS_LABELS.stages.approved} count={table.counts.approved} dotClass="bg-emerald-400" />
      </div>

      <div className="flex flex-col gap-3">
        <div className="flex min-w-0 items-center gap-2 overflow-x-auto pb-1">
          {['all', 'returned', 'draft', 'waiting', 'approved'].map((k) => (
            <FilterChip key={k} active={stage === k} label={WRITERS_LABELS.stages[k]} count={table.counts[k]} onClick={() => setStage(k)} />
          ))}
        </div>
        <div className="flex min-w-0 items-center gap-2 overflow-x-auto pb-1">
          <FilterChip active={channel === 'all'} label={WRITERS_LABELS.allChannels} count={table.totalBeforeChannel} onClick={() => setChannel('all')} />
          {table.channelCounts.map((ch) => (
            <FilterChip key={ch.name} active={channel === ch.name} label={ch.name} count={ch.count} onClick={() => setChannel(ch.name)} />
          ))}
        </div>
      </div>

      {empty ? (
        <div className="rounded-2xl border border-white/[0.08] bg-panel/80 px-6 py-14 text-center text-[13px] text-zinc-500">{WRITERS_LABELS.loading}</div>
      ) : table.rows.length === 0 ? (
        <div className="rounded-2xl border border-white/[0.08] bg-panel/80 px-6 py-14 text-center text-[13px] text-zinc-500">{WRITERS_LABELS.empty}</div>
      ) : (
        <>
          <div className="hidden overflow-x-auto rounded-2xl border border-white/[0.08] bg-panel md:block">
            <table className="w-full min-w-[1130px] table-fixed text-left text-[13px]">
              <thead>
                <tr className="border-b border-white/[0.06] text-[11px] uppercase tracking-wider text-zinc-500">
                  <th className="w-[190px] px-3 py-2 font-medium">{c.stage}</th>
                  <th className="min-w-[260px] px-3 py-2 font-medium">{c.slug}</th>
                  <th className="w-[230px] px-3 py-2 font-medium">{c.credit}</th>
                  <th className="w-[320px] px-3 py-2 font-medium">{c.script}</th>
                  <th className="w-[200px] px-3 py-2 font-medium">{c.action}</th>
                </tr>
              </thead>
              <tbody>
                {table.rows.map((r, idx) => (
                  <WriterTableRow key={r.id} row={r} alt={idx % 2 === 1} actor={actor} team={team} photoTemplates={photoTemplates} onOpen={onOpen} onRun={onRun} />
                ))}
              </tbody>
            </table>
          </div>

          <section className="space-y-3 md:hidden">
            <SectionHeader title={WRITERS_LABELS.pageTitle} count={table.rows.length} dotClass="bg-amber-400" />
            {table.rows.map((r) => (
              <WriterRowCard key={r.id} row={r} actor={actor} team={team} photoTemplates={photoTemplates} onOpen={onOpen} onRun={onRun} />
            ))}
          </section>
        </>
      )}
      <PageReportBox kind="writers" actor={actor} />
    </div>
  );
}
