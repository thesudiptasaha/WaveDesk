'use client';

import React, { useState } from 'react';
import { SETUP_LABELS as L, LOCATION_LABELS as LL } from '../../utils/constants';
import { locationNames, locationError } from '../../lib/locations';
import { inputBase, btnPrimary, ConfirmDialog } from './Shared';
import { currentSetupTab } from '../../lib/setup';
import { PageHeader, FilterChip } from './ProductionPage';
import { ModalInlineContext } from './Shared';
import { PodcastsPage } from './PodcastsPage';
import { AddChannelModal, AddPlatformModal, AdvertisersModal, TeamModal, PhotoTemplatesModal } from './Modals';

/* The old pop-up forms are drawn as normal panels inside this page (ModalInlineContext).
   "Cancel" in a form clears it: the form is drawn again from scratch (the key changes). */
function ChannelsTab({ channels, onAdd }) {
  const [round, setRound] = useState(0);
  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-white/[0.08] bg-panel/80 p-5">
        <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">{L.existingChannels} ({channels.length})</div>
        {channels.length === 0 ? <p className="text-[13px] text-zinc-500">{L.noChannels}</p> : (
          <div className="flex flex-wrap gap-1.5">
            {channels.map((c) => <span key={c} className="rounded-full bg-white/[0.06] px-3 py-1 text-[12.5px] text-zinc-200">{c}</span>)}
          </div>
        )}
      </div>
      <AddChannelModal key={round} existing={channels} onClose={() => setRound((n) => n + 1)} onAdd={onAdd} />
    </div>
  );
}

function PlatformsTab({ platforms, onAdd }) {
  const [round, setRound] = useState(0);
  return <AddPlatformModal key={round} existing={platforms} onClose={() => setRound((n) => n + 1)} onAdd={onAdd} />;
}

/* Studio locations (N215): a plain list, add and remove. Only the Owner and Managers reach this tab. */
function LocationsTab({ locations, onAdd, onRemove }) {
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(null);
  const names = locationNames(locations);
  const add = async () => {
    const err = locationError(name, names);
    if (err) { setError(err); return; }
    setBusy(true);
    const msg = await onAdd(name.trim());
    setBusy(false);
    if (msg) { setError(msg); return; }
    setName('');
    setError('');
  };
  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-white/[0.08] bg-panel/80 p-5">
        <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">{LL.existing} ({locations.length})</div>
        {locations.length === 0 ? <p className="text-[13px] text-zinc-500">{LL.none}</p> : (
          <div className="flex flex-wrap gap-2">
            {locations.map((loc) => (
              <span key={loc.id} className="inline-flex items-center gap-2 rounded-full bg-white/[0.06] py-1 pl-3 pr-1.5 text-[12.5px] text-zinc-200">
                {loc.name}
                <button type="button" className="rounded-full px-2 text-[11px] text-zinc-400 hover:bg-white/10 hover:text-red-300" onClick={() => setConfirm(loc)} aria-label={`${LL.remove} ${loc.name}`}>{LL.remove}</button>
              </span>
            ))}
          </div>
        )}
        <p className="mt-3 text-[12px] text-zinc-500">{LL.hint}</p>
      </div>
      <div className="rounded-2xl border border-white/[0.08] bg-panel/80 p-5">
        <div className="flex flex-wrap gap-2">
          <input className={`${inputBase} max-w-sm`} value={name} maxLength={120} placeholder={LL.addPlaceholder} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') add(); }} />
          <button type="button" className={btnPrimary} onClick={add} disabled={busy}>{LL.add}</button>
        </div>
        {error ? <p className="mt-2 text-[12px] text-red-400">{error}</p> : null}
      </div>
      {confirm ? (
        <ConfirmDialog
          title="Remove location"
          message={`Remove "${confirm.name}" from the list? Contents that already use it keep their text.`}
          confirmLabel="Remove"
          cancelLabel="Cancel"
          onCancel={() => setConfirm(null)}
          onConfirm={async () => { const loc = confirm; setConfirm(null); await onRemove(loc); }}
        />
      ) : null}
    </div>
  );
}

export function SetupPage({ tab, tabs, onTab, onBack, actor, org, channels, platforms, locations = [], advertisers, photoTemplates, podcasts, team, staffTeam, canEditPodcasts, handlers }) {
  const current = currentSetupTab(tab, tabs);
  const noop = () => {};
  return (
    <div className="space-y-5">
      <PageHeader title={L.title} subtitle={L.subtitle} backLabel={L.backToRundown} onBack={onBack} />
      <div className="flex flex-wrap items-center gap-2">
        {tabs.map((t) => (
          <FilterChip key={t} active={current === t} label={L.tabs[t]} onClick={() => onTab(t)} />
        ))}
      </div>
      <ModalInlineContext.Provider value>
        {current === 'channels' ? <ChannelsTab channels={channels} onAdd={handlers.addChannel} /> : null}
        {current === 'templates' ? (
          <PhotoTemplatesModal templates={photoTemplates} channels={channels} actor={actor} onClose={noop} onAdd={handlers.addPhotoTemplate} onUpdate={handlers.updatePhotoTemplate} onDelete={handlers.deletePhotoTemplate} />
        ) : null}
        {current === 'platforms' ? <PlatformsTab platforms={platforms} onAdd={handlers.addPlatform} /> : null}
        {current === 'locations' ? <LocationsTab locations={locations} onAdd={handlers.addLocation} onRemove={handlers.removeLocation} /> : null}
        {current === 'sponsors' ? <AdvertisersModal advertisers={advertisers} onClose={noop} onAdd={handlers.addAdvertiser} onUpdate={handlers.updateAdvertiser} /> : null}
        {current === 'team' ? (
          <TeamModal team={staffTeam} externals={(team || []).filter((m) => m.member_type === 'external')} actor={actor} orgName={org ? org.name : ''} onClose={noop} onAdd={handlers.addMember} onUpdate={handlers.updateMember} onRemove={handlers.removeMember} onAddExternal={handlers.addExternal} onUpdateExternal={handlers.updateExternal} />
        ) : null}
      </ModalInlineContext.Provider>
      {current === 'shows' ? (
        <PodcastsPage embedded podcasts={podcasts} channels={channels} canEdit={canEditPodcasts} onBack={onBack} onAdd={handlers.addPodcast} onUpdate={handlers.changePodcast} />
      ) : null}
    </div>
  );
}
