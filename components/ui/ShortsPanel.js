'use client';

import { useState } from 'react';
import { Icon } from './Icons';
import { inputBase, btnPrimary, BlurInput } from './Shared';
import { PLATFORMS } from '../../lib/core';
import { uid, formatStamp, toLocalInput, fromLocalInput } from '../../lib/core';
import { safeHttpUrl } from '../../utils/helpers';
import { makeShort, shortError, shortPlatformIds, setShortLink } from '../../lib/shorts';

/* Short clips (N216). One list, two views of the same data (contents.shorts):
   mode 'edit'    = Post-Production tab: the editor adds shorts and writes title, description and on-video text.
   mode 'publish' = Publish tab: the publisher chooses platforms, pastes one link per platform, sets time and Published; may fix title and description. */
const label = 'mb-1 block text-[11px] font-medium uppercase tracking-wider text-zinc-500';

function ShortCard({ row, s, i, mode, active, platforms, update, remove }) {
  const uidText = `${row.content_uid || 'WAVECON'}-short_${String(s.n || i + 1).padStart(4, '0')}`;
  const ids = shortPlatformIds(s);
  const publish = mode === 'publish';
  const togglePlatform = (id) => update(s.id, { platforms: ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id] });
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-white/[0.08] bg-white/[0.03] p-3">
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-[11px] text-zinc-500">{uidText}</span>
        <div className="flex items-center gap-2">
          {publish ? (
            <button
              type="button"
              disabled={!active}
              onClick={() => update(s.id, { published: !s.published })}
              className={`rounded-full px-2.5 py-1 text-[11px] font-medium ring-1 ring-inset transition disabled:opacity-50 ${s.published ? 'bg-emerald-500/15 text-emerald-300 ring-emerald-400/25' : 'bg-white/[0.04] text-zinc-400 ring-white/10'}`}
            >
              {s.published ? 'Published' : 'Pending'}
            </button>
          ) : null}
          {!publish ? (
            <button type="button" disabled={!active} onClick={() => remove(s.id)} className="text-zinc-500 hover:text-red-400 disabled:opacity-40" title="Delete short">
              <Icon name="trash" />
            </button>
          ) : null}
        </div>
      </div>

      <div>
        <label className={label}>Title</label>
        <BlurInput value={s.title} disabled={!active} maxLength={150} onCommit={(v) => update(s.id, { title: v.trim() })} placeholder="Short title" />
      </div>
      <div>
        <label className={label}>Description</label>
        <BlurInput multiline rows={2} value={s.caption} disabled={!active} maxLength={2000} onCommit={(v) => update(s.id, { caption: v.trim() })} placeholder="Caption or social copy" />
      </div>
      {publish ? (
        s.on_video_text || s.thumb_text ? (
          <div className="text-[12px] font-medium text-amber-300/90">
            <span className="mr-1 text-[11px] font-normal uppercase text-zinc-500">On video:</span>{s.on_video_text || s.thumb_text}
          </div>
        ) : null
      ) : (
        <div>
          <label className={label}>Text on the video</label>
          <BlurInput value={s.on_video_text || s.thumb_text} disabled={!active} maxLength={200} onCommit={(v) => update(s.id, { on_video_text: v.trim(), thumb_text: v.trim() })} placeholder="Text shown on the video" />
        </div>
      )}

      {publish ? (
        <>
          <div>
            <label className={label}>Platforms and links</label>
            <div className="mb-2 flex flex-wrap gap-1.5">
              {platforms.map((p) => {
                const on = ids.includes(p.id);
                return (
                  <button key={p.id} type="button" disabled={!active} onClick={() => togglePlatform(p.id)}
                    className={`rounded-full border px-2.5 py-1 text-[11px] transition disabled:cursor-not-allowed ${on ? 'border-sky-400/50 bg-sky-500/15 font-medium text-sky-200' : 'border-white/[0.08] bg-white/[0.03] text-zinc-400 hover:bg-white/[0.08]'}`}>
                    {p.label || p.name}
                  </button>
                );
              })}
            </div>
            <div className="space-y-2">
              {ids.length === 0 ? <p className="text-[12px] text-zinc-500">Choose a platform to add its link.</p> : null}
              {ids.map((pid) => {
                const pm = platforms.find((p) => p.id === pid);
                const link = (s.links || {})[pid] || (ids.length === 1 && !(s.links && Object.keys(s.links).length) ? s.url : '') || '';
                const href = safeHttpUrl(link);
                return (
                  <div key={pid} className="flex items-center gap-2">
                    <span className="w-24 shrink-0 truncate text-[12px] text-zinc-400">{pm?.label || pid}</span>
                    <div className="min-w-0 flex-1">
                      <BlurInput value={link} disabled={!active} maxLength={1000} onCommit={(v) => update(s.id, setShortLink(s, pid, v))} placeholder="https://..." />
                    </div>
                    {href ? <a href={href} target="_blank" rel="noopener noreferrer" className="text-zinc-400 hover:text-white" title="Open link"><Icon name="link" /></a> : null}
                  </div>
                );
              })}
            </div>
          </div>
          <div className="max-w-xs">
            <label className={label}>Publish date and time</label>
            <input type="datetime-local" className={`${inputBase} [color-scheme:dark]`} disabled={!active} value={toLocalInput(s.publish_at)} onChange={(e) => update(s.id, { publish_at: e.target.value ? fromLocalInput(e.target.value) : null })} />
          </div>
          <div className="border-t border-white/[0.04] pt-1 text-[11px] text-zinc-500">{s.publish_at ? `Publish: ${formatStamp(s.publish_at)}` : 'No publish time set'}</div>
        </>
      ) : null}
    </div>
  );
}

export function ShortsPanel({ row, actor, patch, mode = 'edit', platforms = PLATFORMS }) {
  const active = !!actor && actor.active !== false;
  const shorts = row.shorts || [];
  const [form, setForm] = useState({ title: '', description: '', onVideoText: '' });
  const [error, setError] = useState('');
  const update = (id, p) => patch({ shorts: shorts.map((s) => (s.id === id ? { ...s, ...p } : s)) });
  const remove = (id) => patch({ shorts: shorts.filter((x) => x.id !== id) });
  const add = () => {
    const err = shortError(form);
    if (err) { setError(err); return; }
    const n = shorts.reduce((m, s, i) => Math.max(m, s.n || i + 1), 0) + 1;
    const defaults = row.target_platforms && row.target_platforms.length > 0 ? row.target_platforms : [];
    patch({ shorts: [...shorts, makeShort(form, n, uid(), defaults)] });
    setForm({ title: '', description: '', onVideoText: '' });
    setError('');
  };
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  return (
    <section>
      <div className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">Short Content ({shorts.length})</div>
      <div className="space-y-2">
        {shorts.map((s, i) => <ShortCard key={s.id} row={row} s={s} i={i} mode={mode} active={active} platforms={platforms} update={update} remove={remove} />)}
        {shorts.length === 0 ? (
          <p className="text-[13px] text-zinc-600">{mode === 'edit' ? 'No short content yet.' : 'No short content yet. The editor adds shorts in the Post-Production tab.'}</p>
        ) : null}
      </div>
      {mode === 'edit' ? (
        <div className="mt-4 space-y-3 rounded-xl border border-white/[0.08] bg-white/[0.02] p-4">
          <div className="text-[12px] font-semibold text-zinc-300">Add Short Content</div>
          <div>
            <label className={label}>Title</label>
            <input className={inputBase} disabled={!active} maxLength={150} value={form.title} onChange={set('title')} placeholder="Short title" />
          </div>
          <div>
            <label className={label}>Description</label>
            <textarea rows={2} className={`${inputBase} resize-y`} disabled={!active} maxLength={2000} value={form.description} onChange={set('description')} placeholder="Caption or social copy" />
          </div>
          <div>
            <label className={label}>Text on the video</label>
            <input className={inputBase} disabled={!active} maxLength={200} value={form.onVideoText} onChange={set('onVideoText')} placeholder="Text shown on the video" />
          </div>
          {error ? <p className="text-[12px] text-red-400">{error}</p> : null}
          <button type="button" className={`${btnPrimary} w-full`} disabled={!active} onClick={add}><Icon name="plus" /> Add Short Content</button>
        </div>
      ) : null}
    </section>
  );
}
