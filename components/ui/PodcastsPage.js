'use client';

import React, { useState, useMemo } from 'react';
import { SLUG_MAX, normalizeSlugInput } from '../../lib/core';
import { cleanPodcastName, podcastNameTaken, sortPodcasts } from '../../lib/podcasts';
import { PODCAST_LABELS as L } from '../../utils/constants';
import { btnPrimary, inputBase, Field, SelectBox, Toggle, BlurInput } from './Shared';
import { PageHeader } from './ProductionPage';

/* Setup page: the list of podcast names. A name chosen for a new PODCAST content becomes its Slug name. */
export function PodcastsPage({ podcasts, channels, canEdit, onBack, onAdd, onUpdate, embedded = false }) {
  const [name, setName] = useState('');
  const [channel, setChannel] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const list = useMemo(() => sortPodcasts(podcasts), [podcasts]);

  const add = async (e) => {
    if (e) e.preventDefault();
    const clean = cleanPodcastName(name);
    if (!clean) {
      setErr(L.nameNeeded);
      return;
    }
    if (podcastNameTaken(podcasts, clean)) {
      setErr(L.nameTaken);
      return;
    }
    setErr('');
    setBusy(true);
    const ok = await onAdd({ name: clean, default_channel: channel });
    setBusy(false);
    if (ok) {
      setName('');
      setChannel('');
    }
  };

  const rename = async (p, v) => {
    const clean = cleanPodcastName(v);
    if (!clean || podcastNameTaken(podcasts, clean, p.id)) {
      setErr(clean ? L.nameTaken : L.nameNeeded);
      return;
    }
    setErr('');
    await onUpdate(p.id, { name: clean });
  };

  return (
    <div>
      {embedded ? null : <PageHeader title={L.title} subtitle={L.subtitle} backLabel="Rundown" onBack={onBack} />}

      {canEdit ? (
        <form onSubmit={add} className="mb-5 rounded-2xl border border-white/[0.08] bg-panel/80 p-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
            <Field label={L.nameLabel} hint={`${name.length} / ${SLUG_MAX}`}>
              <input
                value={name}
                onChange={(e) => setName(normalizeSlugInput(e.target.value))}
                maxLength={SLUG_MAX}
                placeholder="TALK SHOW"
                className={`${inputBase} font-mono font-bold uppercase tracking-wide`}
                autoCapitalize="characters"
                spellCheck={false}
              />
            </Field>
            <Field label={L.channelLabel} hint="optional">
              <SelectBox value={channel} onChange={setChannel} options={['', ...channels]} placeholder="No default channel" />
            </Field>
            <button type="submit" disabled={busy} className={`${btnPrimary} sm:mb-0`}>
              {busy ? 'Adding…' : L.add}
            </button>
          </div>
          {err ? <p className="mt-2 text-[12px] text-red-400">{err}</p> : null}
          <p className="mt-2 text-[12px] text-zinc-500">{L.nameHelp}</p>
        </form>
      ) : (
        <p className="mb-4 text-[12px] text-zinc-500">{L.readOnly}</p>
      )}

      <div className="overflow-hidden rounded-2xl border border-white/[0.08] bg-panel/80">
        <div className="hidden grid-cols-[1.4fr_1fr_90px] gap-3 border-b border-white/[0.08] px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-500 sm:grid">
          <span>{L.nameLabel}</span>
          <span>{L.channelLabel}</span>
          <span>{L.active}</span>
        </div>
        {list.length === 0 ? <p className="px-4 py-8 text-center text-[13px] text-zinc-500">{L.empty}</p> : null}
        {list.map((p) => (
          <div key={p.id} className={`grid grid-cols-1 items-center gap-2 border-b border-white/[0.06] px-4 py-3 last:border-b-0 sm:grid-cols-[1.4fr_1fr_90px] sm:gap-3 ${p.active === false ? 'opacity-60' : ''}`}>
            <BlurInput
              value={p.name}
              disabled={!canEdit}
              maxLength={SLUG_MAX}
              onCommit={(v) => rename(p, v)}
              className={`${inputBase} font-mono font-bold uppercase tracking-wide`}
            />
            <SelectBox
              value={p.default_channel || ''}
              disabled={!canEdit}
              onChange={(v) => onUpdate(p.id, { default_channel: v || null })}
              options={['', ...channels]}
              placeholder="No default channel"
            />
            <div className="flex items-center gap-2">
              <Toggle on={p.active !== false} disabled={!canEdit} onChange={(v) => onUpdate(p.id, { active: v })} />
              <span className="text-[12px] text-zinc-400 sm:hidden">{L.active}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
