'use client';

import { useState, useEffect, useCallback } from 'react';
import { Icon } from './Icons';
import { inputBase, btnPrimary, btnGhost, btnDanger, Avatar, Field, SelectBox, ModalShell, ConfirmDialog } from './Shared';
import { RoleBadge, DesignationPill } from './Badges';
import { PageHeader, FilterChip } from './ProductionPage';
import { isManager, isOwner, isExternal } from '../../lib/core';
import { ASSET_CATEGORIES, DIRECTORY_LABELS as D } from '../../utils/constants';
import { assetCategoryLabel, isLinkLocation, filterAssets, assetError } from '../../lib/assets';
import { fetchAssets, createAsset, updateAsset, deleteAsset } from '../../services/assetService';
import { copyText, safeHttpUrl } from '../../utils/helpers';

/* The staff and external contacts (this was the Directory window). */
function StaffDirectory({ team }) {
  const [search, setSearch] = useState('');
  const q = search.trim().toLowerCase();

  const list = (team || [])
    .filter((m) => m && m.active !== false)
    .sort((a, b) => (a.full_name || '').localeCompare(b.full_name || ''))
    .filter((m) => {
      if (!q) return true;
      const haystack = [
        m.full_name,
        m.designation,
        m.employee_id,
        m.phone,
        m.whatsapp,
        m.email,
      ];
      return haystack.some((val) => val && String(val).toLowerCase().includes(q));
    });

  return (
    <div>
      <p className="mb-3 text-[12px] text-zinc-500">{list.length} members</p>
      <input
        className={inputBase}
        placeholder="Search name, designation, ID or number"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />
      {list.length === 0 ? (
        <p className="mt-4 text-[13px] text-zinc-500">No member found</p>
      ) : (
        <div className="mt-4 space-y-6">
          {(() => {
            const staffList = list.filter((m) => !isExternal(m));
            const externalList = list.filter(isExternal);
            return (
              <>
                {staffList.length > 0 ? (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {staffList.map((m) => (
                      <div key={m.id} className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-4">
                        <div className="flex flex-wrap items-center gap-2">
                          <Avatar member={m} size="h-10 w-10" text="text-[14px]" />
                          <span className="text-[14px] font-medium text-white">{m.full_name}</span>
                          {m.nickname ? <span className="text-[12px] text-zinc-500">({m.nickname})</span> : null}
                          <RoleBadge role={m.role} />
                          <DesignationPill designation={m.designation} />
                        </div>
                        {m.role_presenter && (m.screen_name_bn || m.screen_name_en) ? <div className="mt-2 text-[12px] text-zinc-400">Screen name: {[m.screen_name_bn, m.screen_name_en].filter(Boolean).join(' · ')}</div> : null}
                        <div className="mt-3 space-y-1">
                          {m.employee_id ? <div className="text-[12px] text-zinc-400">ID: {m.employee_id}</div> : null}
                          {m.email ? (
                            <div className="text-[12px] text-zinc-400">
                              <a href={`mailto:${m.email}`} className="text-sky-400 hover:underline">
                                {m.email}
                              </a>
                            </div>
                          ) : null}
                          {m.phone ? (
                            <div className="text-[12px] text-zinc-400">
                              <a href={`tel:${m.phone}`} className="text-sky-400 hover:underline">
                                {m.phone}
                              </a>
                            </div>
                          ) : null}
                          {m.whatsapp ? (
                            <div className="text-[12px] text-zinc-400">
                              <a
                                href={`https://wa.me/${m.whatsapp.replace(/[^0-9]/g, '')}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-sky-400 hover:underline"
                              >
                                {"WhatsApp: " + m.whatsapp}
                              </a>
                            </div>
                          ) : null}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : null}

                {externalList.length > 0 ? (
                  <div>
                    <div className="mb-3 text-[12px] font-semibold uppercase tracking-wider text-zinc-500">
                      External
                    </div>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {externalList.map((m) => (
                        <div key={m.id} className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-4">
                          <div className="flex flex-wrap items-center gap-2">
                            <Avatar member={m} size="h-10 w-10" text="text-[14px]" />
                            <span className="text-[14px] font-medium text-white">{m.full_name}</span>
                            {m.nickname ? <span className="text-[12px] text-zinc-500">({m.nickname})</span> : null}
                            <span className="rounded-full bg-amber-500/15 text-amber-300 ring-1 ring-inset ring-amber-400/25 px-2 py-0.5 text-[10px] font-bold tracking-wider">
                              EXTERNAL
                            </span>
                            <DesignationPill designation={m.designation} />
                          </div>
                          {m.role_presenter && (m.screen_name_bn || m.screen_name_en) ? <div className="mt-2 text-[12px] text-zinc-400">Screen name: {[m.screen_name_bn, m.screen_name_en].filter(Boolean).join(' · ')}</div> : null}
                          <div className="mt-3 space-y-1">
                            {m.phone ? (
                              <div className="text-[12px] text-zinc-400">
                                <a href={`tel:${m.phone}`} className="text-sky-400 hover:underline">
                                  {m.phone}
                                </a>
                              </div>
                            ) : null}
                            {m.whatsapp ? (
                              <div className="text-[12px] text-zinc-400">
                                <a
                                  href={`https://wa.me/${m.whatsapp.replace(/[^0-9]/g, '')}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-sky-400 hover:underline"
                                >
                                  {"WhatsApp: " + m.whatsapp}
                                </a>
                              </div>
                            ) : null}
                            {m.external_note ? (
                              <div className="text-[12px] text-zinc-500 italic">
                                {m.external_note}
                              </div>
                            ) : null}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : null}
              </>
            );
          })()}
        </div>
      )}
    </div>
  );
}

/* The form to add or change one asset (Owner and Managers only). */
function AssetForm({ asset, onClose, onSave }) {
  const [f, setF] = useState({
    title: asset ? asset.title : '',
    category: asset ? asset.category : 'graphics',
    location: asset ? asset.location : '',
    note: asset ? asset.note || '' : '',
  });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k, v) => setF((p) => ({ ...p, [k]: v }));
  const submit = async () => {
    const err = assetError(f);
    if (err) { setError(err); return; }
    setBusy(true);
    const msg = await onSave({ title: f.title.trim(), category: f.category, location: f.location.trim(), note: f.note.trim() || null });
    setBusy(false);
    if (msg) setError(msg);
  };
  return (
    <ModalShell
      title={asset ? 'Change asset' : 'Add asset'}
      onClose={onClose}
      footer={
        <>
          <button type="button" className={btnGhost} onClick={onClose} disabled={busy}>Cancel</button>
          <button type="button" className={btnPrimary} onClick={submit} disabled={busy}>{busy ? 'Saving…' : 'Save'}</button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="Title">
          <input className={inputBase} value={f.title} maxLength={150} autoFocus placeholder="Lower thirds, Archive 2019, Editing software..." onChange={(e) => set('title', e.target.value)} />
        </Field>
        <Field label="Category">
          <SelectBox value={f.category} onChange={(v) => set('category', v)} options={ASSET_CATEGORIES} />
        </Field>
        <Field label="Folder path or link" hint="people copy this">
          <input className={`${inputBase} font-mono`} value={f.location} maxLength={1000} placeholder="D:\Graphics\LowerThirds   or   https://..." onChange={(e) => set('location', e.target.value)} />
        </Field>
        <Field label="Note" hint="optional">
          <textarea className={`${inputBase} min-h-[80px]`} value={f.note} maxLength={2000} placeholder="Which computer, who keeps it, what is inside" onChange={(e) => set('note', e.target.value)} />
        </Field>
        {error ? <p className="text-[12px] text-red-400">{error}</p> : null}
      </div>
    </ModalShell>
  );
}

function AssetCard({ asset, canManage, onEdit, onDelete }) {
  const [copied, setCopied] = useState(false);
  const link = isLinkLocation(asset.location) ? safeHttpUrl(asset.location) : '';
  const copy = async () => {
    const ok = await copyText(asset.location);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  };
  return (
    <div className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="text-[14px] font-semibold text-white">{asset.title}</div>
          <span className="mt-1 inline-flex rounded-full bg-white/[0.06] px-2 py-0.5 text-[10.5px] font-semibold uppercase tracking-wider text-zinc-400">{assetCategoryLabel(asset.category)}</span>
        </div>
        {canManage ? (
          <div className="flex shrink-0 items-center gap-1">
            <button type="button" onClick={() => onEdit(asset)} className="rounded-md p-1.5 text-zinc-500 transition hover:bg-white/[0.06] hover:text-zinc-200" title="Change" aria-label="Change asset"><Icon name="edit" className="h-4 w-4" /></button>
            <button type="button" onClick={() => onDelete(asset)} className="rounded-md p-1.5 text-zinc-500 transition hover:bg-white/[0.06] hover:text-red-400" title="Delete" aria-label="Delete asset"><Icon name="trash" className="h-4 w-4" /></button>
          </div>
        ) : null}
      </div>
      <div className="mt-3 flex items-center gap-2 rounded-xl border border-white/[0.08] bg-black/30 px-3 py-2">
        <code className="min-w-0 flex-1 select-all break-all font-mono text-[12.5px] text-zinc-200">{asset.location}</code>
        <button type="button" onClick={copy} className={`${btnGhost} !px-3 !py-1 !text-[12px] shrink-0 ${copied ? '!border-emerald-400/40 !text-emerald-300' : ''}`}>
          <Icon name={copied ? 'check' : 'copy'} className="h-3.5 w-3.5" />
          {copied ? 'Copied!' : 'Copy'}
        </button>
        {link ? (
          <a href={link} target="_blank" rel="noopener noreferrer" className={`${btnGhost} !px-3 !py-1 !text-[12px] shrink-0`}>Open</a>
        ) : null}
      </div>
      {asset.note ? <p className="mt-2 whitespace-pre-wrap text-[12.5px] leading-relaxed text-zinc-400">{asset.note}</p> : null}
    </div>
  );
}

/* The Digital Asset Directory: where the shared files of the station are kept. Everybody reads; Owner and Managers change. */
function AssetsPanel({ actor }) {
  const canManage = !!actor && (isManager(actor) || isOwner(actor));
  const [assets, setAssets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [form, setForm] = useState(null);
  const [confirm, setConfirm] = useState(null);

  const load = useCallback(async () => {
    const res = await fetchAssets();
    setAssets(res.data || []);
    setLoadError(res.error ? res.error.message || 'Could not load the assets' : '');
    setLoading(false);
  }, []);
  useEffect(() => { load(); }, [load]);

  const save = async (fields) => {
    const res = form && form.id ? await updateAsset(form.id, fields) : await createAsset(fields);
    if (res.error) return res.error.message || 'Could not save';
    setForm(null);
    await load();
    return '';
  };
  const remove = async () => {
    const a = confirm;
    setConfirm(null);
    const res = await deleteAsset(a.id);
    if (res.error) { setLoadError(res.error.message || 'Could not delete'); return; }
    await load();
  };

  const shown = filterAssets(assets, { search, category });
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-2xl text-[12px] text-zinc-500">{D.assetsHint}</p>
        {canManage ? <button type="button" className={`${btnPrimary} !px-3 !py-1.5 !text-[12px]`} onClick={() => setForm({})}>{D.addAsset}</button> : null}
      </div>
      <input className={inputBase} placeholder={D.searchAssets} value={search} onChange={(e) => setSearch(e.target.value)} />
      <div className="flex flex-wrap gap-2">
        <FilterChip active={category === 'all'} label={D.allCategories} onClick={() => setCategory('all')} />
        {ASSET_CATEGORIES.filter((c) => assets.some((a) => a.category === c.value)).map((c) => (
          <FilterChip key={c.value} active={category === c.value} label={c.label} count={assets.filter((a) => a.category === c.value).length} onClick={() => setCategory(c.value)} />
        ))}
      </div>
      {loadError ? <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-[13px] text-red-200">{loadError}</div> : null}
      {loading ? (
        <p className="py-10 text-center text-[13px] text-zinc-500">Loading…</p>
      ) : shown.length === 0 ? (
        <p className="rounded-2xl border border-white/[0.08] bg-panel/80 px-6 py-12 text-center text-[13px] text-zinc-500">
          {assets.length === 0 ? (canManage ? D.assetsEmptyManager : D.assetsEmpty) : 'Nothing found.'}
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {shown.map((a) => <AssetCard key={a.id} asset={a} canManage={canManage} onEdit={setForm} onDelete={setConfirm} />)}
        </div>
      )}
      {form ? <AssetForm asset={form.id ? form : null} onClose={() => setForm(null)} onSave={save} /> : null}
      {confirm ? (
        <ConfirmDialog
          title="Delete asset"
          message={`Delete "${confirm.title}" from the directory? The files themselves are not touched.`}
          confirmLabel="Delete"
          cancelLabel="Cancel"
          onCancel={() => setConfirm(null)}
          onConfirm={remove}
        />
      ) : null}
    </div>
  );
}

export function DirectoryPage({ team, actor, onBack }) {
  const [tab, setTab] = useState('staff');
  return (
    <div className="space-y-5">
      <PageHeader title={D.pageTitle} subtitle={D.pageSubtitle} backLabel={D.backToRundown} onBack={onBack} />
      <div className="flex items-center gap-2">
        <FilterChip active={tab === 'staff'} label={D.tabStaff} onClick={() => setTab('staff')} />
        <FilterChip active={tab === 'assets'} label={D.tabAssets} onClick={() => setTab('assets')} />
      </div>
      {tab === 'staff' ? <StaffDirectory team={team} /> : <AssetsPanel actor={actor} />}
    </div>
  );
}
