'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { inputBase, btnPrimary, btnGhost } from './Shared';
import { PersonSelect } from './PersonPicker';
import { eligibleMembers } from '../../lib/core';
import { summarizeEntries, entryEditorChange, entryCounts, canMakeFieldEntry, canDeleteFieldEntry } from '../../lib/fieldEntries';
import { fetchFieldEntries, fetchEntryClips, updateFieldEntry, setClipsEditor, renameClipsPlace, deleteFieldEntry } from '../../services/fieldEntryService';

/* The entries tab of the Field entry window (N228): the entries of the last days with their clips counted;
   change the editor of the whole entry, edit the place and note, delete an entry (Owner and Managers; its clips stay). */
export default function FieldEntryList({ orgId, team, actor, notify, errText, onPatchRows }) {
  const editors = eligibleMembers(team, 'role_video_editor');
  const [entries, setEntries] = useState(null);
  const [open, setOpen] = useState(null); // { id, mode: 'editor' | 'edit' | 'delete' }
  const [draft, setDraft] = useState({});
  const [busy, setBusy] = useState(false);
  /* the page's notify and errText are new functions on every render; keep the latest in a ref so the list is not reloaded each time */
  const msg = useRef({ notify, errText });
  msg.current = { notify, errText };

  const load = useCallback(async () => {
    const { notify, errText } = msg.current;
    const e = await fetchFieldEntries(orgId);
    if (e.error) {
      notify(`Could not load the entries: ${errText(e.error)}`, 'error');
      setEntries([]);
      return;
    }
    const c = await fetchEntryClips(e.data.map((x) => x.id));
    if (c.error) notify(`Could not load the clips: ${errText(c.error)}`, 'error');
    setEntries(summarizeEntries(e.data, c.data));
  }, [orgId]);

  useEffect(() => {
    load();
  }, [load]);

  const start = (entry, mode) => {
    setOpen({ id: entry.id, mode });
    setDraft({ editor: entry.video_editor || '', place: entry.place || '', note: entry.note || '' });
  };

  const applyEditor = async (entry) => {
    if (busy) return;
    setBusy(true);
    const next = String(draft.editor || '').trim();
    const { ids, kept } = entryEditorChange(entry.clips, entry.video_editor);
    const res = await updateFieldEntry(entry.id, { video_editor: next || null });
    if (res.error) {
      setBusy(false);
      notify(`Could not change the editor: ${errText(res.error)}`, 'error');
      return;
    }
    const clipRes = await setClipsEditor(ids, next);
    setBusy(false);
    if (clipRes.error) {
      notify(`Entry saved, but the clips were not changed: ${errText(clipRes.error)}`, 'error');
    } else {
      if (onPatchRows) onPatchRows(ids, { video_editor: next || null });
      notify(`Video Editor is now ${next || 'empty'} for ${ids.length} clip${ids.length === 1 ? '' : 's'}${kept ? `; ${kept} kept their own editor or are already editing` : ''}`, 'success');
    }
    setOpen(null);
    load();
  };

  const applyEdit = async (entry) => {
    if (busy) return;
    const place = String(draft.place || '').trim();
    if (!place) {
      notify('Write the place or event', 'error');
      return;
    }
    setBusy(true);
    const res = await updateFieldEntry(entry.id, { place, note: String(draft.note || '').trim() || null });
    if (res.error) {
      setBusy(false);
      notify(`Could not save: ${errText(res.error)}`, 'error');
      return;
    }
    let moved = [];
    if (place !== entry.place) {
      const r = await renameClipsPlace(entry.id, entry.place, place);
      if (r.error) notify(`Entry saved, but the clips keep the old Location: ${errText(r.error)}`, 'error');
      else moved = (r.data || []).map((x) => x.id);
    }
    setBusy(false);
    if (moved.length && onPatchRows) onPatchRows(moved, { shoot_location: place });
    notify('Entry saved', 'success');
    setOpen(null);
    load();
  };

  const applyDelete = async (entry) => {
    if (busy) return;
    setBusy(true);
    const res = await deleteFieldEntry(entry.id);
    setBusy(false);
    if (res.error) {
      notify(`Could not delete: ${errText(res.error)}`, 'error');
      return;
    }
    if (onPatchRows) onPatchRows(entry.clips.map((c) => c.id), { field_entry_id: null });
    notify('Entry deleted; its clips stay as normal contents', 'success');
    setOpen(null);
    load();
  };

  if (entries === null) return <p className="p-4 text-[13px] text-zinc-500">Loading…</p>;
  if (entries.length === 0) return <p className="p-4 text-[13px] text-zinc-500">No field entries yet. Use the "New entry" tab.</p>;
  const canEditEntry = canMakeFieldEntry(actor);
  const canDelete = canDeleteFieldEntry(actor);

  return (
    <div className="space-y-2.5 p-1 sm:p-2">
      {entries.map((e) => {
        const mode = open && open.id === e.id ? open.mode : '';
        return (
          <div key={e.id} className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-3">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
              <div className="text-[14px] font-semibold text-white">{e.place}</div>
              <div className="text-[12px] text-zinc-500">{e.entry_date}{e.channel ? ` · ${e.channel}` : ''}</div>
            </div>
            <div className="mt-1 text-[12.5px] text-zinc-400">{entryCounts(e)}</div>
            <div className="mt-0.5 text-[12px] text-zinc-500">
              Journalist: {e.multimedia_journalist || 'not set'} · Video Editor: {e.video_editor || 'not set'}
            </div>
            {e.note ? <div className="mt-0.5 text-[12px] text-zinc-500">Note: {e.note}</div> : null}

            {canEditEntry && !mode ? (
              <div className="mt-2 flex flex-wrap gap-2">
                <button className={btnGhost} onClick={() => start(e, 'editor')}>Change editor</button>
                <button className={btnGhost} onClick={() => start(e, 'edit')}>Edit place and note</button>
                {canDelete ? <button className={`${btnGhost} !text-red-300`} onClick={() => start(e, 'delete')}>Delete entry</button> : null}
              </div>
            ) : null}

            {mode === 'editor' ? (
              <div className="mt-2.5 space-y-2">
                <PersonSelect value={draft.editor} onChange={(name) => setDraft((d) => ({ ...d, editor: name }))} members={editors} team={team} placeholder="Select video editor" />
                <p className="text-[11.5px] text-zinc-500">
                  Applies to the clips that are not editing yet and still have the old editor. Clips with their own editor, or already editing, are not changed.
                </p>
                <div className="flex gap-2">
                  <button className={btnPrimary} disabled={busy} onClick={() => applyEditor(e)}>{busy ? 'Saving…' : 'Apply to the entry'}</button>
                  <button className={btnGhost} disabled={busy} onClick={() => setOpen(null)}>Cancel</button>
                </div>
              </div>
            ) : null}

            {mode === 'edit' ? (
              <div className="mt-2.5 space-y-2">
                <input value={draft.place} onChange={(ev) => setDraft((d) => ({ ...d, place: ev.target.value.slice(0, 150) }))} className={inputBase} aria-label="Place or event" />
                <input value={draft.note} onChange={(ev) => setDraft((d) => ({ ...d, note: ev.target.value.slice(0, 300) }))} placeholder="Note (optional)" className={inputBase} aria-label="Note" />
                <p className="text-[11.5px] text-zinc-500">Clips that still show the old place as their Location get the new place.</p>
                <div className="flex gap-2">
                  <button className={btnPrimary} disabled={busy} onClick={() => applyEdit(e)}>{busy ? 'Saving…' : 'Save'}</button>
                  <button className={btnGhost} disabled={busy} onClick={() => setOpen(null)}>Cancel</button>
                </div>
              </div>
            ) : null}

            {mode === 'delete' ? (
              <div className="mt-2.5 space-y-2">
                <p className="text-[12.5px] text-red-300">Delete this entry? Its {e.total} clip{e.total === 1 ? '' : 's'} stay as normal contents; only the link to the entry is removed.</p>
                <div className="flex gap-2">
                  <button className={`${btnGhost} !text-red-300`} disabled={busy} onClick={() => applyDelete(e)}>{busy ? 'Deleting…' : 'Yes, delete the entry'}</button>
                  <button className={btnGhost} disabled={busy} onClick={() => setOpen(null)}>Cancel</button>
                </div>
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
