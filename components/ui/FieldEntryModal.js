'use client';

import { useMemo, useState } from 'react';
import { inputBase, btnPrimary, btnGhost, Field, SelectBox, ModalShell } from './Shared';
import { PersonSelect } from './PersonPicker';
import { Icon } from './Icons';
import FieldEntryList from './FieldEntryList';
import { eligibleMembers } from '../../lib/core';
import { newClip, entryError, defaultSlug, CLIP_LABEL, MAX_CLIPS, UNCUT_LIKE_TYPES } from '../../lib/fieldEntries';

/* One entry = one place or event with many Uncut / Vox Pop clips (N228). The Multimedia Journalist fills it once, outdoors, and saves everything together.
   Nothing here is mandatory except the place or event, the channel and one clip; the slug of each clip is made from its title, or from the type and the person or place. */
export default function FieldEntryModal({ channels, team, actor, orgId, notify, errText, onPatchRows, onClose, onSave }) {
  const [tab, setTab] = useState('new');
  const journalists = eligibleMembers(team, 'role_multimedia_journalist');
  const editors = eligibleMembers(team, 'role_video_editor');
  const [f, setF] = useState({
    place: '',
    channel: '',
    multimedia_journalist: actor && actor.role_multimedia_journalist === true ? actor.full_name : '',
    video_editor: '',
    note: '',
    sendToEditing: true,
  });
  const [clips, setClips] = useState([newClip('c1', 'VOX POP')]);
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const set = (k, v) => setF((p) => ({ ...p, [k]: v }));
  const err = entryError(f, clips);
  const nextId = useMemo(() => `c${clips.length + 1}-${Date.now()}`, [clips.length]);

  const setClip = (id, patch) => setClips((cs) => cs.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  const addClip = (type) => setClips((cs) => (cs.length >= MAX_CLIPS ? cs : [...cs, newClip(nextId, type)]));
  const removeClip = (id) => setClips((cs) => cs.filter((c) => c.id !== id));

  const submit = async () => {
    setTried(true);
    if (err || busy) return;
    setBusy(true);
    const ok = await onSave(f, clips);
    setBusy(false);
    if (ok) onClose();
  };

  return (
    <ModalShell
      title="New field entry"
      subtitle={tab === 'new' ? 'One place or event, many Uncut and Vox Pop clips. Save them all at once.' : 'The entries of the last days. Change the editor of a whole entry, edit or delete it.'}
      onClose={onClose}
      drawer
      footer={
        tab === 'new' ? (
          <>
            <button className={btnGhost} onClick={onClose} disabled={busy}>Cancel</button>
            <button className={btnPrimary} disabled={busy} onClick={submit}>{busy ? 'Saving…' : `Save ${clips.length} clip${clips.length === 1 ? '' : 's'}`}</button>
          </>
        ) : (
          <button className={btnGhost} onClick={onClose}>Close</button>
        )
      }
    >
      <div className="mb-3 flex gap-2 px-1 sm:px-2">
        {[['new', 'New entry'], ['list', 'Entries']].map(([k, label]) => (
          <button
            key={k}
            type="button"
            onClick={() => setTab(k)}
            className={`rounded-full border px-3.5 py-1.5 text-[12px] font-semibold transition ${tab === k ? 'border-sky-400/60 bg-sky-500/15 text-sky-200' : 'border-white/[0.08] bg-white/[0.03] text-zinc-400 hover:bg-white/[0.07]'}`}
          >
            {label}
          </button>
        ))}
      </div>
      {tab === 'list' ? (
        <FieldEntryList orgId={orgId} team={team} actor={actor} notify={notify} errText={errText} onPatchRows={onPatchRows} />
      ) : (
      <div className="space-y-5 p-1 sm:p-2">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Place or event *">
            <input value={f.place} onChange={(e) => set('place', e.target.value.slice(0, 150))} placeholder="e.g. Dhaka Press Club, Flood relief camp" className={inputBase} />
          </Field>
          <Field label="Channel *">
            <SelectBox value={f.channel} onChange={(v) => set('channel', v)} options={channels} placeholder="Select channel" />
          </Field>
          <Field label="Multimedia Journalist">
            <PersonSelect value={f.multimedia_journalist} onChange={(name) => set('multimedia_journalist', name)} members={journalists} team={team} placeholder="Select multimedia journalist" />
          </Field>
          <Field label="Video Editor" hint="optional, for all clips; you can change it clip by clip later">
            <PersonSelect value={f.video_editor} onChange={(name) => set('video_editor', name)} members={editors} team={team} placeholder="Select video editor" />
          </Field>
        </div>
        <Field label="Note" hint="optional">
          <input value={f.note} onChange={(e) => set('note', e.target.value.slice(0, 300))} className={inputBase} />
        </Field>

        <div>
          <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">Clips ({clips.length})</div>
          <div className="space-y-2.5">
            {clips.map((c, i) => (
              <div key={c.id} className="grid grid-cols-[auto_1fr_auto] items-start gap-2 rounded-xl border border-white/[0.07] bg-white/[0.02] p-2.5 sm:grid-cols-[110px_1fr_1fr_auto]">
                <select
                  value={c.content_type}
                  onChange={(e) => setClip(c.id, { content_type: e.target.value })}
                  className={`${inputBase} !py-2 text-[13px]`}
                  aria-label={`Type of clip ${i + 1}`}
                >
                  {UNCUT_LIKE_TYPES.map((t) => (
                    <option key={t} value={t}>{CLIP_LABEL[t]}</option>
                  ))}
                </select>
                <input
                  value={c.title}
                  onChange={(e) => setClip(c.id, { title: e.target.value })}
                  placeholder="Title (optional)"
                  className={`${inputBase} !py-2 text-[13px]`}
                  aria-label={`Title of clip ${i + 1}`}
                />
                <input
                  value={c.person}
                  onChange={(e) => setClip(c.id, { person: e.target.value.slice(0, 80) })}
                  placeholder="Person (optional)"
                  className={`${inputBase} !py-2 text-[13px] col-span-2 sm:col-span-1`}
                  aria-label={`Person of clip ${i + 1}`}
                />
                <button type="button" className="rounded-lg p-2 text-zinc-500 hover:bg-white/[0.06] hover:text-red-300 disabled:opacity-30" onClick={() => removeClip(c.id)} disabled={clips.length <= 1} aria-label={`Remove clip ${i + 1}`} title="Remove">
                  <Icon name="trash" className="h-4 w-4" />
                </button>
                <p className="col-span-full -mt-0.5 text-[11.5px] text-zinc-600">Rundown name: {defaultSlug({ type: c.content_type, title: c.title, place: f.place, person: c.person })}</p>
              </div>
            ))}
          </div>
          <div className="mt-2.5 flex flex-wrap gap-2">
            <button type="button" className={btnGhost} onClick={() => addClip('VOX POP')} disabled={clips.length >= MAX_CLIPS}>+ Vox Pop</button>
            <button type="button" className={btnGhost} onClick={() => addClip('UNCUT')} disabled={clips.length >= MAX_CLIPS}>+ Uncut</button>
          </div>
        </div>

        <label className="flex items-start gap-2.5 rounded-xl border border-white/[0.07] bg-white/[0.02] p-3 text-[13px] text-zinc-300">
          <input type="checkbox" checked={f.sendToEditing} onChange={(e) => set('sendToEditing', e.target.checked)} className="mt-0.5 h-4 w-4" />
          <span>
            Footage is shot: send all clips straight to editing (Footage Ready)
            <span className="block text-[11.5px] text-zinc-500">Needs the Multimedia Journalist to be named. The publish time of each clip is set later, one by one.</span>
          </span>
        </label>

        {tried && err ? <p className="text-[12px] text-red-400">{err}</p> : null}
      </div>
      )}
    </ModalShell>
  );
}
