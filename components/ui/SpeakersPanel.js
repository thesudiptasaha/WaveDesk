'use client';

import { useState } from 'react';
import { Icon } from './Icons';
import { inputBase, btnPrimary, BlurInput } from './Shared';
import { uid, canEditShootTimes } from '../../lib/core';
import { copyText } from '../../utils/helpers';
import { newSpeaker, normalizeSpeakers, speakerLine, MAX_SPEAKERS } from '../../lib/speakers';
import { SPEAKER_LABELS as L } from '../../utils/constants';

/* Speakers of an Uncut or SOT content (N218). mode 'edit' = Production tab (people who can change shoot times); mode 'view' = Post-Production tab (editors copy the lines for lower thirds). */
const label = 'mb-1 block text-[11px] font-medium uppercase tracking-wider text-zinc-500';

function SpeakerFields({ s, disabled, onChange }) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <div className="sm:col-span-2">
        <label className={label}>{L.name}</label>
        <BlurInput value={s.name} disabled={disabled} maxLength={150} onCommit={(v) => onChange({ name: v.trim() })} placeholder={L.namePlaceholder} />
      </div>
      <div>
        <label className={label}>{L.identity}</label>
        <BlurInput value={s.identity} disabled={disabled} maxLength={300} onCommit={(v) => onChange({ identity: v.trim() })} placeholder={L.identityPlaceholder} />
      </div>
      <div>
        <label className={label}>{L.designation}</label>
        <BlurInput value={s.designation} disabled={disabled} maxLength={300} onCommit={(v) => onChange({ designation: v.trim() })} placeholder={L.designationPlaceholder} />
      </div>
      <div className="sm:col-span-2">
        <label className={label}>{L.political}</label>
        <BlurInput value={s.political_designation} disabled={disabled} maxLength={300} onCommit={(v) => onChange({ political_designation: v.trim() })} placeholder={L.politicalPlaceholder} />
      </div>
    </div>
  );
}

export function SpeakersPanel({ row, actor, patch }) {
  const speakers = normalizeSpeakers(row.speakers);
  const canEdit = canEditShootTimes(actor, row);
  const [form, setForm] = useState(newSpeaker(''));
  const [error, setError] = useState('');
  const save = (list) => patch({ speakers: list });
  const change = (id, p) => {
    if ('name' in p && !p.name) { setError(L.nameRequired); return; }
    setError('');
    save(speakers.map((s) => (s.id === id ? { ...s, ...p } : s)));
  };
  const add = () => {
    if (!form.name.trim()) { setError(L.nameRequired); return; }
    if (speakers.length >= MAX_SPEAKERS) { setError(L.tooMany); return; }
    save([...speakers, { ...form, id: uid(), name: form.name.trim(), identity: form.identity.trim(), designation: form.designation.trim(), political_designation: form.political_designation.trim() }]);
    setForm(newSpeaker(''));
    setError('');
  };
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  return (
    <div className="rounded-2xl border border-white/[0.08] bg-white/[0.025] p-5">
      <div className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">{L.title} ({speakers.length})</div>
      <p className="mb-3 text-[12px] text-zinc-500">{L.hint}</p>
      <div className="space-y-3">
        {speakers.map((s, i) => (
          <div key={s.id} className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-3">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-[12px] font-semibold text-zinc-300">{L.speaker} {i + 1}</span>
              {canEdit ? (
                <button type="button" onClick={() => save(speakers.filter((x) => x.id !== s.id))} className="text-zinc-500 hover:text-red-400" title={L.remove}><Icon name="trash" /></button>
              ) : null}
            </div>
            <SpeakerFields s={s} disabled={!canEdit} onChange={(p) => change(s.id, p)} />
          </div>
        ))}
        {speakers.length === 0 ? <p className="text-[13px] text-zinc-600">{L.none}</p> : null}
      </div>
      {canEdit ? (
        <div className="mt-4 space-y-3 rounded-xl border border-white/[0.08] bg-white/[0.02] p-4">
          <div className="text-[12px] font-semibold text-zinc-300">{L.add}</div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className={label}>{L.name}</label>
              <input className={inputBase} maxLength={150} value={form.name} onChange={set('name')} placeholder={L.namePlaceholder} />
            </div>
            <div>
              <label className={label}>{L.identity}</label>
              <input className={inputBase} maxLength={300} value={form.identity} onChange={set('identity')} placeholder={L.identityPlaceholder} />
            </div>
            <div>
              <label className={label}>{L.designation}</label>
              <input className={inputBase} maxLength={300} value={form.designation} onChange={set('designation')} placeholder={L.designationPlaceholder} />
            </div>
            <div className="sm:col-span-2">
              <label className={label}>{L.political}</label>
              <input className={inputBase} maxLength={300} value={form.political_designation} onChange={set('political_designation')} placeholder={L.politicalPlaceholder} />
            </div>
          </div>
          <button type="button" className={`${btnPrimary} w-full`} onClick={add}><Icon name="plus" /> {L.addButton}</button>
        </div>
      ) : (
        <p className="mt-3 text-[12px] text-zinc-500">{L.locked}</p>
      )}
      {error ? <p className="mt-2 text-[12px] text-red-400">{error}</p> : null}
    </div>
  );
}

/* Read-only list for the editors, with a Copy button per speaker (name, identity, designation, political designation in one line). */
export function SpeakersView({ row }) {
  const speakers = normalizeSpeakers(row.speakers);
  const [copied, setCopied] = useState('');
  if (speakers.length === 0) return null;
  const copy = async (s) => {
    if (await copyText(speakerLine(s))) {
      setCopied(s.id);
      setTimeout(() => setCopied(''), 1600);
    }
  };
  return (
    <div className="rounded-2xl border border-white/[0.08] bg-white/[0.025] px-5 py-4">
      <div className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">{L.title} ({speakers.length})</div>
      <div className="space-y-2">
        {speakers.map((s) => (
          <div key={s.id} className="flex items-start justify-between gap-3 rounded-xl border border-white/[0.06] bg-white/[0.02] p-3">
            <div className="min-w-0 text-[13px]">
              <div className="font-semibold text-white">{s.name}</div>
              {[s.identity, s.designation, s.political_designation].filter(Boolean).map((t, i) => <div key={i} className="text-zinc-400">{t}</div>)}
            </div>
            <button type="button" className="shrink-0 rounded-full bg-white/[0.06] px-3 py-1 text-[11px] text-zinc-200 hover:bg-white/10" onClick={() => copy(s)}>{copied === s.id ? L.copied : L.copy}</button>
          </div>
        ))}
      </div>
    </div>
  );
}
