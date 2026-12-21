'use client';

import React, { useState } from 'react';
import { SETUP_LABELS as L } from '../../utils/constants';
import { currentSetupTab } from '../../lib/setup';
import { PageHeader, FilterChip } from './ProductionPage';
import { ModalInlineContext } from './Shared';
import { PodcastsPage } from './PodcastsPage';
import { AddChannelModal, AddPlatformModal, AdvertisersModal, TeamModal, ExternalPeopleModal, PhotoTemplatesModal } from './Modals';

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

export function SetupPage({ tab, tabs, onTab, onBack, actor, org, channels, platforms, advertisers, photoTemplates, podcasts, team, staffTeam, canEditPodcasts, handlers }) {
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
        {current === 'sponsors' ? <AdvertisersModal advertisers={advertisers} onClose={noop} onAdd={handlers.addAdvertiser} onUpdate={handlers.updateAdvertiser} /> : null}
        {current === 'team' ? (
          <TeamModal team={staffTeam} actor={actor} orgName={org ? org.name : ''} onClose={noop} onAdd={handlers.addMember} onUpdate={handlers.updateMember} onRemove={handlers.removeMember} />
        ) : null}
        {current === 'external' ? <ExternalPeopleModal team={team} actor={actor} onClose={noop} onAdd={handlers.addExternal} onUpdate={handlers.updateExternal} /> : null}
      </ModalInlineContext.Provider>
      {current === 'shows' ? (
        <PodcastsPage embedded podcasts={podcasts} channels={channels} canEdit={canEditPodcasts} onBack={onBack} onAdd={handlers.addPodcast} onUpdate={handlers.changePodcast} />
      ) : null}
    </div>
  );
}
