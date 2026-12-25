'use client';

import React, { useState } from 'react';
import { eligibleMembers, toLocalInput, fromLocalInput } from '../../lib/core';
import { SHOOT_ENTRY_KINDS, PRODUCTION_LABELS } from '../../utils/constants';
import { ModalShell, Field, SelectBox, inputBase, btnPrimary, btnGhost, btnDanger } from './Shared';

/* Add or edit a shoot entry (N203): a shoot that has no content, like an audition, an own video or a test shoot.
   entry = null for a new one. onSave(fields) returns true when saved; onDelete is given only to a Manager/Owner. */
export function ShootEntryForm({ entry, team, onClose, onSave, onDelete }) {
  const L = PRODUCTION_LABELS.entry;
  const [f, setF] = useState({
    kind: entry ? entry.kind : 'test',
    title: entry ? entry.title : '',
    planned_at: entry && entry.planned_at ? toLocalInput(entry.planned_at) : '',
    planned_end_at: entry && entry.planned_end_at ? toLocalInput(entry.planned_end_at) : '',
    location: entry ? entry.location || '' : '',
    note: entry ? entry.note || '' : '',
    presenter_id: entry ? entry.presenter_id || '' : '',
    camera_operator_id: entry ? entry.camera_operator_id || '' : '',
    producer_id: entry ? entry.producer_id || '' : '',
    production_manager_id: entry ? entry.production_manager_id || '' : '',
  });
  const [busy, setBusy] = useState(false);
  const [tried, setTried] = useState(false);
  const set = (k) => (v) => setF((p) => ({ ...p, [k]: v }));
  const opts = (roleKey) => eligibleMembers(team, roleKey).map((m) => ({ value: m.id, label: m.full_name }));
  const endBeforeStart = !!(f.planned_at && f.planned_end_at && new Date(f.planned_end_at) < new Date(f.planned_at));
  const titleOk = f.title.trim().length > 0 && f.title.trim().length <= 200;

  const submit = async () => {
    setTried(true);
    if (!titleOk || endBeforeStart || busy) return;
    setBusy(true);
    const ok = await onSave({
      kind: f.kind,
      title: f.title.trim(),
      planned_at: fromLocalInput(f.planned_at),
      planned_end_at: fromLocalInput(f.planned_end_at),
      location: f.location.trim() || null,
      note: f.note.trim() || null,
      presenter_id: f.presenter_id || null,
      camera_operator_id: f.camera_operator_id || null,
      producer_id: f.producer_id || null,
      production_manager_id: f.production_manager_id || null,
    });
    setBusy(false);
    if (ok) onClose();
  };

  return (
    <ModalShell
      title={entry ? L.editTitle : L.addTitle}
      subtitle={L.subtitle}
      onClose={onClose}
      footer={
        <>
          {entry && onDelete ? (
            <button className={`${btnDanger} mr-auto`} disabled={busy} onClick={async () => { if (await onDelete(entry)) onClose(); }}>
              {L.delete}
            </button>
          ) : null}
          <button className={btnGhost} onClick={onClose} disabled={busy}>Cancel</button>
          <button className={btnPrimary} onClick={submit} disabled={busy}>{busy ? 'Saving…' : entry ? 'Save' : L.add}</button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label={L.kind}>
          <SelectBox value={f.kind} onChange={set('kind')} options={SHOOT_ENTRY_KINDS.map((k) => ({ value: k.id, label: k.label }))} placeholder={L.kind} />
        </Field>
        <Field label={L.title}>
          <input autoFocus className={inputBase} maxLength={200} value={f.title} onChange={(e) => set('title')(e.target.value)} placeholder={L.titlePlaceholder} />
          {tried && !titleOk ? <p className="mt-1.5 text-[12px] text-red-400">{L.titleRequired}</p> : null}
        </Field>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label={L.start}>
            <input type="datetime-local" className={`${inputBase} [color-scheme:dark]`} value={f.planned_at} onChange={(e) => set('planned_at')(e.target.value)} />
          </Field>
          <Field label={L.end}>
            <input type="datetime-local" className={`${inputBase} [color-scheme:dark]`} value={f.planned_end_at} onChange={(e) => set('planned_end_at')(e.target.value)} />
            {tried && endBeforeStart ? <p className="mt-1.5 text-[12px] text-red-400">{L.endBeforeStart}</p> : null}
          </Field>
        </div>
        <Field label={L.location}>
          <input className={inputBase} maxLength={200} value={f.location} onChange={(e) => set('location')(e.target.value)} placeholder={L.locationPlaceholder} />
        </Field>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="Presenter"><SelectBox value={f.presenter_id} onChange={set('presenter_id')} options={opts('role_presenter')} placeholder="Not set" /></Field>
          <Field label="Camera Operator"><SelectBox value={f.camera_operator_id} onChange={set('camera_operator_id')} options={opts('role_camera_operator')} placeholder="Not set" /></Field>
          <Field label="Producer"><SelectBox value={f.producer_id} onChange={set('producer_id')} options={opts('role_producer')} placeholder="Not set" /></Field>
          <Field label="Production Manager"><SelectBox value={f.production_manager_id} onChange={set('production_manager_id')} options={opts('role_production_manager')} placeholder="Not set" /></Field>
        </div>
        <Field label={L.note}>
          <textarea className={`${inputBase} min-h-[80px]`} maxLength={2000} value={f.note} onChange={(e) => set('note')(e.target.value)} placeholder={L.notePlaceholder} />
        </Field>
      </div>
    </ModalShell>
  );
}
