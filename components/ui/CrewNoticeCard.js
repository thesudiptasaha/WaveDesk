'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { formatStamp, toLocalInput, fromLocalInput, isManager } from '../../lib/core';
import { crewNoticeStatus, crewToTell } from '../../lib/crewNotice';
import { fetchCrewNotices, markTold } from '../../services/crewNoticeService';
import { CREW_NOTICE_LABELS as L } from '../../utils/constants';
import { inputBase, inputLocked, Field } from './Shared';

const STATE_STYLE = {
  told: 'bg-emerald-500/15 text-emerald-300',
  waiting: 'bg-amber-500/15 text-amber-300',
  phone: 'bg-sky-500/15 text-sky-300',
  unassigned: 'bg-zinc-500/15 text-zinc-300',
  no_date: 'bg-zinc-500/15 text-zinc-300',
};

/* Who may set the planned shoot time and tick "told": Owner, Managers, Producers, Production Managers (same as the database). */
export function canPlanShoot(m) {
  return !!m && m.active !== false && (isManager(m) || m.role_producer === true || m.role_production_manager === true);
}

function useCrewNotices(contentIds, refreshKey) {
  const [notices, setNotices] = useState([]);
  const idKey = (contentIds || []).join(',');
  const reload = useCallback(async () => {
    const ids = idKey ? idKey.split(',') : [];
    const { data } = await fetchCrewNotices(ids);
    setNotices(data);
  }, [idKey]);
  useEffect(() => {
    reload();
  }, [reload, refreshKey]);
  return [notices, reload];
}

function StateChip({ s }) {
  const text = s.state === 'told' ? (s.source === 'manual' ? L.toldManual : L.told) : s.state === 'waiting' ? L.waiting : s.state === 'phone' ? L.phone : s.state === 'no_date' ? L.noDate : L.unassigned;
  return (
    <span className="flex shrink-0 items-center gap-1.5">
      <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${STATE_STYLE[s.state]}`}>{text}</span>
      {s.late ? <span className="rounded-full bg-red-500/20 px-2 py-0.5 text-[11px] font-bold text-red-300">{L.late}</span> : null}
    </span>
  );
}

/* Drawer > Production tab, PODCAST only: planned shoot time + who has been told. */
export function CrewNoticeCard({ row, actor, team, patch }) {
  const canEdit = canPlanShoot(actor);
  const [local, setLocal] = useState(toLocalInput(row.shoot_planned_at));
  const [busyKey, setBusyKey] = useState('');
  const refreshKey = [row.shoot_planned_at, row.set_designer, row.light_designer, row.makeup_artist, row.graphic_designer].join('|');
  const [notices, reload] = useCrewNotices([String(row.id)], refreshKey);
  const statuses = useMemo(() => crewNoticeStatus(row, notices, team), [row, notices, team]);

  useEffect(() => {
    setLocal(toLocalInput(row.shoot_planned_at));
  }, [row.shoot_planned_at]);

  /* The database sends the notices in the same save, so reload a moment after the save lands. */
  useEffect(() => {
    const t = setTimeout(reload, 1200);
    return () => clearTimeout(t);
  }, [refreshKey, reload]);

  const commit = (v) => {
    const iso = v ? fromLocalInput(v) : null;
    if (iso !== (row.shoot_planned_at || null)) patch({ shoot_planned_at: iso });
  };

  const told = async (s) => {
    setBusyKey(s.key);
    await markTold({ orgId: actor.organization_id, contentId: row.id, roleKey: s.key, person: s.person, shootPlannedAt: row.shoot_planned_at, late: s.late, by: actor.full_name });
    await reload();
    setBusyKey('');
  };

  return (
    <div className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-white/[0.025] py-4 pl-6 pr-5">
      <div className="absolute inset-y-0 left-0 w-1.5 bg-indigo-400" />
      <div className="mb-3">
        <span className="rounded-full bg-indigo-400/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-indigo-200">{L.title}</span>
      </div>
      <Field label={L.plannedShoot} locked={!canEdit} lockMessage={L.lock}>
        <input
          type="datetime-local"
          disabled={!canEdit}
          value={local}
          onChange={(e) => {
            setLocal(e.target.value);
            commit(e.target.value);
          }}
          className={`${canEdit ? inputBase : inputLocked} [color-scheme:dark]`}
        />
      </Field>
      <p className="mt-1.5 text-[12px] text-zinc-500">{canEdit ? L.help : L.lock}</p>
      <ul className="mt-3 space-y-2">
        {statuses.map((s) => (
          <li key={s.key} className="flex items-center justify-between gap-3 rounded-xl bg-white/[0.03] px-3 py-2">
            <div className="min-w-0">
              <div className="text-[12px] font-semibold text-zinc-300">{s.label}</div>
              <div className="truncate text-[12px] text-zinc-500">{s.person || L.nobody}</div>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <StateChip s={s} />
              {canEdit && (s.state === 'waiting' || s.state === 'phone') ? (
                <button type="button" disabled={busyKey === s.key} onClick={() => told(s)} className="rounded-lg border border-white/10 px-2 py-1 text-[11px] font-semibold text-zinc-300 hover:bg-white/[0.07] disabled:opacity-50">
                  {L.markTold}
                </button>
              ) : null}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* Production page: crew still to be told on upcoming podcasts. */
export function CrewToTellBox({ rows, actor, team, onOpen }) {
  const podcastRows = useMemo(() => (rows || []).filter((r) => r.content_type === 'PODCAST'), [rows]);
  const ids = useMemo(() => podcastRows.map((r) => String(r.id)), [podcastRows]);
  const [notices, reload] = useCrewNotices(ids, '');
  const items = useMemo(() => crewToTell(podcastRows, notices, team), [podcastRows, notices, team]);
  const [busyKey, setBusyKey] = useState('');
  const canEdit = canPlanShoot(actor);
  if (items.length === 0) return null;

  const told = async (i) => {
    const k = `${i.row.id}:${i.key}`;
    setBusyKey(k);
    await markTold({ orgId: actor.organization_id, contentId: i.row.id, roleKey: i.key, person: i.person, shootPlannedAt: i.row.shoot_planned_at, late: i.late, by: actor.full_name });
    await reload();
    setBusyKey('');
  };

  return (
    <section className="rounded-2xl border border-indigo-400/25 bg-indigo-500/[0.06] p-4">
      <div className="mb-3 flex items-center gap-2">
        <span className="h-2.5 w-2.5 rounded-full bg-indigo-400" />
        <h2 className="text-[14px] font-bold text-zinc-100">{L.boxTitle}</h2>
        <span className="rounded-full bg-indigo-500/20 px-2 py-0.5 text-[11px] font-bold text-indigo-200">{items.length}</span>
      </div>
      <ul className="space-y-2">
        {items.map((i) => {
          const k = `${i.row.id}:${i.key}`;
          return (
            <li key={k} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white/[0.04] px-3 py-2">
              <button type="button" onClick={() => onOpen && onOpen(i.row)} className="min-w-0 text-left">
                <div className="truncate text-[13px] font-semibold text-zinc-100">{i.row.slug_name || i.row.title}{i.row.season && i.row.episode ? ` · S${i.row.season} E${i.row.episode}` : ''}</div>
                <div className="truncate text-[12px] text-zinc-400">{i.label}: {i.person || L.nobody} · {i.row.shoot_planned_at ? formatStamp(i.row.shoot_planned_at) : L.noDate}</div>
              </button>
              <div className="flex shrink-0 items-center gap-2">
                <StateChip s={i} />
                {canEdit && (i.state === 'waiting' || i.state === 'phone') ? (
                  <button type="button" disabled={busyKey === k} onClick={() => told(i)} className="rounded-lg border border-white/10 px-2 py-1 text-[11px] font-semibold text-zinc-300 hover:bg-white/[0.07] disabled:opacity-50">
                    {L.markTold}
                  </button>
                ) : null}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
