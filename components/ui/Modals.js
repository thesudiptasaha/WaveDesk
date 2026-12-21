'use client';

import { useState, useMemo, useRef, useEffect } from 'react';
import { Icon, LockIcon } from './Icons';
import { inputBase, inputLocked, btnPrimary, btnGhost, btnDanger, Avatar, Field, SelectBox, ModalShell, Toggle, FullScreenCard, BlurInput, ConfirmDialog } from './Shared';
import { RoleBadge, DesignationPill } from './Badges';
import { PersonSelect } from './PersonPicker';
import {
  DEFAULT_CHANNELS, CONTENT_TYPES, CONTENT_TYPE_HINT, PLATFORMS, PERMISSIONS, ROLE_LIST, ACCESS_LIST, ROLE_LABEL,
  isManager, isOwner, can, toLocalInput, fromLocalInput, formatDay, formatTime, 
  SLUG_MAX, normalizeSlugInput, pad, formatStamp, startOfDay, addDays, sameDay, shortsInRange,
  normalizeRow, presenterMembers, eligibleMembers, typeHasScript,
  typeIsCard, photoCardMissing, photoCardSlugFrom,
  isExternal, canManageExternals, normalizePhone,
  canManagePhotoTemplates, PHOTO_FIELD_TYPES, getPublishedLinks,
  canRescheduleRow
} from '../../lib/core';

import { downloadUserReport } from '../../services/exportService';
import { supabase } from '../../services/supabase';
import { resizeToJpeg } from '../../utils/helpers';
import { fetchAllPages } from '../../utils/fetchAll';
import { fetchNextNumber } from '../../services/podcastService';
import { sortPodcasts, parseSeasonEpisode } from '../../lib/podcasts';

function NewContentModal({ channels, team, defaultDate, actor, onClose, onCreate, photoTemplates = [], platforms = PLATFORMS, onRunAction, notify, initialType = '', podcasts = [] }) {
  const conceptMembers = eligibleMembers(team, 'role_concept_creator');
  const writerMembers = eligibleMembers(team, 'role_research_script_writer');
  const multimediaMembers = eligibleMembers(team, 'role_multimedia_journalist');
  const presenterMembersList = presenterMembers(team);
  const okPres = can(actor, 'can_assign_presenter');
  const initialTime = () => {
    const d = new Date(defaultDate);
    const now = new Date();
    d.setHours(sameDay(d, now) ? Math.min(now.getHours() + 1, 23) : 10, 0, 0, 0);
    return toLocalInput(d.toISOString());
  };
  const [f, setF] = useState({
    content_type: initialType || '',
    channel: '',
    when: initialTime(),
    slug_name: '',
    title: '',
    thumbnail_text: '',
    concept_creator: (actor && conceptMembers.some((m) => m.full_name === actor.full_name)) ? actor.full_name : '',
    writer: (actor && writerMembers.some((m) => m.full_name === actor.full_name)) ? actor.full_name : '',
    presenter_name: '',
    multimedia_journalist: (actor && actor.role_multimedia_journalist === true) ? actor.full_name : '',
    script: '',
    template_id: '',
    card_fields: {},
    card_source: '',
    post_caption: '',
    designer_instructions: '',
    target_platforms: ['facebook'],
    podcast_id: '',
    season: '',
    episode: '',
  });
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [slugTouched, setSlugTouched] = useState(false);
  const [conceptTouched, setConceptTouched] = useState(false);
  const [showScript, setShowScript] = useState(false);
  const [cardMissingText, setCardMissingText] = useState('');

  const isCard = typeIsCard(f.content_type);
  const isPodcast = f.content_type === 'PODCAST';
  const podcastRef = useRef('');
  const podcastOptions = useMemo(() => sortPodcasts(podcasts).filter((p) => p.active !== false).map((p) => ({ value: p.id, label: p.name })), [podcasts]);
  const currentTemplate = isCard ? (photoTemplates || []).find((t) => String(t.id) === String(f.template_id)) : null;

  const set = (k, v) => setF((p) => ({ ...p, [k]: v }));
  const onTitle = (v) => setF((p) => ({ ...p, title: v, slug_name: (slugTouched || p.content_type === 'PODCAST') ? p.slug_name : normalizeSlugInput(v).slice(0, SLUG_MAX) }));

  const onContentTypeChange = (t) => {
    setF((p) => {
      const nextIsCard = typeIsCard(t);
      const wasPodcast = p.content_type === 'PODCAST';
      return {
        ...p,
        content_type: t,
        ...((t === 'PODCAST') !== wasPodcast ? { podcast_id: '', season: '', episode: '', slug_name: '' } : {}),
        ...(nextIsCard ? {
          template_id: '',
          card_fields: {},
          target_platforms: p.target_platforms && p.target_platforms.length > 0 ? p.target_platforms : ['facebook'],
        } : {}),
      };
    });
  };

  /* Choosing a podcast fills the Slug name, its default channel, and the next season and episode (all can be changed). */
  const onPodcastChange = async (id) => {
    const pod = (podcasts || []).find((x) => x.id === id);
    podcastRef.current = id;
    setF((p) => ({
      ...p,
      podcast_id: id,
      season: '',
      episode: '',
      slug_name: pod ? pod.name : '',
      channel: pod && pod.default_channel && channels.includes(pod.default_channel) ? pod.default_channel : p.channel,
    }));
    if (!id) return;
    const { data } = await fetchNextNumber(id);
    if (podcastRef.current !== id) return;
    setF((p) => (p.podcast_id === id && p.season === '' && p.episode === '' ? { ...p, season: String(data.season), episode: String(data.episode) } : p));
  };

  const onChannelChange = (ch) => {
    setF((p) => {
      const card = typeIsCard(p.content_type);
      return {
        ...p,
        channel: ch,
        ...(card ? { template_id: '', card_fields: {} } : {}),
      };
    });
  };

  const onTemplateChange = (tplId) => {
    const selectedTemplate = (photoTemplates || []).find((t) => String(t.id) === String(tplId));
    setF((p) => {
      let nextSlug = p.slug_name;
      if (!slugTouched && selectedTemplate) {
        nextSlug = photoCardSlugFrom(selectedTemplate, {});
      }
      return {
        ...p,
        template_id: tplId,
        card_fields: {},
        slug_name: nextSlug,
        title: nextSlug,
      };
    });
  };

  const onCardFieldChange = (key, val) => {
    const nextFields = { ...(f.card_fields || {}), [key]: val };
    setF((p) => {
      let nextSlug = p.slug_name;
      if (!slugTouched && currentTemplate) {
        nextSlug = photoCardSlugFrom(currentTemplate, nextFields);
      }
      return {
        ...p,
        card_fields: nextFields,
        slug_name: nextSlug,
        title: nextSlug,
      };
    });
  };

  const slugLen = f.slug_name.length;
  const errors = {
    content_type: f.content_type ? '' : 'Choose a content type',
    channel: f.channel ? '' : 'Choose a channel',
    when: '',
    slug_name: f.slug_name.trim() ? '' : 'Slug name is required',
    title: isCard ? '' : (f.title.trim() ? '' : 'Title is required'),
    template_id: isCard && !f.template_id ? 'Choose a template' : '',
    podcast_id: isPodcast && !f.podcast_id ? 'Choose the podcast' : '',
    season: isPodcast && !parseSeasonEpisode(f.season) ? 'Season must be a number, 1 or more' : '',
    episode: isPodcast && !parseSeasonEpisode(f.episode) ? 'Episode must be a number, 1 or more' : '',
  };
  const valid = Object.values(errors).every((e) => !e);
  const showErr = (k) => (tried && errors[k] ? <p className="mt-1.5 text-[12px] text-red-400">{errors[k]}</p> : null);

  const submit = async () => {
    setTried(true);
    if (!valid || busy) return;
    setBusy(true);
    const hasScript = typeHasScript(f.content_type);
    const ok = await onCreate({
      content_type: f.content_type,
      channel: f.channel,
      scheduled_publish_time: fromLocalInput(f.when),
      slug_name: f.slug_name.trim(),
      title: f.title.trim(),
      thumbnail_text: f.thumbnail_text.trim(),
      concept_creator: hasScript ? f.concept_creator : '',
      writer: hasScript ? f.writer : '',
      presenter_name: hasScript ? f.presenter_name : '',
      multimedia_journalist: f.content_type === 'UNCUT' ? (f.multimedia_journalist || '') : '',
      script: hasScript ? f.script : '',
      ...(isPodcast ? { podcast_id: f.podcast_id, season: parseSeasonEpisode(f.season), episode: parseSeasonEpisode(f.episode) } : {}),
    });
    setBusy(false);
    if (ok) onClose();
  };

  const handleSaveCard = async (mode) => {
    setTried(true);
    setCardMissingText('');
    if (busy) return;

    if (!f.channel || !f.template_id || !f.slug_name.trim()) {
      if (!f.template_id) setCardMissingText('Choose a template first');
      return;
    }

    const cleanFields = {};
    if (currentTemplate && Array.isArray(currentTemplate.fields)) {
      for (const fld of currentTemplate.fields) {
        const val = f.card_fields && f.card_fields[fld.key] != null ? String(f.card_fields[fld.key]).trim() : '';
        cleanFields[fld.key] = val;
      }
    }

    const cardRow = {
      content_type: 'PHOTO CARD',
      channel: f.channel,
      slug_name: f.slug_name.trim(),
      title: f.slug_name.trim(),
      scheduled_publish_time: new Date().toISOString(),
      template_id: Number(f.template_id),
      card_fields: cleanFields,
      card_source: (f.card_source || '').trim(),
      post_caption: f.post_caption || '',
      designer_instructions: f.designer_instructions || '',
      target_platforms: f.target_platforms && f.target_platforms.length > 0 ? f.target_platforms : ['facebook'],
      concept_creator: '',
      writer: '',
      presenter_name: '',
      multimedia_journalist: '',
      script: '',
    };

    if (mode === 'submit') {
      const missing = photoCardMissing(cardRow, currentTemplate);
      if (missing.length > 0) {
        setCardMissingText(`Fill first: ${missing.join(', ')}`);
        return;
      }
    }

    setBusy(true);
    let saved = null;
    try {
      saved = await onCreate(cardRow);
    } catch (e) {
      saved = null;
    }
    if (!saved) {
      setBusy(false);
      return;
    }

    if (mode === 'submit') {
      let submitOk = false;
      try {
        if (onRunAction) {
          const res = await onRunAction(saved, { id: 'submit_card', label: 'Submit to Design', to: 'Requested' });
          submitOk = res !== false;
        }
      } catch (e) {
        submitOk = false;
      }
      if (!submitOk) {
        const msg = 'Card saved as draft, but could not be submitted. Open it and press Submit to design.';
        if (typeof notify === 'function') notify(msg, 'error');
        else alert(msg);
      }
    }

    setBusy(false);
    onClose();
  };

  const channelTemplates = isCard && f.channel ? (photoTemplates || []).filter((t) => t.active && t.channel === f.channel) : [];
  const templateOptions = channelTemplates.map((t) => ({ value: String(t.id), label: `#${t.number} · ${t.name}` }));

  return (
    <ModalShell
      title="New Content"
      subtitle="Fill in the basics. You can add the rest later."
      onClose={onClose}
      full
      footer={
        isCard ? (
          <div className="flex flex-col items-end gap-1.5 w-full sm:w-auto">
            <div className="flex items-center gap-2">
              <button className={btnGhost} onClick={onClose} disabled={busy}>
                Cancel
              </button>
              <button
                className={btnGhost}
                disabled={busy}
                onClick={() => handleSaveCard('draft')}
              >
                {busy ? 'Saving…' : 'Save as draft'}
              </button>
              <button
                className={btnPrimary}
                disabled={busy}
                onClick={() => handleSaveCard('submit')}
              >
                {busy ? 'Submitting…' : 'Submit to design'}
              </button>
            </div>
            {cardMissingText ? (
              <p className="text-[12px] text-red-400">{cardMissingText}</p>
            ) : null}
          </div>
        ) : (
          <>
            <button className={btnGhost} onClick={onClose}>
              Cancel
            </button>
            <button className={btnPrimary} disabled={busy} onClick={submit}>
              {busy ? 'Creating…' : 'Create content'}
            </button>
          </>
        )
      }
    >
      <div className="flex flex-col gap-6 lg:grid lg:min-h-[540px] lg:flex-1 lg:grid-cols-[440px_minmax(0,1fr)] lg:gap-0">
        <div className="contents border-white/[0.06] bg-white/[0.02] lg:flex lg:flex-col lg:gap-7 lg:border-r lg:px-7 lg:py-6">
          <div className="order-1">
            <div className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">Content details</div>
            <div className="space-y-4">
              <div>
                <div className="mb-2 text-[12px] font-medium text-zinc-400">Content type *</div>
                <div className="flex flex-wrap gap-2">
                  {CONTENT_TYPES.map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => onContentTypeChange(t)}
                      className={`rounded-full border px-3.5 py-1.5 text-[12px] font-semibold tracking-wide transition ${
                        f.content_type === t ? 'border-sky-400/60 bg-sky-500/15 text-sky-200' : 'border-white/[0.08] bg-white/[0.03] text-zinc-400 hover:bg-white/[0.07]'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
                {f.content_type ? <p className="mt-1.5 text-[12px] text-zinc-500">Workflow: {CONTENT_TYPE_HINT[f.content_type]}</p> : null}
                {showErr('content_type')}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-1">
                <Field label="Channel *">
                  <SelectBox value={f.channel} onChange={onChannelChange} options={channels} placeholder="Select channel" />
                  {showErr('channel')}
                </Field>

                {isCard ? (
                  <>
                    <Field label="Template *">
                      <SelectBox
                        value={f.template_id}
                        onChange={onTemplateChange}
                        options={templateOptions}
                        placeholder={
                          !f.channel
                            ? 'Choose a channel first'
                            : templateOptions.length === 0
                            ? 'No templates for this channel'
                            : 'Select template'
                        }
                        disabled={!f.channel || templateOptions.length === 0}
                      />
                      {showErr('template_id')}
                    </Field>

                    <Field label="Target platforms">
                      <div className="flex flex-wrap gap-2">
                        {(platforms || PLATFORMS).map((p) => {
                          const on = (f.target_platforms || []).includes(p.id);
                          return (
                            <button
                              key={p.id}
                              type="button"
                              onClick={() => {
                                const cur = f.target_platforms || [];
                                const next = on ? cur.filter((x) => x !== p.id) : [...cur, p.id];
                                set('target_platforms', next);
                              }}
                              className={`rounded-full border px-3 py-1.5 text-[12px] transition ${
                                on
                                  ? 'border-sky-400/50 bg-sky-500/15 text-sky-200'
                                  : 'border-white/[0.08] bg-white/[0.03] text-zinc-400 hover:bg-white/[0.08]'
                              }`}
                            >
                              {p.label || p.name || p.id}
                            </button>
                          );
                        })}
                      </div>
                    </Field>
                  </>
                ) : (
                  <Field label="Publish date & time" hint="optional">
                    <input type="datetime-local" value={f.when} onChange={(e) => set('when', e.target.value)} className={`${inputBase} [color-scheme:dark]`} />
                    <p className="mt-1.5 text-[11.5px] text-zinc-600">Leave empty to keep it in the On hold & unscheduled list</p>
                    {showErr('when')}
                  </Field>
                )}
              </div>
            </div>
          </div>

          {!isCard ? (
            <div className="order-3">
              <div className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">People</div>
              <div className="space-y-4">
                {f.content_type === 'UNCUT' ? (
                  <Field label="Multimedia Journalist">
                    <PersonSelect value={f.multimedia_journalist} onChange={(name) => set('multimedia_journalist', name)} members={multimediaMembers} team={team} placeholder="Select multimedia journalist" />
                  </Field>
                ) : (
                  <>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-1">
                      <Field label="Concept Creator" hint="same as the writer until you change it">
                        <PersonSelect value={f.concept_creator} onChange={(name) => { setConceptTouched(true); set('concept_creator', name); }} members={conceptMembers} team={team} placeholder="Select concept creator" />
                      </Field>
                      <Field label="Research & Script Writer">
                        <PersonSelect value={f.writer} onChange={(name) => setF((p) => ({ ...p, writer: name, concept_creator: conceptTouched ? p.concept_creator : name }))} members={writerMembers} team={team} placeholder="Select research & script" />
                      </Field>
                    </div>
                    <Field label="Presenter" hint="optional" locked={!okPres} lockMessage={'You need the "Assign Presenter" permission'}>
                      <PersonSelect value={f.presenter_name} onChange={(name) => set('presenter_name', name)} members={presenterMembersList} team={team} placeholder="Select presenter" disabled={!okPres} />
                    </Field>
                  </>
                )}
              </div>
            </div>
          ) : null}
        </div>

        <div className="order-2 flex flex-col gap-4 lg:px-8 lg:py-6">
          <div className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-zinc-500 lg:hidden">
            {isCard ? 'Card Details' : 'Story'}
          </div>
          {isPodcast ? (
            <>
              <Field label="Podcast *" hint="the name becomes the Slug name" className="[&>span]:!text-sky-300 [&>span]:!font-bold">
                <SelectBox
                  value={f.podcast_id}
                  onChange={onPodcastChange}
                  options={podcastOptions}
                  placeholder={podcastOptions.length === 0 ? 'No podcast yet - add one in Setup > Podcasts' : 'Select podcast'}
                  disabled={podcastOptions.length === 0}
                />
                {showErr('podcast_id')}
              </Field>
              {f.podcast_id ? (
                <div className="grid grid-cols-2 gap-4">
                  <Field label="Season *" hint="filled for you, can be changed">
                    <input value={f.season} onChange={(e) => set('season', e.target.value.replace(/[^0-9]/g, '').slice(0, 4))} inputMode="numeric" className={inputBase} />
                    {showErr('season')}
                  </Field>
                  <Field label="Episode *" hint="filled for you, can be changed">
                    <input value={f.episode} onChange={(e) => set('episode', e.target.value.replace(/[^0-9]/g, '').slice(0, 4))} inputMode="numeric" className={inputBase} />
                    {showErr('episode')}
                  </Field>
                </div>
              ) : null}
            </>
          ) : (
          <Field label="Slug name *" hint={isCard ? "filled from template, you can edit it" : "filled from the title, you can edit it"} className="[&>span]:!text-sky-300 [&>span]:!font-bold">
            <div className="relative">
              <input
                value={f.slug_name}
                onChange={(e) => {
                  setSlugTouched(true);
                  set('slug_name', normalizeSlugInput(e.target.value));
                }}
                placeholder="BUDGET BREAKDOWN FISCAL YEAR"
                maxLength={SLUG_MAX}
                className={`${inputBase} !border-sky-400/50 !bg-sky-500/10 !py-3 !pr-20 !text-[18px] font-mono font-extrabold uppercase tracking-wide ring-4 ring-sky-500/10 lg:!text-[22px]`}
                autoCapitalize="characters"
                spellCheck={false}
              />
              <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 rounded-full bg-sky-500/20 px-2.5 py-0.5 text-[12px] font-bold text-sky-200">
                {slugLen} / {SLUG_MAX}
              </span>
            </div>
            {showErr('slug_name')}
          </Field>
          )}

          {isCard ? (
            <>
              {currentTemplate && Array.isArray(currentTemplate.fields) ? (
                <div className="space-y-4">
                  {currentTemplate.fields.map((fld) => {
                    const val = (f.card_fields && f.card_fields[fld.key]) != null ? f.card_fields[fld.key] : '';
                    const len = String(val).length;
                    const max = fld.max_length || null;
                    return (
                      <Field
                        key={fld.key}
                        label={`${fld.label || fld.key}${fld.required ? ' *' : ''}`}
                        hint={max ? `${len} / ${max}` : (fld.type === 'image' ? 'Paste a link the designer can open without asking for permission' : null)}
                      >
                        {fld.type === 'long' ? (
                          <textarea
                            value={val}
                            maxLength={max || undefined}
                            onChange={(e) => onCardFieldChange(fld.key, e.target.value)}
                            rows={3}
                            className={`${inputBase} resize-y leading-relaxed`}
                            placeholder={`Enter ${fld.label || fld.key}...`}
                          />
                        ) : fld.type === 'image' ? (
                          <div className="flex items-center gap-2">
                            <input
                              type="text"
                              value={val}
                              onChange={(e) => onCardFieldChange(fld.key, e.target.value)}
                              className={`${inputBase} flex-1`}
                              placeholder="https://..."
                            />
                            {(val.startsWith('http://') || val.startsWith('https://')) ? (
                              <a
                                href={val}
                                target="_blank"
                                rel="noopener noreferrer"
                                className={`${btnGhost} !px-3 shrink-0 text-sky-400`}
                                title="Open image link"
                              >
                                Open ↗
                              </a>
                            ) : null}
                          </div>
                        ) : fld.type === 'date' ? (
                          <input
                            type="date"
                            value={val}
                            onChange={(e) => onCardFieldChange(fld.key, e.target.value)}
                            className={`${inputBase} [color-scheme:dark]`}
                          />
                        ) : (
                          <input
                            type="text"
                            value={val}
                            maxLength={max || undefined}
                            onChange={(e) => onCardFieldChange(fld.key, e.target.value)}
                            className={inputBase}
                            placeholder={`Enter ${fld.label || fld.key}...`}
                          />
                        )}
                      </Field>
                    );
                  })}
                </div>
              ) : null}

              <Field
                label="Source *"
                hint={
                  f.card_source && (f.card_source.startsWith('http://') || f.card_source.startsWith('https://')) ? (
                    <a href={f.card_source} target="_blank" rel="noopener noreferrer" className="text-sky-400 hover:underline">
                      Open ↗
                    </a>
                  ) : 'plain text or link'
                }
              >
                <input
                  type="text"
                  value={f.card_source || ''}
                  onChange={(e) => set('card_source', e.target.value)}
                  className={inputBase}
                  placeholder="Information source or link..."
                />
              </Field>

              <Field label="Caption" hint="optional">
                <textarea
                  value={f.post_caption || ''}
                  onChange={(e) => set('post_caption', e.target.value)}
                  rows={3}
                  className={`${inputBase} resize-y leading-relaxed`}
                  placeholder="Caption for social posts..."
                />
              </Field>

              <Field label="Instructions for designer" hint="optional">
                <textarea
                  value={f.designer_instructions || ''}
                  onChange={(e) => set('designer_instructions', e.target.value)}
                  rows={2}
                  className={`${inputBase} resize-y leading-relaxed`}
                  placeholder="Notes or instructions for the graphic designer..."
                />
              </Field>
            </>
          ) : (
            <>
              <Field label="Title *">
                <input value={f.title} onChange={(e) => onTitle(e.target.value)} placeholder="Full story title" className={`${inputBase} !text-[15px]`} />
                {showErr('title')}
              </Field>

              <Field label="Thumbnail text">
                <input value={f.thumbnail_text} onChange={(e) => set('thumbnail_text', e.target.value)} placeholder="Short hook shown on the thumbnail" className={inputBase} />
              </Field>

              {(!f.content_type || typeHasScript(f.content_type)) ? (
                <>
                  <div className="lg:hidden">
                    {showScript || f.script ? (
                      <Field label="Script">
                        <textarea value={f.script} onChange={(e) => set('script', e.target.value)} rows={6} placeholder="Paste or write the script…" className={`${inputBase} resize-y leading-relaxed`} />
                      </Field>
                    ) : (
                      <button type="button" onClick={() => setShowScript(true)} className="text-[13px] font-medium text-sky-400 transition hover:text-sky-300">
                        + Add script (optional)
                      </button>
                    )}
                  </div>

                  <Field label="Script" hint="Paste or write the script here. You can also add it later." className="hidden lg:flex lg:min-h-0 lg:flex-1 lg:flex-col">
                    <textarea
                      value={f.script}
                      onChange={(e) => set('script', e.target.value)}
                      placeholder="Paste or write the script…"
                      className={`${inputBase} w-full leading-relaxed lg:min-h-[160px] lg:flex-1 lg:resize-none`}
                    />
                  </Field>
                </>
              ) : null}
            </>
          )}
        </div>
      </div>
    </ModalShell>
  );
}

function AddChannelModal({ onClose, onAdd, existing }) {
  const [name, setName] = useState('');
  const dup = existing.some((c) => c.toLowerCase() === name.trim().toLowerCase());
  return (
    <ModalShell
      title="Add channel"
      onClose={onClose}
      footer={
        <>
          <button className={btnGhost} onClick={onClose}>
            Cancel
          </button>
          <button
            className={btnPrimary}
            disabled={!name.trim() || dup}
            onClick={async () => {
              if (await onAdd(name.trim())) onClose();
            }}
          >
            Add channel
          </button>
        </>
      }
    >
      <Field label="Channel name">
        <input autoFocus className={inputBase} value={name} onChange={(e) => setName(e.target.value)} placeholder="The Wave Kids" />
      </Field>
      {dup ? <p className="mt-2 text-[12px] text-red-400">That channel already exists.</p> : null}
    </ModalShell>
  );
}

function AddPlatformModal({ onClose, onAdd, existing = [] }) {
  const [name, setName] = useState('');
  const [code, setCode] = useState('');

  const autoCode = name.toLowerCase().trim().replace(/[^a-z0-9_-]/g, '');
  const finalCode = (code.trim() || autoCode);
  const dup = existing.some((p) => (p.id || '').toLowerCase() === finalCode.toLowerCase() || (p.label || '').toLowerCase() === name.trim().toLowerCase());

  return (
    <ModalShell
      title="Add publish platform"
      onClose={onClose}
      footer={
        <>
          <button className={btnGhost} onClick={onClose}>
            Cancel
          </button>
          <button
            className={btnPrimary}
            disabled={!name.trim() || !finalCode || dup}
            onClick={async () => {
              if (await onAdd({ name: name.trim(), code: finalCode })) onClose();
            }}
          >
            Add platform
          </button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="Platform display name">
          <input
            autoFocus
            className={inputBase}
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (!code) setCode(e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, ''));
            }}
            placeholder="e.g. WhatsApp Channel, Threads, Substack"
          />
        </Field>
        <Field label="Platform identifier code" hint="Used internally for links and keys">
          <input
            className={inputBase}
            value={code}
            onChange={(e) => setCode(e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, ''))}
            placeholder={autoCode || "e.g. whatsapp"}
          />
        </Field>
        {dup ? <p className="text-[12px] text-red-400">That platform name or code already exists.</p> : null}

        <div className="pt-2 border-t border-white/[0.06]">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 mb-2">Existing platforms ({existing.length})</div>
          <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto">
            {existing.map((p) => (
              <span key={p.id} className="rounded-full border border-white/[0.08] bg-white/[0.03] px-2.5 py-1 text-[11px] text-zinc-400">
                {p.label || p.name} <span className="opacity-50 font-mono text-[9px]">({p.id})</span>
              </span>
            ))}
          </div>
        </div>
      </div>
    </ModalShell>
  );
}

function ReasonModal({ title, subtitle, label, placeholder = 'Add a short note…', confirmLabel = 'Confirm', danger = false, onClose, onConfirm }) {
  const [reason, setReason] = useState('');
  return (
    <ModalShell
      title={title}
      subtitle={subtitle}
      onClose={onClose}
      footer={
        <>
          <button className={btnGhost} onClick={onClose}>
            Cancel
          </button>
          <button className={danger ? btnDanger : btnPrimary} disabled={!reason.trim()} onClick={() => onConfirm(reason.trim())}>
            {confirmLabel}
          </button>
        </>
      }
    >
      <Field label={label}>
        <textarea autoFocus rows={4} className={inputBase} value={reason} onChange={(e) => setReason(e.target.value)} placeholder={placeholder} />
      </Field>
    </ModalShell>
  );
}

function TeamModal({ team, actor, orgName, onClose, onAdd, onUpdate, onRemove, rows, range }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [designation, setDesignation] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [employeeId, setEmployeeId] = useState('');
  const [phone, setPhone] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [nickname, setNickname] = useState('');
  const [role, setRole] = useState('general');
  const [open, setOpen] = useState(null);
  const actorIsOwner = isOwner(actor);
  const canAdd = isManager(actor);
  const canManage = (t) => t.role !== 'owner' && (actorIsOwner || (actor && actor.role === 'manager' && t.role === 'general'));

  const sorted = [...team].sort((a, b) => {
    const order = { owner: 0, manager: 1, general: 2 };
    return order[a.role] - order[b.role] || a.full_name.localeCompare(b.full_name);
  });

  return (
    <ModalShell title="Team & permissions" subtitle={orgName} onClose={onClose} wide>
      {canAdd ? (
        <div className="mb-6 rounded-2xl border border-white/[0.08] bg-white/[0.03] p-4">
          <div className="mb-3 text-[12px] font-semibold uppercase tracking-wider text-zinc-500">Add a team member</div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1.2fr_1.2fr_0.8fr_auto]">
            <input className={inputBase} placeholder="Full name" value={name} onChange={(e) => setName(e.target.value)} />
            <input className={inputBase} placeholder="Email (optional)" value={email} onChange={(e) => setEmail(e.target.value)} />
            <SelectBox value={role} onChange={setRole} disabled={!actorIsOwner} options={actorIsOwner ? [{ value: 'general', label: 'General User' }, { value: 'manager', label: 'Manager' }] : [{ value: 'general', label: 'General User' }]} />
            <button
              className={btnPrimary}
              disabled={!name.trim()}
              onClick={async () => {
                if (await onAdd({ full_name: name.trim(), email: email.trim(), role: actorIsOwner ? role : 'general', designation: designation.trim(), avatar_url: avatarUrl.trim(), employee_id: employeeId.trim(), phone: phone.trim(), whatsapp: whatsapp.trim(), nickname: nickname.trim() })) {
                  setName('');
                  setEmail('');
                  setRole('general');
                  setDesignation('');
                  setAvatarUrl('');
                  setEmployeeId('');
                  setPhone('');
                  setWhatsapp('');
                  setNickname('');
                }
              }}
            >
              <Icon name="plus" /> Add
            </button>
          </div>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input className={inputBase} placeholder="Designation / job title (optional)" value={designation} onChange={(e) => setDesignation(e.target.value)} />
            <input className={inputBase} placeholder="Avatar image link (optional)" value={avatarUrl} onChange={(e) => setAvatarUrl(e.target.value)} />
          </div>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-4">
            <input className={inputBase} placeholder="Nickname (one word, optional)" value={nickname} onChange={(e) => setNickname(e.target.value.replace(/[^A-Za-z]/g, '').slice(0, 20))} />
            <input className={inputBase} placeholder="Employee ID (optional)" value={employeeId} onChange={(e) => setEmployeeId(e.target.value)} />
            <input className={inputBase} placeholder="Official phone (optional)" value={phone} onChange={(e) => setPhone(e.target.value)} />
            <input className={inputBase} placeholder="WhatsApp number (optional)" value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} />
          </div>
          {!actorIsOwner ? <p className="mt-2 text-[12px] text-zinc-500">Only the Owner can assign the Manager role.</p> : null}
        </div>
      ) : (
        <p className="mb-5 flex items-center gap-2 rounded-xl border border-white/[0.06] bg-white/[0.02] px-4 py-3 text-[13px] text-zinc-400">
          <LockIcon /> Only the Owner and Managers can add or change team members.
        </p>
      )}

      <div className="space-y-2">
        {sorted.map((t) => {
          const manageable = canManage(t);
          const expanded = open === t.id;
          const full = t.role !== 'general';
          return (
            <div key={t.id} className={`rounded-2xl border border-white/[0.08] bg-white/[0.02] ${t.active ? '' : 'opacity-60'}`}>
              <div className="flex items-center gap-3 px-4 py-3">
                <Avatar member={t} size="h-9 w-9" text="text-[13px]" />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="truncate text-[14px] font-medium text-white">{t.full_name}</span>
                    <RoleBadge role={t.role} />
                    <DesignationPill designation={t.designation} />
                    {!t.active ? <span className="text-[11px] text-zinc-500">inactive</span> : null}
                  </div>
                  <div className="truncate text-[12px] text-zinc-500">{t.email || 'no email'}</div>
                </div>
                <button className={btnGhost + ' !px-3 !py-1.5'} onClick={() => setOpen(expanded ? null : t.id)}>
                  {expanded ? 'Close' : 'Access'}
                </button>
              </div>
              {expanded ? (
                <div className="space-y-4 border-t border-white/[0.06] px-4 py-4">
                  {manageable || (actor && actor.id === t.id) ? (
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <Field label="Designation">
                        <BlurInput value={t.designation} onCommit={(v) => onUpdate(t.id, { designation: v.trim() || null })} placeholder="e.g. Senior Producer" />
                      </Field>
                      <Field label="Avatar image link">
                        <BlurInput value={t.avatar_url} onCommit={(v) => onUpdate(t.id, { avatar_url: v.trim() || null })} placeholder="https://…" />
                      </Field>
                    </div>
                  ) : null}
                  {manageable ? (
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                      <Field label="Nickname">
                        <BlurInput value={t.nickname} onCommit={(v) => onUpdate(t.id, { nickname: v.replace(/[^A-Za-z]/g, '').slice(0, 20) || null })} placeholder="e.g. Rafi" />
                      </Field>
                      <Field label="Employee ID">
                        <BlurInput value={t.employee_id} onCommit={(v) => onUpdate(t.id, { employee_id: v.trim() || null })} placeholder="e.g. EMP-0123" />
                      </Field>
                      <Field label="Official phone">
                        <BlurInput value={t.phone} onCommit={(v) => onUpdate(t.id, { phone: v.trim() || null })} placeholder="e.g. 01XXXXXXXXX" />
                      </Field>
                      <Field label="WhatsApp">
                        <BlurInput value={t.whatsapp} onCommit={(v) => onUpdate(t.id, { whatsapp: v.trim() || null })} placeholder="e.g. 01XXXXXXXXX" />
                      </Field>
                    </div>
                  ) : null}
                  {full ? (
                    <p className="flex items-center gap-2 text-[13px] text-zinc-400">
                      <Icon name="shield" className="h-4 w-4 text-sky-400" /> {t.role === 'owner' ? 'Owner' : 'Managers'} always have full access to every permission.
                    </p>
                  ) : (
                    <div className="space-y-5">
                      {!manageable ? (
                        <p className="flex items-center gap-2 text-[12px] text-zinc-500"><LockIcon message="You cannot change this person's roles or access" /> You cannot change this person's roles or access.</p>
                      ) : null}
                      <div>
                        <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">Roles</div>
                        <p className="mb-3 mt-1 text-[12px] text-zinc-500">The work this person does. They appear in the matching list on a content.</p>
                        {[...new Set(ROLE_LIST.map((r) => r.group))].map((g) => (
                          <div key={g} className="mb-3">
                            <div className="mb-1.5 text-[11px] text-zinc-500">{g}</div>
                            <div className="flex flex-wrap gap-2">
                              {ROLE_LIST.filter((r) => r.group === g).map((r) => (
                                <button
                                  type="button"
                                  key={r.key}
                                  disabled={!manageable}
                                  title={r.hint}
                                  onClick={() => onUpdate(t.id, { [r.key]: !t[r.key] })}
                                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12px] transition ${t[r.key] ? 'border-emerald-400/40 bg-emerald-500/10 text-emerald-200' : 'border-white/[0.1] bg-white/[0.03] text-zinc-400 hover:bg-white/[0.06]'} ${!manageable ? 'cursor-not-allowed opacity-60' : ''}`}
                                >
                                  {t[r.key] ? <Icon name="check" className="h-3.5 w-3.5" /> : null}
                                  {r.label}
                                </button>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                      <div>
                        <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">Access</div>
                        <p className="mb-3 mt-1 text-[12px] text-zinc-500">What this person is allowed to do.</p>
                        {[...new Set(ACCESS_LIST.map((a) => a.group))].map((g) => (
                          <div key={g} className="mb-3">
                            <div className="mb-1.5 text-[11px] text-zinc-500">{g}</div>
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                              {ACCESS_LIST.filter((a) => a.group === g).map((p) => (
                                <div key={p.key} className="flex items-center justify-between gap-3 rounded-xl bg-white/[0.03] px-3 py-2.5">
                                  <div className="min-w-0">
                                    <div className="text-[13px] text-zinc-200">{p.label}</div>
                                    <div className="text-[11px] text-zinc-500">{p.hint}</div>
                                  </div>
                                  <Toggle on={t[p.key]} disabled={!manageable} onChange={(v) => onUpdate(t.id, { [p.key]: v })} />
                                </div>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  {manageable ? (
                    <div className="flex flex-wrap items-center gap-3">
                      {actorIsOwner ? (
                        <SelectBox className="w-44" value={t.role} onChange={(v) => onUpdate(t.id, { role: v })} options={[{ value: 'general', label: 'General User' }, { value: 'manager', label: 'Manager' }]} />
                      ) : null}
                      <button className={btnGhost} onClick={() => onUpdate(t.id, { active: !t.active })}>
                        {t.active ? 'Deactivate' : 'Reactivate'}
                      </button>
                      <button className={btnDanger} onClick={() => onRemove(t)}>
                        <Icon name="trash" /> Remove
                      </button>
                      <button className={btnGhost} onClick={() => downloadUserReport(t, rows || [], range?.start, range?.end)}>
                        <Icon name="chart" className="h-4 w-4" /> Download Report
                      </button>
                    </div>
                  ) : null}
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
    </ModalShell>
  );
}

function countBy(rows, fn) {
  const m = {};
  rows.forEach((r) => {
    const k = fn(r) || '—';
    m[k] = (m[k] || 0) + 1;
  });
  return Object.entries(m).sort((a, b) => b[1] - a[1]);
}

/* The body of a report shown as a page (inside the Reports page) instead of a pop-up. */
export function PageBody({ children }) {
  return <div className="overflow-hidden rounded-2xl border border-white/[0.08] bg-panel/80 p-5">{children}</div>;
}

function KpiModal({ rows, rangeLabel, onClose, asPage = false }) {
  const published = rows.filter((r) => r.status === 'Published').length;
  const scheduled = rows.filter((r) => r.status === 'Scheduled').length;
  const inProgress = rows.filter((r) => !['Published', 'Dropped', 'On Hold', 'Draft'].includes(r.status)).length;
  const late = rows.filter((r) => r.status !== 'Published' && r.status !== 'Dropped' && r.status !== 'Scheduled' && r.scheduled_publish_time && new Date(r.scheduled_publish_time) < new Date()).length;
  const Block = ({ title, items }) => (
    <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-4">
      <div className="mb-3 text-[12px] font-semibold uppercase tracking-wider text-zinc-500">{title}</div>
      {items.length === 0 ? <p className="text-[13px] text-zinc-600">No data</p> : null}
      {items.map(([k, v]) => (
        <div key={k} className="flex items-center justify-between py-1 text-[13px]">
          <span className="truncate text-zinc-300">{k}</span>
          <span className="tabular-nums text-white">{v}</span>
        </div>
      ))}
    </div>
  );
  const Wrap = asPage ? PageBody : ModalShell;
  return (
    <Wrap title="KPI report" subtitle={rangeLabel} onClose={onClose} wide>
      <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-5">
        {[['Total', rows.length], ['Published', published], ['Scheduled', scheduled], ['In progress', inProgress], ['Past due', late]].map(([k, v]) => (
          <div key={k} className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-4">
            <div className="text-[11px] uppercase tracking-wider text-zinc-500">{k}</div>
            <div className="mt-1 text-2xl font-semibold tabular-nums text-white">{v}</div>
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Block title="By status" items={countBy(rows, (r) => r.status)} />
        <Block title="By channel" items={countBy(rows, (r) => r.channel)} />
        <Block title="By content type" items={countBy(rows, (r) => r.content_type)} />
        <Block title="By presenter" items={countBy(rows, (r) => r.presenter_name)} />
        <Block title="By research & script" items={countBy(rows, (r) => r.writer)} />
        <Block title="By video editor" items={countBy(rows.filter((r) => r.video_editor), (r) => r.video_editor)} />
      </div>
    </Wrap>
  );
}

function BulkScheduleModal({ onClose, team, channels, onAdd }) {
  const [items, setItems] = useState([createEmptyRow()]);
  const [saving, setSaving] = useState(false);
  const [result, setResult] = useState(null);

  function createEmptyRow() {
    return {
      _id: Math.random().toString(36).substring(2),
      scheduled_publish_time: '',
      channel: channels[0]?.name || 'TV',
      content_type: 'PACKAGE',
      slug_name: '',
      writer: '',
      presenter_name: '',
      video_editor: '',
      multimedia_journalist: '',
      error: null
    };
  }

  const addRow = () => setItems(prev => [...prev, createEmptyRow()]);
  const addTenRows = () => {
    const newRows = Array.from({ length: 10 }, createEmptyRow);
    setItems(prev => [...prev, ...newRows]);
  };
  const duplicateRow = (row) => setItems(prev => {
    const idx = prev.findIndex(r => r._id === row._id);
    const newRow = { ...row, _id: Math.random().toString(36).substring(2), error: null };
    const copy = [...prev];
    copy.splice(idx + 1, 0, newRow);
    return copy;
  });
  const removeRow = (id) => setItems(prev => prev.filter(r => r._id !== id));

  const updateItem = (id, field, value) => {
    setItems(prev => prev.map(r => r._id === id ? { ...r, [field]: value, error: null } : r));
  };

  const handleSaveAll = async () => {
    // Validate
    let hasError = false;
    const validated = items.map(r => {
      if (!r.scheduled_publish_time || !r.channel || !r.content_type || !r.slug_name.trim()) {
        hasError = true;
        return { ...r, error: 'Missing required fields (Date, Channel, Type, Slug)' };
      }
      return r;
    });

    if (hasError) {
      setItems(validated);
      return;
    }

    setSaving(true);
    let successCount = 0;
    const newIds = [];
    const failedRows = [];

    for (const r of validated) {
      const hasScript = typeHasScript(r.content_type);
      const data = {
        scheduled_publish_time: new Date(r.scheduled_publish_time).toISOString(),
        channel: r.channel,
        content_type: r.content_type,
        slug_name: r.slug_name.trim(),
        title: r.slug_name.trim(),
        writer: hasScript ? (r.writer || '') : '',
        presenter_name: hasScript ? (r.presenter_name || '') : '',
        video_editor: r.video_editor || '',
        multimedia_journalist: r.content_type === 'UNCUT' ? (r.multimedia_journalist || '') : '',
      };
      const saved = await onAdd(data);
      if (saved && saved.content_uid) {
        successCount++;
        newIds.push(saved.content_uid);
      } else {
        failedRows.push({ ...r, error: 'Failed to create' });
      }
    }

    setSaving(false);
    if (failedRows.length > 0) {
      setItems(failedRows);
      setResult({ msg: `Created ${successCount} contents. Some rows failed.`, ids: newIds });
    } else {
      setItems([createEmptyRow()]);
      setResult({ msg: `Successfully created ${successCount} contents!`, ids: newIds });
    }
  };

  const channelOptions = channels.map(c => ({ value: c.name, label: c.name }));
  const writers = eligibleMembers(team, 'role_research_script_writer');
  const presenters = presenterMembers(team);
  const editors = eligibleMembers(team, 'role_video_editor');

  return (
    <FullScreenCard onClose={onClose} title="Bulk Schedule Entry">
      <div className="flex h-full flex-col p-6">
        {result && (
          <div className="mb-4 p-4 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-emerald-300">
            <strong>{result.msg}</strong>
            {result.ids.length > 0 && <div className="mt-1 text-sm">IDs: {result.ids.join(', ')}</div>}
          </div>
        )}
        <div className="flex gap-2 mb-4">
          <button className={btnGhost} onClick={addRow}><Icon name="plus" /> Add row</button>
          <button className={btnGhost} onClick={addTenRows}><Icon name="plus" /> Add 10 rows</button>
          <div className="flex-1" />
          <button className={btnPrimary} onClick={handleSaveAll} disabled={saving || items.length === 0}>
            {saving ? 'Saving...' : 'Save All'}
          </button>
        </div>
        
        <div className="flex-1 overflow-auto rounded-xl border border-white/[0.08] bg-panel2">
          <table className="w-full min-w-[1200px] text-left text-[13px]">
            <thead>
              <tr className="border-b border-white/[0.06] text-[11px] uppercase tracking-wider text-zinc-500 bg-panel">
                <th className="px-3 py-2 w-[180px]">Date & Time *</th>
                <th className="px-3 py-2 w-[120px]">Channel *</th>
                <th className="px-3 py-2 w-[130px]">Type *</th>
                <th className="px-3 py-2">Slug Name *</th>
                <th className="px-3 py-2 w-[140px]">Research & Script Writer</th>
                <th className="px-3 py-2 w-[140px]">Presenter</th>
                <th className="px-3 py-2 w-[140px]">Video Editor</th>
                <th className="px-3 py-2 w-[80px]">Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map((r, i) => (
                <tr key={r._id} className={`border-b border-white/[0.03] hover:bg-white/[0.02] ${r.error ? 'bg-red-500/5' : ''}`}>
                  <td className="px-3 py-2">
                    <input type="datetime-local" className={inputBase + " [color-scheme:dark]"} value={r.scheduled_publish_time} onChange={e => updateItem(r._id, 'scheduled_publish_time', e.target.value)} />
                    {r.error && !r.scheduled_publish_time && <div className="text-[10px] text-red-400 mt-1">Required</div>}
                  </td>
                  <td className="px-3 py-2">
                    <SelectBox
                      value={r.channel}
                      onChange={(v) => updateItem(r._id, 'channel', v)}
                      options={channelOptions}
                    />
                  </td>
                  <td className="px-3 py-2">
                    <SelectBox
                      value={r.content_type}
                      onChange={(v) => updateItem(r._id, 'content_type', v)}
                      options={CONTENT_TYPES.filter((t) => !typeIsCard(t))}
                    />
                  </td>
                  <td className="px-3 py-2">
                    <input type="text" className={inputBase} value={r.slug_name} onChange={e => updateItem(r._id, 'slug_name', normalizeSlugInput(e.target.value))} placeholder="Slug..." maxLength={SLUG_MAX} />
                    <div className="text-[9px] text-zinc-500 mt-0.5 text-right">{r.slug_name.length}/{SLUG_MAX}</div>
                    {r.error && !r.slug_name.trim() && <div className="text-[10px] text-red-400 mt-1">Required</div>}
                  </td>
                  <td className="px-3 py-2">
                    <PersonSelect
                      value={r.writer}
                      onChange={(v) => updateItem(r._id, 'writer', v)}
                      members={writers}
                      team={team}
                      placeholder="- Unassigned -"
                      compact
                    />
                  </td>
                  <td className="px-3 py-2">
                    <PersonSelect
                      value={r.presenter_name}
                      onChange={(v) => updateItem(r._id, 'presenter_name', v)}
                      members={presenters}
                      team={team}
                      placeholder="- Unassigned -"
                      compact
                    />
                  </td>
                  <td className="px-3 py-2">
                    <PersonSelect
                      value={r.video_editor}
                      onChange={(v) => updateItem(r._id, 'video_editor', v)}
                      members={editors}
                      team={team}
                      placeholder="- Unassigned -"
                      compact
                    />
                  </td>
                  <td className="px-3 py-2">
                    <div className="flex gap-2">
                      <button className="text-sky-400 hover:text-sky-300" title="Duplicate row" onClick={() => duplicateRow(r)}><Icon name="copy" /></button>
                      <button className="text-red-400 hover:text-red-300" title="Delete row" onClick={() => removeRow(r._id)}><Icon name="trash" /></button>
                    </div>
                  </td>
                </tr>
              ))}
              {items.length === 0 && <tr><td colSpan="8" className="px-4 py-8 text-center text-zinc-500">No rows. Click "Add row" to start.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </FullScreenCard>
  );
}

function ProfileModal({ member, authEmail, onClose, onSave, onSignOut, onOpenMyWork }) {
  const [name, setName] = useState(member.full_name || '');
  const [designation, setDesignation] = useState(member.designation || '');
  const [avatar, setAvatar] = useState(member.avatar_url || '');
  const [phone, setPhone] = useState(member.phone || '');
  const [whatsapp, setWhatsapp] = useState(member.whatsapp || '');
  const [nickname, setNickname] = useState(member.nickname || '');
  const [employeeId, setEmployeeId] = useState(member.employee_id || '');
  const isOwnerSelf = member.role === 'owner';
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const full = member.role !== 'general';
    const [uploading, setUploading] = useState(false);
  const pickPhoto = async (e) => {
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!file) return;
    setError('');
    if (!file.type.startsWith('image/')) {
      setError('Please choose an image file');
      return;
    }
    setUploading(true);
    try {
      const blob = await resizeToJpeg(file);
      if (supabase && member.organization_id && member.id) {
        const path = `${member.organization_id}/${member.id}.jpg`;
        const { error: upErr } = await supabase.storage.from('avatars').upload(path, blob, { upsert: true, contentType: 'image/jpeg', cacheControl: '3600' });
        if (upErr) throw upErr;
        const { data } = supabase.storage.from('avatars').getPublicUrl(path);
        setAvatar(`${data.publicUrl}?v=${Date.now()}`);
      } else {
        await new Promise((resolve) => {
          const reader = new FileReader();
          reader.onload = () => {
            setAvatar(String(reader.result));
            resolve();
          };
          reader.readAsDataURL(blob);
        });
      }
    } catch (err) {
      setError(`Could not upload the photo: ${err && err.message ? err.message : 'unknown error'}`);
    }
    setUploading(false);
  };

  const save = async () => {
    setError('');
    if (!name.trim()) {
      setError('Name is required');
      return;
    }
    if (password && password.length < 6) {
      setError('New password must be at least 6 characters');
      return;
    }
    setBusy(true);
    const ok = await onSave({ full_name: name.trim(), designation: designation.trim(), avatar_url: avatar.trim(), phone: phone.trim(), whatsapp: whatsapp.trim(), nickname: nickname.trim(), ...(isOwnerSelf ? { employee_id: employeeId.trim() } : {}) });
    if (ok && password && supabase) {
      const { error: err } = await supabase.auth.updateUser({ password });
      if (err) {
        setBusy(false);
        setError(`Profile saved, but the password was not changed: ${err.message}`);
        return;
      }
    }
    setBusy(false);
    if (ok) onClose();
  };

  return (
    <ModalShell
      title="My profile"
      subtitle={authEmail}
      onClose={onClose}
      footer={
        <>
          {onOpenMyWork ? (
            <button className={btnGhost} onClick={onOpenMyWork}>
              My Work
            </button>
          ) : null}
          <button className={btnGhost} onClick={onSignOut}>
            Sign out
          </button>
          <button className={btnGhost} onClick={onClose}>
            Cancel
          </button>
          <button className={btnPrimary} disabled={busy} onClick={save}>
            {busy ? 'Saving…' : 'Save profile'}
          </button>
        </>
      }
    >
      <div className="space-y-5">
        <div className="flex items-center gap-4">
          <Avatar member={{ full_name: name, avatar_url: avatar }} size="h-16 w-16" text="text-[22px]" />
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[15px] font-semibold text-white">{name || 'Your name'}</span>
              <RoleBadge role={member.role} />
              <DesignationPill designation={designation} />
            </div>
            <p className="mt-1 text-[12px] text-zinc-500">This is how your team sees you.</p>
                  <label className={`${btnGhost} mt-2 cursor-pointer !py-1.5 !text-[12px] ${uploading ? 'pointer-events-none opacity-50' : ''}`}>
              {uploading ? 'Uploading…' : 'Upload photo'}
              <input type="file" accept="image/*" className="hidden" onChange={pickPhoto} />
            </label>
          </div>
        </div>
        <Field label="Full name">
          <input className={inputBase} value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Field label="Nickname" hint="one English word, shown across the app">
          <input className={inputBase} value={nickname} onChange={(e) => setNickname(e.target.value.replace(/[^A-Za-z]/g, '').slice(0, 20))} placeholder="e.g. Rafi" />
        </Field>
        <Field label="Job designation" hint="optional">
          <input className={inputBase} value={designation} onChange={(e) => setDesignation(e.target.value)} placeholder="e.g. Senior Producer" />
        </Field>
        <Field label="Employee ID" locked={!isOwnerSelf} lockMessage="Only the Owner and Managers can change this" hint={isOwnerSelf ? 'optional' : undefined}>
          <input className={inputBase} value={isOwnerSelf ? employeeId : (member.employee_id || '')} onChange={(e) => setEmployeeId(e.target.value)} readOnly={!isOwnerSelf} disabled={!isOwnerSelf} placeholder={isOwnerSelf ? 'e.g. EMP-0123' : 'Not set'} />
        </Field>
        <Field label="Official phone" hint="optional">
          <input className={inputBase} value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="e.g. 01XXXXXXXXX" />
        </Field>
        <Field label="WhatsApp" hint="optional">
          <input className={inputBase} value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} placeholder="e.g. 01XXXXXXXXX" />
        </Field>
        <Field label="New password" hint="leave empty to keep the current one">
          <input type="password" autoComplete="new-password" className={inputBase} value={password} onChange={(e) => setPassword(e.target.value)} />
        </Field>
        <div className="space-y-4">
          {full ? (
            <div>
              <div className="mb-2 text-[11px] font-medium uppercase tracking-wider text-zinc-500">Your roles and access</div>
              <p className="flex items-center gap-2 text-[13px] text-zinc-400">
                <Icon name="shield" className="h-4 w-4 text-sky-400" /> {ROLE_LABEL[member.role]}s have full access and appear in every role list.
              </p>
            </div>
          ) : (
            <>
              <div>
                <div className="mb-2 text-[11px] font-medium uppercase tracking-wider text-zinc-500">Your roles</div>
                {ROLE_LIST.some((r) => member[r.key]) ? (
                  <div className="flex flex-wrap gap-2">
                    {ROLE_LIST.filter((r) => member[r.key]).map((r) => (
                      <span key={r.key} className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/40 bg-emerald-500/10 px-3 py-1.5 text-[12px] text-emerald-200">
                        <Icon name="check" className="h-3.5 w-3.5" /> {r.label}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-[13px] text-zinc-500">No roles assigned yet.</p>
                )}
              </div>
              <div>
                <div className="mb-2 text-[11px] font-medium uppercase tracking-wider text-zinc-500">Your access</div>
                {[...new Set(ACCESS_LIST.map((a) => a.group))].map((g) => (
                  <div key={g} className="mb-3">
                    <div className="mb-1.5 text-[11px] text-zinc-500">{g}</div>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {ACCESS_LIST.filter((a) => a.group === g).map((p) => (
                        <div key={p.key} className="flex items-center gap-2 rounded-xl bg-white/[0.03] px-3 py-2 text-[13px]">
                          {member[p.key] ? <Icon name="check" className="h-4 w-4 text-emerald-400" /> : <LockIcon message="Only the Owner and Managers can change this" className="h-4 w-4" />}
                          <span className={member[p.key] ? 'text-zinc-200' : 'text-zinc-500'}>{p.label}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
              <p className="text-[12px] text-zinc-500">Only the Owner and Managers can change these.</p>
            </>
          )}
        </div>
        {error ? <p className="rounded-xl border border-red-500/20 bg-red-500/10 px-3 py-2 text-[13px] text-red-300">{error}</p> : null}
      </div>
    </ModalShell>
  );
}

const MY_WORK_ROLES = ROLE_LIST.map((r) => [r.field, r.label]);

function MyWorkModal({ rows, rangeLabel, range, actor, onClose }) {
  const endExclusive = addDays(range.end, 1);
  const myItems = rows.filter(r => {
    let inRange = false;
    if (r.scheduled_publish_time) {
      const d = new Date(r.scheduled_publish_time);
      if (d >= range.start && d < endExclusive) inRange = true;
    }
    if (!inRange && typeof shortsInRange === 'function' && shortsInRange(r, range.start, endExclusive).length > 0) {
      inRange = true;
    }
    if (!inRange) return false;

    if (!actor) return false;
    const name = actor.full_name;
    return MY_WORK_ROLES.some(([field]) => r[field] === name);
  });

  const roleTotals = { 'Research & Script Writer': 0, Presenter: 0, 'Video Editor': 0, 'Camera Operator': 0, Publisher: 0 };
  const statusTotals = {};
  
  const getMyRoles = (r) => {
    const roles = [];
    if (!actor) return roles;
    const name = actor.full_name;
    MY_WORK_ROLES.forEach(([field, label]) => { if (r[field] === name) roles.push(label); });
    return roles;
  };

  myItems.forEach(r => {
    const roles = getMyRoles(r);
    roles.forEach(role => {
      roleTotals[role] = (roleTotals[role] || 0) + 1;
    });
    statusTotals[r.status] = (statusTotals[r.status] || 0) + 1;
  });

  return (
    <FullScreenCard onClose={onClose}>
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between border-b border-white/[0.06] bg-panel px-6 py-4">
          <div>
            <h2 className="text-[18px] font-semibold text-white">My Work: {actor?.full_name}</h2>
            <div className="text-[13px] text-zinc-400">{rangeLabel}</div>
          </div>
        </div>
        <div className="flex-1 overflow-auto p-6 bg-black/90">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
            <div className="rounded-xl border border-white/[0.08] bg-panel2 p-4">
              <h3 className="mb-3 text-[12px] font-semibold uppercase tracking-wider text-zinc-500">Totals by Role</h3>
              <div className="grid grid-cols-2 gap-2 text-[13px]">
                {Object.entries(roleTotals).map(([r, c]) => (
                  <div key={r} className="flex justify-between border-b border-white/[0.04] py-1">
                    <span className="text-zinc-400">{r}</span>
                    <span className="text-white font-medium">{c}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="rounded-xl border border-white/[0.08] bg-panel2 p-4">
              <h3 className="mb-3 text-[12px] font-semibold uppercase tracking-wider text-zinc-500">Totals by Status</h3>
              <div className="grid grid-cols-2 gap-2 text-[13px]">
                {Object.entries(statusTotals).map(([s, c]) => (
                  <div key={s} className="flex justify-between border-b border-white/[0.04] py-1">
                    <span className="text-zinc-400">{s}</span>
                    <span className="text-white font-medium">{c}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-white/[0.08] bg-panel2">
            <table className="w-full min-w-[900px] text-left text-[13px]">
              <thead>
                <tr className="border-b border-white/[0.06] text-[11px] uppercase tracking-wider text-zinc-500 bg-panel">
                  <th className="px-4 py-3">Content ID</th>
                  <th className="px-4 py-3">Slug Name</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Channel</th>
                  <th className="px-4 py-3">My role(s)</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Publish time</th>
                  <th className="px-4 py-3">Short count</th>
                </tr>
              </thead>
              <tbody>
                {myItems.map(r => (
                  <tr key={r.id} className="border-b border-white/[0.03] hover:bg-white/[0.02]">
                    <td className="px-4 py-3 font-mono text-[11px] text-zinc-500">{r.content_uid}</td>
                    <td className="px-4 py-3 text-white font-medium">{r.slug_name}</td>
                    <td className="px-4 py-3 text-zinc-300">{r.content_type}</td>
                    <td className="px-4 py-3 text-zinc-300">{r.channel}</td>
                    <td className="px-4 py-3 text-sky-300">{getMyRoles(r).join(', ')}</td>
                    <td className="px-4 py-3">{r.status}</td>
                    <td className="px-4 py-3 text-zinc-400">{r.scheduled_publish_time ? formatStamp(r.scheduled_publish_time) : '-'}</td>
                    <td className="px-4 py-3 text-zinc-400">{(r.shorts || []).length}</td>
                  </tr>
                ))}
                {myItems.length === 0 && (
                  <tr>
                    <td colSpan="8" className="px-4 py-8 text-center text-zinc-500">No content found for your roles in this date range.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </FullScreenCard>
  );
}


function EmployeeReportModal({ rows, range, team, orgId, onClose, onOpenContent, asPage = false }) {
  const [localRange, setLocalRange] = useState({ start: range.start, end: range.end });
  const [data, setData] = useState([]);
  const [activeRoles, setActiveRoles] = useState([]);
  const [reportRows, setReportRows] = useState(rows);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    if (!supabase || !orgId) {
      setReportRows(rows);
      return undefined;
    }
    let cancelled = false;
    setLoading(true);
    setLoadError('');
    const endExclusive = addDays(localRange.end, 1);
    const from = localRange.start.toISOString();
    const to = endExclusive.toISOString();
    const days = [];
    for (let d = new Date(localRange.start); d < endExclusive && days.length < 400; d = addDays(d, 1)) {
      days.push(`${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`);
    }
    (async () => {
      const main = await fetchAllPages(() =>
        supabase
          .from('contents')
          .select('*')
          .or(`organization_id.eq.${orgId},organization_id.is.null`)
          .gte('scheduled_publish_time', from)
          .lt('scheduled_publish_time', to)
          .order('id', { ascending: true })
      );
      const extra = await fetchAllPages(() =>
        supabase
          .from('contents')
          .select('*')
          .or(`organization_id.eq.${orgId},organization_id.is.null`)
          .overlaps('short_days', days)
          .order('id', { ascending: true })
      );
      if (cancelled) return;
      if (main.error || extra.error) {
        setLoadError('Could not load report data: ' + ((main.error || extra.error).message || 'unknown error'));
        setLoading(false);
        return;
      }
      const seen = new Set();
      const merged = [];
      [main.data || [], extra.data || []].forEach((list) =>
        list.forEach((r) => {
          if (!seen.has(r.id)) {
            seen.add(r.id);
            merged.push(normalizeRow(r));
          }
        })
      );
      setReportRows(merged);
      setLoading(false);
    })();
    return () => { cancelled = true; };
  }, [localRange, orgId]);

  useEffect(() => {
    const endExclusive = addDays(localRange.end, 1);
    
    const validRows = reportRows.filter(r => {
      let inRange = false;
      if (r.scheduled_publish_time) {
         const d = new Date(r.scheduled_publish_time);
         if (d >= localRange.start && d < endExclusive) inRange = true;
      }
      if (!inRange && typeof shortsInRange === 'function' && shortsInRange(r, localRange.start, endExclusive).length > 0) {
         inRange = true;
      }
      return inRange;
    });

    const stats = {};
    team.forEach(m => {
      stats[m.full_name] = { 
        name: m.full_name, 
        is_external: isExternal(m),
        total: 0, 
        published: 0, 
        roles: {}, 
        contents: new Map(),
        details: [] 
      };
    });

    const ALL_ROLES = ROLE_LIST.map((r) => ({ key: r.field, label: r.label }));

    validRows.forEach(r => {
      ALL_ROLES.forEach(roleDef => {
        const personName = r[roleDef.key];
        if (personName && stats[personName]) {
          const s = stats[personName];
          s.roles[roleDef.label] = (s.roles[roleDef.label] || 0) + 1;
          s.contents.set(r.id, r);
          s.details.push({
            name: personName,
            role: roleDef.label,
            contentId: r.content_uid || r.id,
            slug: r.slug_name,
            type: r.content_type,
            channel: r.channel,
            status: r.status,
            publishTime: r.scheduled_publish_time,
            row: r
          });
        }
      });
    });

    const finalData = [];
    const roleSet = new Set();
    Object.values(stats).forEach(s => {
      if (s.contents.size > 0) {
        s.total = s.contents.size;
        s.published = Array.from(s.contents.values()).filter(c => c.status === 'Published').length;
        Object.keys(s.roles).forEach(k => roleSet.add(k));
        finalData.push(s);
      }
    });

    const sortedRoles = ALL_ROLES.filter(r => roleSet.has(r.label)).map(r => r.label);
    finalData.sort((a, b) => b.total - a.total);
    setActiveRoles(sortedRoles);
    setData(finalData);
  }, [reportRows, localRange, team]);

  const handleExport = () => {
    import('xlsx-js-style').then(XLSX => {
      const summarySheet = data.map(d => {
        const row = { Name: d.name, 'Total contents': d.total, 'Published': d.published };
        activeRoles.forEach(r => row[r] = d.roles[r] || 0);
        return row;
      });

      const detailsSheet = [];
      data.forEach(d => {
        d.details.forEach(det => {
          detailsSheet.push({
            Name: det.name,
            Role: det.role,
            'Content ID': det.contentId,
            'Slug Name': det.slug,
            Type: det.type,
            Channel: det.channel,
            Status: det.status,
            'Publish time': det.publishTime ? new Date(det.publishTime).toLocaleString() : ''
          });
        });
      });

      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(summarySheet), 'Summary');
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(detailsSheet), 'Details');
      XLSX.writeFile(wb, `Employee_Report_${Date.now()}.xlsx`);
    });
  };

  const toDateInput = (d) => {
    const p = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}`;
  };

  const handleDateChange = (field, val) => {
    if (!val) return;
    const d = new Date(val);
    d.setHours(0,0,0,0);
    if (!isNaN(d.getTime())) {
      setLocalRange(prev => ({ ...prev, [field]: d }));
    }
  };

  const Wrap = asPage ? PageBody : FullScreenCard;
  return (
    <Wrap onClose={onClose} title="Employee Report">
      <div className="flex flex-col h-full bg-panel">
        <div className="flex flex-wrap items-center justify-between border-b border-white/[0.06] px-6 py-4">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <label className="text-[12px] text-zinc-500">From</label>
              <input type="date" className={inputBase + " [color-scheme:dark] w-36 !py-1"} value={toDateInput(localRange.start)} onChange={e => handleDateChange('start', e.target.value)} />
            </div>
            <div className="flex items-center gap-2">
              <label className="text-[12px] text-zinc-500">To</label>
              <input type="date" className={inputBase + " [color-scheme:dark] w-36 !py-1"} value={toDateInput(localRange.end)} onChange={e => handleDateChange('end', e.target.value)} />
            </div>
          </div>
          <div className="flex items-center gap-3">
            {loading ? <span className="text-[12px] text-zinc-500">Loading...</span> : null}
            {loadError ? <span className="text-[12px] text-red-300">{loadError}</span> : null}
            <button className={btnGhost} onClick={handleExport} disabled={loading}>
              <Icon name="download" /> Download Excel
            </button>
          </div>
        </div>
        <div className="flex-1 p-6 overflow-auto bg-panel2">
          <table className="w-full text-left text-[13px] border border-white/[0.08] rounded-xl overflow-hidden">
            <thead className="bg-panel">
              <tr className="border-b border-white/[0.06] text-[11px] uppercase tracking-wider text-zinc-500">
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Total contents</th>
                <th className="px-4 py-3">Published</th>
                {activeRoles.map(r => <th key={r} className="px-4 py-3">{r}</th>)}
                <th className="px-4 py-3">Content IDs</th>
              </tr>
            </thead>
            <tbody>
              {data.map(d => (
                <tr key={d.name} className="border-b border-white/[0.03] hover:bg-white/[0.02]">
                  <td className="px-4 py-3 font-medium text-white">
                    <div className="flex items-center gap-2">
                      <span>{d.name}</span>
                      {d.is_external ? (
                        <span className="rounded-full bg-amber-500/15 text-amber-300 ring-1 ring-inset ring-amber-400/25 px-2 py-0.5 text-[10px] font-bold tracking-wider">
                          EXTERNAL
                        </span>
                      ) : null}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-emerald-400 font-bold">{d.total}</td>
                  <td className="px-4 py-3 text-sky-400">{d.published}</td>
                  {activeRoles.map(r => (
                    <td key={r} className="px-4 py-3 text-zinc-300">{d.roles[r] || 0}</td>
                  ))}
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1">
                      {Array.from(d.contents.values()).map(c => (
                        <button key={c.id} className="text-[11px] font-mono text-zinc-400 hover:text-white bg-white/[0.04] hover:bg-white/[0.1] px-1.5 py-0.5 rounded transition" onClick={() => onOpenContent(c)}>
                          {c.content_uid || c.id}
                        </button>
                      ))}
                    </div>
                  </td>
                </tr>
              ))}
              {data.length === 0 && (
                <tr>
                  <td colSpan={activeRoles.length + 4} className="px-4 py-8 text-center text-zinc-500">No data found for this date range.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </Wrap>
  );
}

function DirectoryModal({ team, onClose }) {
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
    <ModalShell title="Team directory" subtitle={`${list.length} members`} onClose={onClose} wide>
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
    </ModalShell>
  );
}

function PublishTimeModal({ row, defaultIso, onClose, onConfirm, platforms = PLATFORMS }) {
  const [when, setWhen] = useState(toLocalInput(defaultIso));
  const maxNow = toLocalInput(new Date().toISOString());
  const iso = when ? fromLocalInput(when) : '';
  const future = !!iso && new Date(iso).getTime() > Date.now() + 60000;
  const isCard = typeIsCard(row?.content_type);
  const targetPlatforms = (row && Array.isArray(row.target_platforms) && row.target_platforms.length > 0)
    ? row.target_platforms
    : ['facebook'];
  const existingLinks = isCard ? getPublishedLinks(row) : {};
  const [cardLinks, setCardLinks] = useState(() => ({ ...existingLinks }));
  const editedPlatformsRef = useRef(new Set());

  const handleConfirm = () => {
    if (isCard) {
      const latestLinks = getPublishedLinks(row);
      const mergedLinks = { ...latestLinks };
      editedPlatformsRef.current.forEach((pId) => {
        const v = (cardLinks[pId] || '').trim();
        if (v) {
          mergedLinks[pId] = v;
        } else {
          delete mergedLinks[pId];
        }
      });
      onConfirm(iso, { publishedLinks: mergedLinks });
    } else {
      onConfirm(iso);
    }
  };

  return (
    <ModalShell
      title="Confirm publish time"
      subtitle={row.slug_name || row.title || ''}
      onClose={onClose}
      footer={
        <>
          <button className={btnGhost} onClick={onClose}>Cancel</button>
          <button className={btnPrimary} disabled={!iso || future} onClick={handleConfirm}>Confirm published</button>
        </>
      }
    >
      <div className="space-y-4">
        <p className="text-[13px] text-zinc-400">
          Scheduled for: {row.scheduled_publish_time ? formatStamp(row.scheduled_publish_time) : 'not set'}
        </p>
        <Field label="When did it go live?" hint="Reports use this time. Change it only if it went live at a different time.">
          <input type="datetime-local" value={when} max={maxNow} onChange={(e) => setWhen(e.target.value)} className={`${inputBase} [color-scheme:dark]`} />
        </Field>
        {future ? <p className="text-[12px] text-red-400">The publish time cannot be in the future.</p> : null}
        {isCard ? (
          <div className="pt-2 border-t border-white/[0.08] space-y-3">
            <p className="text-[12px] font-medium text-zinc-300">Published links (optional)</p>
            {targetPlatforms.map((pId) => {
              const pObj = (platforms || []).find((p) => p.id === pId);
              const label = pObj ? (pObj.label || pObj.name || pId) : pId;
              return (
                <Field key={pId} label={label}>
                  <input
                    type="url"
                    value={cardLinks[pId] || ''}
                    onChange={(e) => {
                      editedPlatformsRef.current.add(pId);
                      setCardLinks((prev) => ({ ...prev, [pId]: e.target.value }));
                    }}
                    className={inputBase}
                    placeholder="https://..."
                  />
                </Field>
              );
            })}
          </div>
        ) : null}
      </div>
    </ModalShell>
  );
}

function PublishCheckModal({ row, actor, onClose, onYes, onNewTime, onAskManager }) {
  const [choice, setChoice] = useState(null);
  const [newTime, setNewTime] = useState(() => toLocalInput(row.scheduled_publish_time || new Date().toISOString()));
  const [newReason, setNewReason] = useState('');
  const [askReason, setAskReason] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onClose]);

  const iso = newTime ? fromLocalInput(newTime) : '';
  const isFuture = Boolean(newTime) && new Date(iso).getTime() >= Date.now() + 60000;
  const canNewTime = canRescheduleRow(actor, row);

  let valid = false;
  if (choice === 'yes') {
    valid = true;
  } else if (choice === 'new_time') {
    valid = isFuture && newReason.trim().length >= 3;
  } else if (choice === 'ask_manager') {
    valid = askReason.trim().length >= 3;
  }

  const handleConfirm = async () => {
    if (!valid || busy) return;
    setBusy(true);
    try {
      if (choice === 'yes') {
        onYes();
      } else if (choice === 'new_time') {
        const ok = await onNewTime(iso, newReason.trim());
        if (!ok) setBusy(false);
      } else if (choice === 'ask_manager') {
        const ok = await onAskManager(askReason.trim());
        if (!ok) setBusy(false);
      }
    } catch {
      setBusy(false);
    }
  };

  return (
    <ModalShell
      title="Did it go out?"
      subtitle={row.slug_name || row.title || ''}
      onClose={onClose}
      footer={
        <>
          <button type="button" className={btnGhost} onClick={onClose} disabled={busy}>Cancel</button>
          <button type="button" className={btnPrimary} disabled={!valid || busy} onClick={handleConfirm}>
            {busy ? 'Saving...' : 'Confirm'}
          </button>
        </>
      }
    >
      <div className="space-y-4">
        <p className="text-[13px] text-zinc-400">
          Scheduled for: {row.scheduled_publish_time ? formatStamp(row.scheduled_publish_time) : 'not set'}
        </p>

        {row.publish_help_at ? (
          <div className="rounded-xl border border-amber-500/20 bg-amber-500/[0.05] p-3 text-[13px] text-amber-200">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-amber-400">
              Asked by {row.publish_help_by || 'Unknown'} · {formatStamp(row.publish_help_at)}
            </div>
            {row.publish_help_note ? (
              <p className="mt-1 text-zinc-300 whitespace-pre-wrap">{row.publish_help_note}</p>
            ) : null}
          </div>
        ) : null}

        <div className="space-y-2">
          <button
            type="button"
            onClick={() => setChoice('yes')}
            className={`flex min-h-[44px] w-full items-center justify-between rounded-xl border px-4 py-3 text-left text-[14px] font-medium transition ${
              choice === 'yes'
                ? 'border-sky-400/60 bg-sky-500/10 text-white ring-1 ring-sky-500/30'
                : 'border-white/[0.08] bg-white/[0.03] text-zinc-300 hover:bg-white/[0.06]'
            }`}
          >
            <span>Yes, it went out</span>
            {choice === 'yes' ? <Icon name="check" className="h-4 w-4 text-sky-400" /> : null}
          </button>

          {canNewTime ? (
            <button
              type="button"
              onClick={() => setChoice('new_time')}
              className={`flex min-h-[44px] w-full items-center justify-between rounded-xl border px-4 py-3 text-left text-[14px] font-medium transition ${
                choice === 'new_time'
                  ? 'border-sky-400/60 bg-sky-500/10 text-white ring-1 ring-sky-500/30'
                  : 'border-white/[0.08] bg-white/[0.03] text-zinc-300 hover:bg-white/[0.06]'
              }`}
            >
              <span>No, new time</span>
              {choice === 'new_time' ? <Icon name="check" className="h-4 w-4 text-sky-400" /> : null}
            </button>
          ) : null}

          {!row.publish_help_at ? (
            <button
              type="button"
              onClick={() => setChoice('ask_manager')}
              className={`flex min-h-[44px] w-full items-center justify-between rounded-xl border px-4 py-3 text-left text-[14px] font-medium transition ${
                choice === 'ask_manager'
                  ? 'border-sky-400/60 bg-sky-500/10 text-white ring-1 ring-sky-500/30'
                  : 'border-white/[0.08] bg-white/[0.03] text-zinc-300 hover:bg-white/[0.06]'
              }`}
            >
              <span>No, a Manager must decide</span>
              {choice === 'ask_manager' ? <Icon name="check" className="h-4 w-4 text-sky-400" /> : null}
            </button>
          ) : null}
        </div>

        {choice === 'yes' ? (
          <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-3 text-[13px] text-zinc-300">
            This will open the Publish window so you can confirm and complete publishing.
          </div>
        ) : null}

        {canNewTime && choice === 'new_time' ? (
          <div className="space-y-3 rounded-xl border border-white/[0.08] bg-white/[0.02] p-3.5">
            <Field label="New scheduled time" hint="Must be at least 1 minute in the future">
              <input
                type="datetime-local"
                value={newTime}
                onChange={(e) => setNewTime(e.target.value)}
                className={`${inputBase} [color-scheme:dark]`}
              />
            </Field>
            {Boolean(newTime) && !isFuture ? (
              <p className="text-[12px] text-red-400">Must be at least 1 minute in the future</p>
            ) : null}
            <Field label="Reason" hint="Explain why the publish time was changed (at least 3 characters)">
              <textarea
                rows={2}
                value={newReason}
                onChange={(e) => setNewReason(e.target.value)}
                placeholder="Reason for rescheduling..."
                className={inputBase}
              />
            </Field>
          </div>
        ) : null}

        {choice === 'ask_manager' ? (
          <div className="space-y-3 rounded-xl border border-white/[0.08] bg-white/[0.02] p-3.5">
            <Field label="Note for Managers" hint="Explain why you need a Manager decision (at least 3 characters)">
              <textarea
                rows={3}
                value={askReason}
                onChange={(e) => setAskReason(e.target.value)}
                placeholder="Describe what is blocked or why Managers must decide..."
                className={inputBase}
              />
            </Field>
          </div>
        ) : null}
      </div>
    </ModalShell>
  );
}


function AdvertisersModal({ advertisers = [], onClose, onAdd, onUpdate }) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);

  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editLogoUrl, setEditLogoUrl] = useState('');
  const [editNote, setEditNote] = useState('');
  const [editBusy, setEditBusy] = useState(false);

  const sorted = useMemo(() => {
    const list = [...(advertisers || [])];
    const active = list.filter((a) => a.active !== false).sort((a, b) => (a.name || '').localeCompare(b.name || ''));
    const inactive = list.filter((a) => a.active === false).sort((a, b) => (a.name || '').localeCompare(b.name || ''));
    return [...active, ...inactive];
  }, [advertisers]);

  const handleAdd = async (e) => {
    if (e) e.preventDefault();
    const cleanName = name.trim();
    if (!cleanName || busy) return;
    setBusy(true);
    try {
      const ok = await onAdd({
        name: cleanName,
        phone: phone.trim(),
        logo_url: logoUrl.trim(),
        note: note.trim(),
      });
      if (ok) {
        setName('');
        setPhone('');
        setLogoUrl('');
        setNote('');
      }
    } finally {
      setBusy(false);
    }
  };

  const startEdit = (a) => {
    setEditingId(a.id);
    setEditName(a.name || '');
    setEditPhone(a.phone || '');
    setEditLogoUrl(a.logo_url || '');
    setEditNote(a.note || '');
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditName('');
    setEditPhone('');
    setEditLogoUrl('');
    setEditNote('');
  };

  const handleSaveEdit = async (id) => {
    const cleanName = editName.trim();
    if (!cleanName || editBusy) return;
    setEditBusy(true);
    try {
      const ok = await onUpdate(id, {
        name: cleanName,
        phone: editPhone.trim(),
        logo_url: editLogoUrl.trim(),
        note: editNote.trim(),
      });
      if (ok) {
        cancelEdit();
      }
    } finally {
      setEditBusy(false);
    }
  };

  const handleToggleActive = async (a) => {
    await onUpdate(a.id, { active: !a.active });
  };

  return (
    <ModalShell
      title="Advertisers"
      subtitle="Companies that advertise on our channels. Inactive advertisers cannot be picked for new ads; old ads keep them."
      onClose={onClose}
      wide
    >
      <div className="mb-6 rounded-2xl border border-white/[0.08] bg-white/[0.03] p-4">
        <div className="mb-3 text-[12px] font-semibold uppercase tracking-wider text-zinc-500">Add an advertiser</div>
        <form onSubmit={handleAdd} className="space-y-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <input
                className={`${inputBase} min-h-[44px]`}
                placeholder="Advertiser name *"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div>
              <input
                className={`${inputBase} min-h-[44px]`}
                placeholder="Phone (optional)"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
              <p className="mt-1 text-[11px] text-zinc-500">Use the international format, e.g. +8801XXXXXXXXX</p>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input
              className={`${inputBase} min-h-[44px]`}
              placeholder="Logo link (optional)"
              value={logoUrl}
              onChange={(e) => setLogoUrl(e.target.value)}
            />
            <input
              className={`${inputBase} min-h-[44px]`}
              placeholder="Note (optional)"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>
          <div className="flex justify-end pt-1">
            <button
              type="submit"
              className={`${btnPrimary} min-h-[44px] !px-5`}
              disabled={!name.trim() || busy}
            >
              <Icon name="plus" /> {busy ? 'Adding…' : 'Add advertiser'}
            </button>
          </div>
        </form>
      </div>

      <div className="space-y-2">
        {sorted.length === 0 ? (
          <div className="py-12 text-center text-[13px] text-zinc-500">
            No advertisers yet.
          </div>
        ) : (
          sorted.map((a) => {
            const isEditing = editingId === a.id;
            return (
              <div
                key={a.id}
                className={`rounded-2xl border border-white/[0.08] bg-white/[0.02] transition ${a.active ? '' : 'opacity-60'}`}
              >
                {isEditing ? (
                  <div className="space-y-3 p-4">
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">Name *</label>
                        <input
                          autoFocus
                          className={`${inputBase} min-h-[44px]`}
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          placeholder="Advertiser name"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">Phone</label>
                        <input
                          className={`${inputBase} min-h-[44px]`}
                          value={editPhone}
                          onChange={(e) => setEditPhone(e.target.value)}
                          placeholder="Phone (optional)"
                        />
                        <p className="mt-1 text-[11px] text-zinc-500">Use the international format, e.g. +8801XXXXXXXXX</p>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">Logo link</label>
                        <input
                          className={`${inputBase} min-h-[44px]`}
                          value={editLogoUrl}
                          onChange={(e) => setEditLogoUrl(e.target.value)}
                          placeholder="Logo link (optional)"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">Note</label>
                        <input
                          className={`${inputBase} min-h-[44px]`}
                          value={editNote}
                          onChange={(e) => setEditNote(e.target.value)}
                          placeholder="Note (optional)"
                        />
                      </div>
                    </div>
                    <div className="flex items-center justify-end gap-2 pt-1">
                      <button
                        type="button"
                        className={`${btnGhost} min-h-[44px] !px-4`}
                        onClick={cancelEdit}
                        disabled={editBusy}
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        className={`${btnPrimary} min-h-[44px] !px-4`}
                        disabled={!editName.trim() || editBusy}
                        onClick={() => handleSaveEdit(a.id)}
                      >
                        {editBusy ? 'Saving…' : 'Save'}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-[14px] text-white truncate">{a.name}</span>
                        {!a.active ? (
                          <span className="inline-flex items-center rounded-sm bg-zinc-500/15 px-1.5 py-0.5 text-[10px] font-medium text-zinc-400">
                            Inactive
                          </span>
                        ) : null}
                      </div>
                      {(a.phone || a.note) ? (
                        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[12px] text-zinc-400">
                          {a.phone ? <span className="truncate">{a.phone}</span> : null}
                          {a.phone && a.note ? <span className="text-zinc-600">•</span> : null}
                          {a.note ? <span className="truncate text-zinc-500">{a.note}</span> : null}
                        </div>
                      ) : null}
                    </div>
                    <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-white/[0.04]">
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] text-zinc-400 select-none">{a.active ? 'Active' : 'Inactive'}</span>
                        <div className="min-h-[44px] min-w-[44px] flex items-center justify-center">
                          <Toggle on={a.active !== false} onChange={() => handleToggleActive(a)} />
                        </div>
                      </div>
                      <button
                        type="button"
                        className={`${btnGhost} min-h-[44px] !px-4`}
                        onClick={() => startEdit(a)}
                      >
                        Edit
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </ModalShell>
  );
}

export { NewContentModal, AddChannelModal, AddPlatformModal, ReasonModal, TeamModal, KpiModal, BulkScheduleModal, ProfileModal, MyWorkModal, EmployeeReportModal, DirectoryModal, PublishTimeModal, AdvertisersModal, PublishCheckModal };



export function ExternalPeopleModal({ team = [], actor, onClose, onAdd, onUpdate }) {
  const canManage = canManageExternals(actor);
  const externals = useMemo(() => team.filter(isExternal), [team]);

  const [fullName, setFullName] = useState('');
  const [nickname, setNickname] = useState('');
  const [phone, setPhone] = useState('');
  const [designation, setDesignation] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [note, setNote] = useState('');
  const [roles, setRoles] = useState([]);
  const [busy, setBusy] = useState(false);

  const [editingId, setEditingId] = useState(null);
  const [editFullName, setEditFullName] = useState('');
  const [editNickname, setEditNickname] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editDesignation, setEditDesignation] = useState('');
  const [editAvatarUrl, setEditAvatarUrl] = useState('');
  const [editNote, setEditNote] = useState('');
  const [editRoles, setEditRoles] = useState([]);
  const [editBusy, setEditBusy] = useState(false);

  const sorted = useMemo(() => {
    const active = externals.filter((m) => m.active !== false).sort((a, b) => (a.full_name || '').localeCompare(b.full_name || ''));
    const inactive = externals.filter((m) => m.active === false).sort((a, b) => (a.full_name || '').localeCompare(b.full_name || ''));
    return [...active, ...inactive];
  }, [externals]);

  const normalizedAddPhone = normalizePhone(phone);
  const isNickValid = /^[A-Za-z]{1,20}$/.test(nickname.trim());
  const canSubmit = !!(fullName.trim() && isNickValid && normalizedAddPhone && roles.length > 0 && !busy);

  const handleAdd = async (e) => {
    if (e) e.preventDefault();
    if (!canSubmit) return;
    setBusy(true);
    try {
      const ok = await onAdd({
        full_name: fullName.trim(),
        nickname: nickname.trim(),
        phone: phone.trim(),
        designation: designation.trim(),
        avatar_url: avatarUrl.trim(),
        external_note: note.trim(),
        roles,
      });
      if (ok) {
        setFullName('');
        setNickname('');
        setPhone('');
        setDesignation('');
        setAvatarUrl('');
        setNote('');
        setRoles([]);
      }
    } finally {
      setBusy(false);
    }
  };

  const startEdit = (m) => {
    setEditingId(m.id);
    setEditFullName(m.full_name || '');
    setEditNickname(m.nickname || '');
    setEditPhone(m.phone || '');
    setEditDesignation(m.designation || '');
    setEditAvatarUrl(m.avatar_url || '');
    setEditNote(m.external_note || '');
    const activeR = ROLE_LIST.filter((r) => m[r.key] === true).map((r) => r.key);
    setEditRoles(activeR);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditFullName('');
    setEditNickname('');
    setEditPhone('');
    setEditDesignation('');
    setEditAvatarUrl('');
    setEditNote('');
    setEditRoles([]);
  };

  const normalizedEditPhone = normalizePhone(editPhone);
  const isEditNickValid = /^[A-Za-z]{1,20}$/.test(editNickname.trim());
  const canSaveEdit = !!(editFullName.trim() && isEditNickValid && normalizedEditPhone && editRoles.length > 0 && !editBusy);

  const handleSaveEdit = async (id) => {
    if (!canSaveEdit) return;
    setEditBusy(true);
    try {
      const patch = {
        full_name: editFullName.trim(),
        nickname: editNickname.trim(),
        phone: normalizedEditPhone,
        whatsapp: normalizedEditPhone,
        designation: editDesignation.trim() || null,
        avatar_url: editAvatarUrl.trim() || null,
        external_note: editNote.trim() || null,
      };
      ROLE_LIST.forEach((r) => {
        patch[r.key] = editRoles.includes(r.key);
      });
      const ok = await onUpdate(id, patch);
      if (ok) {
        cancelEdit();
      }
    } finally {
      setEditBusy(false);
    }
  };

  return (
    <ModalShell
      title="External people"
      subtitle="People outside the team who are called for shoots. They have no login and cannot see the app."
      onClose={onClose}
      wide
    >
      {!canManage ? (
        <div className="mb-4 rounded-xl border border-white/[0.08] bg-white/[0.02] p-3 text-[13px] text-zinc-400">
          Only the Owner, Managers, Producers and Production Managers can add or edit external people.
        </div>
      ) : null}

      {canManage ? (
        <div className="mb-6 rounded-2xl border border-white/[0.08] bg-white/[0.03] p-4">
          <div className="mb-3 text-[12px] font-semibold uppercase tracking-wider text-zinc-500">Add external person</div>
          <form onSubmit={handleAdd} className="space-y-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <input
                  className={`${inputBase} min-h-[44px]`}
                  placeholder="Full name *"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                />
              </div>
              <div>
                <input
                  className={`${inputBase} min-h-[44px]`}
                  placeholder="Nickname * (One English word)"
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value.replace(/[^A-Za-z]/g, '').slice(0, 20))}
                />
              </div>
              <div>
                <input
                  className={`${inputBase} min-h-[44px]`}
                  placeholder="Phone * (01XXXXXXXXX or +8801XXXXXXXXX)"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
                <p className="mt-1 text-[11px] text-zinc-500">
                  {phone.trim() ? (normalizedAddPhone ? `Will be saved as: ${normalizedAddPhone}` : 'Check the phone number') : '01XXXXXXXXX or +8801XXXXXXXXX'}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <input
                className={`${inputBase} min-h-[44px]`}
                placeholder="Designation / organisation (optional)"
                value={designation}
                onChange={(e) => setDesignation(e.target.value)}
              />
              <input
                className={`${inputBase} min-h-[44px]`}
                placeholder="Photo link (optional)"
                value={avatarUrl}
                onChange={(e) => setAvatarUrl(e.target.value)}
              />
              <input
                className={`${inputBase} min-h-[44px]`}
                placeholder="Note (optional)"
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </div>

            <div className="mt-2">
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">
                Skills * (select at least one)
              </label>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {ROLE_LIST.map((r) => {
                  const checked = roles.includes(r.key);
                  return (
                    <label
                      key={r.key}
                      className={`flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border p-2 text-[12px] transition select-none ${
                        checked
                          ? 'border-sky-400/50 bg-sky-500/10 text-white font-medium'
                          : 'border-white/[0.08] bg-white/[0.02] text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      <input
                        type="checkbox"
                        className="h-4 w-4 rounded border-zinc-700 bg-zinc-900 text-sky-500 focus:ring-0"
                        checked={checked}
                        onChange={() => {
                          setRoles((prev) =>
                            checked ? prev.filter((k) => k !== r.key) : [...prev, r.key]
                          );
                        }}
                      />
                      <span className="truncate">{r.label}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="submit"
                className={`${btnPrimary} min-h-[44px] !px-5`}
                disabled={!canSubmit}
              >
                <Icon name="plus" /> {busy ? 'Adding…' : 'Add external person'}
              </button>
            </div>
          </form>
        </div>
      ) : null}

      <div className="space-y-2">
        {sorted.length === 0 ? (
          <div className="py-12 text-center text-[13px] text-zinc-500">
            No external people yet.
          </div>
        ) : (
          sorted.map((m) => {
            const isEditing = editingId === m.id;
            const activeRolesList = ROLE_LIST.filter((r) => m[r.key] === true);

            return (
              <div
                key={m.id}
                className={`rounded-2xl border border-white/[0.08] bg-white/[0.02] transition ${m.active ? '' : 'opacity-60'}`}
              >
                {isEditing ? (
                  <div className="space-y-3 p-4">
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <div>
                        <label className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">Full name *</label>
                        <input
                          autoFocus
                          className={`${inputBase} min-h-[44px]`}
                          value={editFullName}
                          onChange={(e) => setEditFullName(e.target.value)}
                          placeholder="Full name"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">Nickname *</label>
                        <input
                          className={`${inputBase} min-h-[44px]`}
                          value={editNickname}
                          onChange={(e) => setEditNickname(e.target.value.replace(/[^A-Za-z]/g, '').slice(0, 20))}
                          placeholder="One English word"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">Phone *</label>
                        <input
                          className={`${inputBase} min-h-[44px]`}
                          value={editPhone}
                          onChange={(e) => setEditPhone(e.target.value)}
                          placeholder="Phone number"
                        />
                        <p className="mt-1 text-[11px] text-zinc-500">
                          {editPhone.trim() ? (normalizedEditPhone ? `Will be saved as: ${normalizedEditPhone}` : 'Check the phone number') : '01XXXXXXXXX or +8801XXXXXXXXX'}
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <div>
                        <label className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">Designation</label>
                        <input
                          className={`${inputBase} min-h-[44px]`}
                          value={editDesignation}
                          onChange={(e) => setEditDesignation(e.target.value)}
                          placeholder="Designation / organisation"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">Photo link</label>
                        <input
                          className={`${inputBase} min-h-[44px]`}
                          value={editAvatarUrl}
                          onChange={(e) => setEditAvatarUrl(e.target.value)}
                          placeholder="Photo link"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">Note</label>
                        <input
                          className={`${inputBase} min-h-[44px]`}
                          value={editNote}
                          onChange={(e) => setEditNote(e.target.value)}
                          placeholder="Note"
                        />
                      </div>
                    </div>

                    <div className="mt-2">
                      <label className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">
                        Skills * (select at least one)
                      </label>
                      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                        {ROLE_LIST.map((r) => {
                          const checked = editRoles.includes(r.key);
                          return (
                            <label
                              key={r.key}
                              className={`flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border p-2 text-[12px] transition select-none ${
                                checked
                                  ? 'border-sky-400/50 bg-sky-500/10 text-white font-medium'
                                  : 'border-white/[0.08] bg-white/[0.02] text-zinc-400 hover:text-zinc-200'
                              }`}
                            >
                              <input
                                type="checkbox"
                                className="h-4 w-4 rounded border-zinc-700 bg-zinc-900 text-sky-500 focus:ring-0"
                                checked={checked}
                                onChange={() => {
                                  setEditRoles((prev) =>
                                    checked ? prev.filter((k) => k !== r.key) : [...prev, r.key]
                                  );
                                }}
                              />
                              <span className="truncate">{r.label}</span>
                            </label>
                          );
                        })}
                      </div>
                    </div>

                    <div className="flex items-center justify-end gap-2 pt-1">
                      <button
                        type="button"
                        className={`${btnGhost} min-h-[44px] !px-4`}
                        onClick={cancelEdit}
                        disabled={editBusy}
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        className={`${btnPrimary} min-h-[44px] !px-4`}
                        disabled={!canSaveEdit}
                        onClick={() => handleSaveEdit(m.id)}
                      >
                        {editBusy ? 'Saving…' : 'Save'}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Avatar member={m} size="h-9 w-9" text="text-[13px]" />
                        <span className="font-bold text-[14px] text-white">{m.full_name}</span>
                        {m.nickname ? <span className="text-zinc-400 text-[12px]">({m.nickname})</span> : null}
                        <span className="rounded-full bg-amber-500/15 text-amber-300 ring-1 ring-inset ring-amber-400/25 px-2 py-0.5 text-[10px] font-bold tracking-wider">
                          EXTERNAL
                        </span>
                        {!m.active ? (
                          <span className="inline-flex items-center rounded-sm bg-zinc-500/15 px-1.5 py-0.5 text-[10px] font-medium text-zinc-400">
                            Inactive
                          </span>
                        ) : null}
                      </div>

                      <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[12px] text-zinc-400">
                        {m.designation ? <span className="text-zinc-300">{m.designation}</span> : null}
                        {m.designation && m.phone ? <span className="text-zinc-600">•</span> : null}
                        {m.phone ? <span className="font-mono text-zinc-300">{m.phone}</span> : null}
                        {m.external_note ? (
                          <>
                            <span className="text-zinc-600">•</span>
                            <span className="italic text-zinc-500">{m.external_note}</span>
                          </>
                        ) : null}
                      </div>

                      {activeRolesList.length > 0 ? (
                        <div className="mt-2 flex flex-wrap gap-1">
                          {activeRolesList.map((r) => (
                            <span
                              key={r.key}
                              className="rounded-full bg-white/[0.06] text-zinc-300 ring-1 ring-inset ring-white/10 px-2 py-0.5 text-[10px] font-medium"
                            >
                              {r.label}
                            </span>
                          ))}
                        </div>
                      ) : null}
                    </div>

                    {canManage ? (
                      <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-white/[0.04]">
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] text-zinc-400 select-none">{m.active ? 'Active' : 'Inactive'}</span>
                          <div className="min-h-[44px] min-w-[44px] flex items-center justify-center">
                            <Toggle on={m.active !== false} onChange={() => onUpdate(m.id, { active: !m.active })} />
                          </div>
                        </div>
                        <button
                          type="button"
                          className={`${btnGhost} min-h-[44px] !px-4`}
                          onClick={() => startEdit(m)}
                        >
                          Edit
                        </button>
                      </div>
                    ) : null}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </ModalShell>
  );
}

function makeFieldKey() {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let res = 'f';
  for (let i = 0; i < 6; i++) {
    res += chars[Math.floor(Math.random() * chars.length)];
  }
  return res;
}

const HISTORY_FIELD_LABELS = {
  source_package: 'Source package',
  source_file_name: 'Source file',
  current_file_name: 'Current file',
  designed_by: 'Designed by',
  archive_location: 'Archive location',
  name: 'Name',
  channel: 'Channel',
  number: 'Number',
  active: 'Active',
  sample_url: 'Sample link',
  fields: 'Card fields changed',
};

const renderHistoryVal = (v) => {
  if (v === '' || v === null || v === undefined) return '(empty)';
  if (typeof v === 'boolean') return v ? 'true' : 'false';
  if (typeof v === 'object') return JSON.stringify(v);
  return String(v);
};

export function PhotoTemplatesModal({
  templates = [],
  channels = [],
  actor,
  onClose,
  onAdd,
  onUpdate,
  onDelete,
}) {
  const canManage = canManagePhotoTemplates(actor);

  const [selectedChannel, setSelectedChannel] = useState('all');
  const [editing, setEditing] = useState(null);
  const [editorError, setEditorError] = useState('');
  const [editorBusy, setEditorBusy] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [historyTemplate, setHistoryTemplate] = useState(null);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState('');
  const [historyEntries, setHistoryEntries] = useState([]);

  const openHistory = async (t) => {
    setHistoryTemplate(t);
    setHistoryLoading(true);
    setHistoryError('');
    setHistoryEntries([]);
    try {
      if (supabase) {
        const { data, error } = await supabase
          .from('photo_card_template_history')
          .select('*')
          .eq('template_id', t.id)
          .order('changed_at', { ascending: false })
          .limit(100);
        if (error) {
          setHistoryError(error.message || 'Could not load history');
        } else {
          setHistoryEntries(data || []);
        }
      } else {
        setHistoryEntries([]);
      }
    } catch (err) {
      setHistoryError(err?.message || 'Could not load history');
    } finally {
      setHistoryLoading(false);
    }
  };

  const startNewTemplate = () => {
    if (!canManage) return;
    const defaultChan = selectedChannel !== 'all' ? selectedChannel : (channels[0] || 'Default');
    const channelTemplates = (templates || []).filter((t) => t.channel === defaultChan);
    const maxNum = channelTemplates.reduce((max, t) => Math.max(max, Number(t.number) || 0), 0);
    setEditorError('');
    setEditing({
      isNew: true,
      channel: defaultChan,
      number: String(maxNum + 1),
      name: '',
      sample_url: '',
      source_package: '',
      source_file_name: '',
      current_file_name: '',
      designed_by: '',
      archive_location: '',
      last_change_note: '',
      originalInfo: {
        source_package: '',
        source_file_name: '',
        current_file_name: '',
        designed_by: '',
      },
      fields: [
        { key: makeFieldKey(), label: '', type: 'short', required: true, max_length: '' },
      ],
    });
  };

  const startEditTemplate = (t) => {
    if (!canManage) return;
    setEditorError('');
    setEditing({
      isNew: false,
      id: t.id,
      channel: t.channel || (channels[0] || 'Default'),
      number: String(t.number),
      name: t.name || '',
      sample_url: t.sample_url || '',
      source_package: t.source_package || '',
      source_file_name: t.source_file_name || '',
      current_file_name: t.current_file_name || '',
      designed_by: t.designed_by || '',
      archive_location: t.archive_location || '',
      last_change_note: '',
      originalInfo: {
        source_package: (t.source_package || '').trim(),
        source_file_name: (t.source_file_name || '').trim(),
        current_file_name: (t.current_file_name || '').trim(),
        designed_by: (t.designed_by || '').trim(),
      },
      fields: Array.isArray(t.fields) && t.fields.length > 0
        ? t.fields.map((f) => ({
            key: f.key || makeFieldKey(),
            label: f.label || '',
            type: f.type || 'short',
            required: f.required !== false,
            max_length: f.max_length != null ? String(f.max_length) : '',
          }))
        : [{ key: makeFieldKey(), label: '', type: 'short', required: true, max_length: '' }],
    });
  };

  const handleChannelChange = (newChan) => {
    if (editing.isNew) {
      const channelTemplates = (templates || []).filter((t) => t.channel === newChan);
      const maxNum = channelTemplates.reduce((max, t) => Math.max(max, Number(t.number) || 0), 0);
      setEditing((prev) => ({ ...prev, channel: newChan, number: String(maxNum + 1) }));
    } else {
      setEditing((prev) => ({ ...prev, channel: newChan }));
    }
  };

  const addField = () => {
    if (!canManage) return;
    setEditing((prev) => ({
      ...prev,
      fields: [
        ...prev.fields,
        { key: makeFieldKey(), label: '', type: 'short', required: true, max_length: '' },
      ],
    }));
  };

  const updateField = (idx, patch) => {
    if (!canManage) return;
    setEditing((prev) => {
      const next = [...prev.fields];
      next[idx] = { ...next[idx], ...patch };
      return { ...prev, fields: next };
    });
  };

  const moveFieldUp = (idx) => {
    if (!canManage || idx <= 0) return;
    setEditing((prev) => {
      const next = [...prev.fields];
      const temp = next[idx - 1];
      next[idx - 1] = next[idx];
      next[idx] = temp;
      return { ...prev, fields: next };
    });
  };

  const moveFieldDown = (idx) => {
    if (!canManage || idx >= editing.fields.length - 1) return;
    setEditing((prev) => {
      const next = [...prev.fields];
      const temp = next[idx + 1];
      next[idx + 1] = next[idx];
      next[idx] = temp;
      return { ...prev, fields: next };
    });
  };

  const removeField = (idx) => {
    if (!canManage || editing.fields.length <= 1) return;
    setEditing((prev) => ({
      ...prev,
      fields: prev.fields.filter((_, i) => i !== idx),
    }));
  };

  const handleSaveEditor = async (e) => {
    if (e) e.preventDefault();
    if (editorBusy || !canManage) return;
    setEditorError('');

    const cleanName = (editing.name || '').trim();
    if (!cleanName) {
      setEditorError('Template name is required');
      return;
    }
    const num = parseInt(editing.number, 10);
    if (!num || num < 1) {
      setEditorError('Template number must be at least 1');
      return;
    }
    if (!editing.channel) {
      setEditorError('Channel is required');
      return;
    }
    const cleanSample = (editing.sample_url || '').trim();
    if (cleanSample && !/^https?:\/\//i.test(cleanSample)) {
      setEditorError('Sample picture link must start with http:// or https://');
      return;
    }
    const cleanSourcePkg = (editing.source_package || '').trim();
    if (!cleanSourcePkg) {
      setEditorError('Source package name is required');
      return;
    }
    const cleanSourceFile = (editing.source_file_name || '').trim();
    if (!cleanSourceFile) {
      setEditorError('Source file name is required');
      return;
    }
    const cleanCurrentFile = (editing.current_file_name || '').trim();
    if (!cleanCurrentFile) {
      setEditorError('Current file name is required');
      return;
    }
    const cleanDesignedBy = (editing.designed_by || '').trim();
    if (!cleanDesignedBy) {
      setEditorError('Designed by is required');
      return;
    }
    const cleanArchiveLoc = (editing.archive_location || '').trim();
    if (!cleanArchiveLoc) {
      setEditorError('Archive location is required');
      return;
    }

    const cleanCurLower = cleanCurrentFile.toLowerCase();
    const isDup = (templates || []).some(
      (t) => (!editing.isNew ? t.id !== editing.id : true) &&
             (t.current_file_name || '').trim().toLowerCase() === cleanCurLower
    );
    if (isDup) {
      setEditorError('This current file name is already used by another template');
      return;
    }

    const orig = editing.originalInfo || {};
    const fileDetailsChanged = !editing.isNew && (
      cleanSourcePkg !== (orig.source_package || '') ||
      cleanSourceFile !== (orig.source_file_name || '') ||
      cleanCurrentFile !== (orig.current_file_name || '') ||
      cleanDesignedBy !== (orig.designed_by || '')
    );
    const cleanNote = (editing.last_change_note || '').trim();
    if (fileDetailsChanged && !cleanNote) {
      setEditorError('Please write a short note about what changed in the template file information');
      return;
    }

    if (!editing.fields || editing.fields.length === 0) {
      setEditorError('At least one field is required');
      return;
    }
    for (let i = 0; i < editing.fields.length; i++) {
      const f = editing.fields[i];
      if (!f.label || !f.label.trim()) {
        setEditorError(`Field #${i + 1} label cannot be empty`);
        return;
      }
      if ((f.type === 'short' || f.type === 'long') && f.max_length) {
        const ml = parseInt(f.max_length, 10);
        if (isNaN(ml) || ml < 1 || ml > 2000) {
          setEditorError(`Field "${f.label}" max length must be between 1 and 2000`);
          return;
        }
      }
    }

    // Unique field labels check (case-insensitive)
    const labels = editing.fields.map((f) => f.label.trim().toLowerCase());
    const seen = new Set();
    for (const l of labels) {
      if (seen.has(l)) {
        setEditorError(`Duplicate field label: "${l}". Labels inside a template must be unique.`);
        return;
      }
      seen.add(l);
    }

    const cleanedFields = editing.fields.map((f) => {
      const isText = f.type === 'short' || f.type === 'long';
      const ml = isText && f.max_length ? parseInt(f.max_length, 10) : null;
      return {
        key: f.key,
        label: f.label.trim(),
        type: f.type,
        required: !!f.required,
        max_length: ml,
      };
    });

    setEditorBusy(true);
    try {
      let ok = false;
      if (editing.isNew) {
        ok = await onAdd({
          channel: editing.channel,
          number: num,
          name: cleanName,
          sample_url: cleanSample || null,
          source_package: cleanSourcePkg,
          source_file_name: cleanSourceFile,
          current_file_name: cleanCurrentFile,
          designed_by: cleanDesignedBy,
          archive_location: cleanArchiveLoc,
          fields: cleanedFields,
          ...(cleanNote ? { last_change_note: cleanNote } : {}),
        });
      } else {
        ok = await onUpdate(editing.id, {
          channel: editing.channel,
          number: num,
          name: cleanName,
          sample_url: cleanSample || null,
          source_package: cleanSourcePkg,
          source_file_name: cleanSourceFile,
          current_file_name: cleanCurrentFile,
          designed_by: cleanDesignedBy,
          archive_location: cleanArchiveLoc,
          fields: cleanedFields,
          ...(cleanNote ? { last_change_note: cleanNote } : {}),
        });
      }
      if (ok) {
        setEditing(null);
      }
    } finally {
      setEditorBusy(false);
    }
  };

  const channelGroups = useMemo(() => {
    const activeChans = selectedChannel === 'all' ? channels : [selectedChannel];
    const groups = [];
    activeChans.forEach((ch) => {
      const match = (templates || []).filter((t) => t.channel === ch);
      if (match.length > 0 || selectedChannel !== 'all') {
        const active = match
          .filter((t) => t.active !== false)
          .sort((a, b) => (Number(a.number) || 0) - (Number(b.number) || 0));
        const inactive = match
          .filter((t) => t.active === false)
          .sort((a, b) => (Number(a.number) || 0) - (Number(b.number) || 0));
        groups.push({
          channel: ch,
          templates: [...active, ...inactive],
        });
      }
    });
    return groups;
  }, [templates, channels, selectedChannel]);

  return (
    <ModalShell
      title="Photo Card Templates"
      subtitle={
        historyTemplate
          ? `Change history for template #${historyTemplate.number} · ${historyTemplate.name}`
          : editing
            ? (editing.isNew ? 'Create a template for writers' : `Editing template #${editing.number}`)
            : 'Templates used by writers to request photo cards.'
      }
      onClose={onClose}
      wide
    >
      {historyTemplate ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
            <button
              type="button"
              onClick={() => setHistoryTemplate(null)}
              className={`${btnGhost} min-h-[44px] px-3 text-[13px] text-zinc-400 hover:text-white flex items-center gap-1.5`}
            >
              ← Back to templates
            </button>
            <span className="text-[13px] font-semibold text-zinc-300">
              Template #{historyTemplate.number} · {historyTemplate.name}
            </span>
          </div>

          {historyLoading ? (
            <div className="py-12 text-center text-[13px] text-zinc-400">Loading history…</div>
          ) : historyError ? (
            <div className="rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-[13px] text-red-300">
              Could not load history: {historyError}
            </div>
          ) : historyEntries.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-white/[0.1] p-8 text-center text-[13px] text-zinc-500">
              No history yet
            </div>
          ) : (
            <div className="space-y-3 max-h-[60vh] overflow-y-auto pr-1">
              {historyEntries.map((entry) => (
                <div
                  key={entry.id}
                  className="rounded-xl border border-white/[0.08] bg-white/[0.02] p-3 space-y-2 text-[12px]"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.04] pb-2">
                    <div className="flex items-center gap-2">
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                          entry.action === 'created'
                            ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/20'
                            : entry.action === 'deleted'
                              ? 'bg-red-500/15 text-red-300 border border-red-500/20'
                              : 'bg-sky-500/15 text-sky-300 border border-sky-500/20'
                        }`}
                      >
                        {entry.action === 'created' ? 'Created' : entry.action === 'deleted' ? 'Deleted' : 'Updated'}
                      </span>
                      <span className="font-semibold text-zinc-300">v{entry.version_no || 1}</span>
                      <span className="text-zinc-400">by {entry.changed_by || 'Unknown'}</span>
                    </div>
                    <span className="text-[11px] text-zinc-500">{formatStamp(entry.changed_at)}</span>
                  </div>

                  {entry.note && (
                    <div className="rounded-lg bg-white/[0.03] px-2.5 py-1.5 text-zinc-300 italic border border-white/[0.04]">
                      “{entry.note}”
                    </div>
                  )}

                  {entry.changes && Object.keys(entry.changes).length > 0 && (
                    <div className="space-y-1 pt-1">
                      {Object.entries(entry.changes).map(([k, change]) => {
                        const label = HISTORY_FIELD_LABELS[k] || k;
                        if (entry.action === 'created') {
                          return (
                            <div key={k} className="flex flex-wrap gap-1 text-[11px] text-zinc-400">
                              <span className="font-medium text-zinc-300">{label}:</span>
                              <span>{k === 'fields' ? 'Card fields configured' : renderHistoryVal(change)}</span>
                            </div>
                          );
                        }
                        if (k === 'fields' || (change && change.changed === true)) {
                          return (
                            <div key={k} className="flex flex-wrap gap-1 text-[11px] text-zinc-400">
                              <span className="font-medium text-zinc-300">Card fields:</span>
                              <span className="text-sky-300">Card fields changed</span>
                            </div>
                          );
                        }
                        if (change && typeof change === 'object' && ('from' in change || 'to' in change)) {
                          return (
                            <div key={k} className="flex flex-wrap items-center gap-1.5 text-[11px] text-zinc-400">
                              <span className="font-medium text-zinc-300">{label}:</span>
                              <span className="text-zinc-500">{renderHistoryVal(change.from)}</span>
                              <span className="text-zinc-600">→</span>
                              <span className="text-zinc-200">{renderHistoryVal(change.to)}</span>
                            </div>
                          );
                        }
                        return (
                          <div key={k} className="flex flex-wrap gap-1 text-[11px] text-zinc-400">
                            <span className="font-medium text-zinc-300">{label}:</span>
                            <span>{renderHistoryVal(change)}</span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      ) : editing ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className={`${btnGhost} min-h-[44px] px-3 text-[13px] text-zinc-400 hover:text-white flex items-center gap-1.5`}
            >
              ← Back to templates
            </button>
            <span className="text-[13px] font-semibold text-zinc-300">
              {editing.isNew ? 'New Template' : `Template #${editing.number} · ${editing.channel}`}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-400 mb-1">
                Channel *
              </label>
              <select
                className={`${inputBase} min-h-[44px]`}
                value={editing.channel}
                onChange={(e) => handleChannelChange(e.target.value)}
                disabled={!canManage}
              >
                {channels.map((ch) => (
                  <option key={ch} value={ch} className="bg-zinc-900 text-white">
                    {ch}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-400 mb-1">
                Number *
              </label>
              <input
                type="number"
                min="1"
                className={`${inputBase} min-h-[44px]`}
                placeholder="1"
                value={editing.number}
                onChange={(e) => {
                  const v = e.target.value.replace(/[^0-9]/g, '');
                  setEditing((prev) => ({ ...prev, number: v }));
                }}
                disabled={!canManage}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-400 mb-1">
                Name *
              </label>
              <input
                className={`${inputBase} min-h-[44px]`}
                placeholder="e.g. Quote Card, Infographic"
                value={editing.name}
                onChange={(e) => setEditing((prev) => ({ ...prev, name: e.target.value }))}
                disabled={!canManage}
              />
            </div>
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                  Sample picture link (optional)
                </label>
                {/^https?:\/\//i.test((editing.sample_url || '').trim()) && (
                  <a
                    href={editing.sample_url.trim()}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[12px] text-sky-400 hover:text-sky-300 font-medium"
                  >
                    Open ↗
                  </a>
                )}
              </div>
              <input
                className={`${inputBase} min-h-[44px]`}
                placeholder="https://..."
                value={editing.sample_url}
                onChange={(e) => setEditing((prev) => ({ ...prev, sample_url: e.target.value }))}
                disabled={!canManage}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-400 mb-1">
                Source package name *
              </label>
              <input
                className={`${inputBase} min-h-[44px]`}
                placeholder="e.g. RONY_202611"
                value={editing.source_package}
                onChange={(e) => setEditing((prev) => ({ ...prev, source_package: e.target.value }))}
                disabled={!canManage}
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-400 mb-1">
                Source file name *
              </label>
              <input
                className={`${inputBase} min-h-[44px]`}
                placeholder="e.g. Template_01.psd"
                value={editing.source_file_name}
                onChange={(e) => setEditing((prev) => ({ ...prev, source_file_name: e.target.value }))}
                disabled={!canManage}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-400 mb-1">
                Current file name *
              </label>
              <input
                className={`${inputBase} min-h-[44px]`}
                placeholder="Channel Code, Channel Name, Card Type, Source Package Name, Card name"
                value={editing.current_file_name}
                onChange={(e) => setEditing((prev) => ({ ...prev, current_file_name: e.target.value }))}
                disabled={!canManage}
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-400 mb-1">
                Designed by *
              </label>
              <input
                className={`${inputBase} min-h-[44px]`}
                placeholder="Designer's full name"
                value={editing.designed_by}
                onChange={(e) => setEditing((prev) => ({ ...prev, designed_by: e.target.value }))}
                disabled={!canManage}
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                Archive location *
              </label>
              {/^https?:\/\//i.test((editing.archive_location || '').trim()) && (
                <a
                  href={editing.archive_location.trim()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[12px] text-sky-400 hover:text-sky-300 font-medium"
                >
                  Open ↗
                </a>
              )}
            </div>
            <input
              className={`${inputBase} min-h-[44px]`}
              placeholder="Folder path or storage link"
              value={editing.archive_location}
              onChange={(e) => setEditing((prev) => ({ ...prev, archive_location: e.target.value }))}
              disabled={!canManage}
            />
          </div>

          {(editing.isNew || (
            (editing.source_package || '').trim() !== ((editing.originalInfo || {}).source_package || '') ||
            (editing.source_file_name || '').trim() !== ((editing.originalInfo || {}).source_file_name || '') ||
            (editing.current_file_name || '').trim() !== ((editing.originalInfo || {}).current_file_name || '') ||
            (editing.designed_by || '').trim() !== ((editing.originalInfo || {}).designed_by || '')
          )) && (
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-400 mb-1">
                {editing.isNew ? 'Note (optional)' : 'What changed? *'}
              </label>
              <textarea
                className={`${inputBase} min-h-[72px] text-[13px] py-2`}
                placeholder={editing.isNew ? 'Optional note about this template…' : 'Explain what changed in the template file information…'}
                value={editing.last_change_note}
                onChange={(e) => setEditing((prev) => ({ ...prev, last_change_note: e.target.value }))}
                disabled={!canManage}
              />
              <p className="mt-1 text-[11px] text-zinc-500">Saved in the template history.</p>
            </div>
          )}

          <p className="text-[12px] text-zinc-500">
            Writers will fill these fields when they request a Photo Card. Image fields take a link, not a file.
          </p>

          <div className="pt-2">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-[12px] font-semibold uppercase tracking-wider text-zinc-400">
                Fields ({editing.fields.length})
              </span>
              {canManage && (
                <button
                  type="button"
                  onClick={addField}
                  className={`${btnGhost} min-h-[44px] px-3 text-[12px] text-sky-400 hover:text-sky-300 font-medium`}
                >
                  + Add field
                </button>
              )}
            </div>

            <div className="space-y-3">
              {editing.fields.map((f, idx) => (
                <div
                  key={f.key}
                  className="rounded-xl border border-white/[0.08] bg-white/[0.02] p-3 space-y-3"
                >
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-12 sm:items-center">
                    <div className="sm:col-span-5">
                      <input
                        className={`${inputBase} min-h-[44px]`}
                        placeholder="Field label *"
                        value={f.label}
                        onChange={(e) => updateField(idx, { label: e.target.value })}
                        disabled={!canManage}
                      />
                    </div>
                    <div className="sm:col-span-4">
                      <select
                        className={`${inputBase} min-h-[44px]`}
                        value={f.type}
                        onChange={(e) => updateField(idx, { type: e.target.value })}
                        disabled={!canManage}
                      >
                        {PHOTO_FIELD_TYPES.map((pt) => (
                          <option key={pt.id} value={pt.id} className="bg-zinc-900 text-white">
                            {pt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="sm:col-span-3 flex items-center gap-1 justify-end">
                      <button
                        type="button"
                        title="Move up"
                        disabled={idx === 0 || !canManage}
                        onClick={() => moveFieldUp(idx)}
                        className={`${btnGhost} min-h-[44px] min-w-[38px] px-2 text-[13px] disabled:opacity-30`}
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        title="Move down"
                        disabled={idx === editing.fields.length - 1 || !canManage}
                        onClick={() => moveFieldDown(idx)}
                        className={`${btnGhost} min-h-[44px] min-w-[38px] px-2 text-[13px] disabled:opacity-30`}
                      >
                        ↓
                      </button>
                      <button
                        type="button"
                        title="Remove field"
                        disabled={editing.fields.length <= 1 || !canManage}
                        onClick={() => removeField(idx)}
                        className={`${btnDanger} min-h-[44px] min-w-[38px] px-2 text-[13px] disabled:opacity-30`}
                      >
                        ×
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-4 pt-1 border-t border-white/[0.04]">
                    <label className="flex items-center gap-2 cursor-pointer select-none text-[12px] text-zinc-300 min-h-[44px]">
                      <input
                        type="checkbox"
                        className="h-4 w-4 rounded border-zinc-700 bg-zinc-900 text-sky-500 focus:ring-0"
                        checked={f.required}
                        onChange={(e) => updateField(idx, { required: e.target.checked })}
                        disabled={!canManage}
                      />
                      Required
                    </label>

                    {(f.type === 'short' || f.type === 'long') && (
                      <div className="flex items-center gap-2 text-[12px] text-zinc-400">
                        <span>Max length:</span>
                        <input
                          type="number"
                          min="1"
                          max="2000"
                          placeholder="e.g. 100"
                          className={`${inputBase} w-28 min-h-[38px] text-[12px]`}
                          value={f.max_length}
                          onChange={(e) => updateField(idx, { max_length: e.target.value.replace(/[^0-9]/g, '') })}
                          disabled={!canManage}
                        />
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {editorError && (
            <div className="rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-[13px] text-red-300">
              {editorError}
            </div>
          )}

          {canManage && (
            <div className="flex items-center justify-end gap-3 pt-3 border-t border-white/[0.08]">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className={`${btnGhost} min-h-[44px] px-4 text-[13px]`}
                disabled={editorBusy}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveEditor}
                className={`${btnPrimary} min-h-[44px] px-5 text-[13px]`}
                disabled={editorBusy}
              >
                {editorBusy ? 'Saving…' : editing.isNew ? 'Create template' : 'Save changes'}
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedChannel('all')}
                className={`rounded-lg px-3 py-1.5 text-[12px] font-medium transition min-h-[44px] sm:min-h-[36px] ${
                  selectedChannel === 'all'
                    ? 'bg-white text-black font-semibold'
                    : 'bg-white/[0.04] text-zinc-400 hover:bg-white/[0.08] hover:text-white'
                }`}
              >
                All channels
              </button>
              {channels.map((ch) => (
                <button
                  key={ch}
                  type="button"
                  onClick={() => setSelectedChannel(ch)}
                  className={`rounded-lg px-3 py-1.5 text-[12px] font-medium transition min-h-[44px] sm:min-h-[36px] ${
                    selectedChannel === ch
                      ? 'bg-white text-black font-semibold'
                      : 'bg-white/[0.04] text-zinc-400 hover:bg-white/[0.08] hover:text-white'
                  }`}
                >
                  {ch}
                </button>
              ))}
            </div>

            {canManage && (
              <button
                type="button"
                onClick={startNewTemplate}
                className={`${btnPrimary} min-h-[44px] px-4 text-[13px] shrink-0`}
              >
                + New template
              </button>
            )}
          </div>

          <div className="space-y-6 pt-2">
            {channelGroups.length === 0 || channelGroups.every((g) => g.templates.length === 0) ? (
              <div className="rounded-2xl border border-dashed border-white/[0.1] p-8 text-center text-zinc-500 text-[13px]">
                No templates found.
              </div>
            ) : (
              channelGroups.map((g) => {
                if (g.templates.length === 0) return null;
                return (
                  <div key={g.channel} className="space-y-2">
                    <div className="flex items-center justify-between px-1">
                      <span className="text-[12px] font-semibold uppercase tracking-wider text-zinc-400">
                        {g.channel}
                      </span>
                      <span className="text-[11px] text-zinc-500">
                        {g.templates.length} {g.templates.length === 1 ? 'template' : 'templates'}
                      </span>
                    </div>

                    <div className="space-y-2">
                      {g.templates.map((t) => (
                        <div
                          key={t.id}
                          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-white/[0.06] bg-white/[0.02] p-3 hover:border-white/[0.12] transition"
                        >
                          <div className="flex items-start gap-3 min-w-0">
                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/[0.06] text-[12px] font-bold text-zinc-300">
                              #{t.number}
                            </span>
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="truncate text-[14px] font-semibold text-white">
                                  {t.name}
                                </span>
                                <span className="rounded px-1.5 py-0.5 text-[10px] font-medium bg-white/[0.06] text-zinc-300">
                                  v{t.version_no || 1}
                                </span>
                                {!(t.source_package && t.source_file_name && t.current_file_name && t.designed_by && t.archive_location) && (
                                  <span className="rounded px-1.5 py-0.5 text-[10px] font-medium bg-amber-500/15 text-amber-300 border border-amber-500/20">
                                    Details missing
                                  </span>
                                )}
                                {t.active === false && (
                                  <span className="rounded px-1.5 py-0.5 text-[10px] font-medium bg-zinc-800 text-zinc-400">
                                    Inactive
                                  </span>
                                )}
                              </div>
                              <div className="text-[12px] text-zinc-500">
                                {(t.fields || []).length} {(t.fields || []).length === 1 ? 'field' : 'fields'}
                                {t.sample_url && (
                                  <>
                                    {' · '}
                                    <a
                                      href={t.sample_url}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="text-sky-400 hover:text-sky-300 inline-flex items-center gap-0.5"
                                      onClick={(e) => e.stopPropagation()}
                                    >
                                      Sample ↗
                                    </a>
                                  </>
                                )}
                              </div>
                              {(t.source_package || t.source_file_name || t.current_file_name || t.designed_by || t.archive_location) ? (
                                <div className="mt-1 space-y-0.5 text-[11px] text-zinc-400">
                                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                                    {t.current_file_name && (
                                      <span className="font-mono text-zinc-300 break-all">{t.current_file_name}</span>
                                    )}
                                    {t.source_package && (
                                      <span>Package: <span className="text-zinc-300">{t.source_package}</span></span>
                                    )}
                                    {t.designed_by && (
                                      <span>Designed by <span className="text-zinc-300">{t.designed_by}</span></span>
                                    )}
                                    {t.archive_location && (
                                      <span>
                                        Archive:{' '}
                                        {/^https?:\/\//i.test(t.archive_location.trim()) ? (
                                          <a
                                            href={t.archive_location.trim()}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="text-sky-400 hover:text-sky-300 underline"
                                            onClick={(e) => e.stopPropagation()}
                                          >
                                            Link ↗
                                          </a>
                                        ) : (
                                          <span className="text-zinc-300">{t.archive_location}</span>
                                        )}
                                      </span>
                                    )}
                                  </div>
                                  {t.updated_at && (
                                    <div className="text-[10px] text-zinc-500">
                                      Updated by {t.updated_by || 'Unknown'} · {formatStamp(t.updated_at)}
                                    </div>
                                  )}
                                </div>
                              ) : null}
                            </div>
                          </div>

                          {canManage && (
                            <div className="flex items-center gap-1.5 self-end sm:self-auto shrink-0">
                              <button
                                type="button"
                                onClick={() => openHistory(t)}
                                className={`${btnGhost} min-h-[44px] px-3 text-[12px]`}
                              >
                                History
                              </button>
                              <button
                                type="button"
                                onClick={() => startEditTemplate(t)}
                                className={`${btnGhost} min-h-[44px] px-3 text-[12px]`}
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => onUpdate(t.id, { active: t.active === false })}
                                className={`${btnGhost} min-h-[44px] px-3 text-[12px] ${t.active === false ? 'text-emerald-400' : 'text-zinc-400'}`}
                              >
                                {t.active === false ? 'Activate' : 'Deactivate'}
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(t.id)}
                                className={`${btnDanger} min-h-[44px] px-3 text-[12px]`}
                              >
                                Delete
                              </button>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {confirmDeleteId && (
        <ConfirmDialog
          title="Delete template?"
          message="Delete this template? This cannot be undone."
          confirmLabel="Delete"
          danger={true}
          onCancel={() => setConfirmDeleteId(null)}
          onConfirm={async () => {
            const id = confirmDeleteId;
            setConfirmDeleteId(null);
            await onDelete(id);
          }}
        />
      )}
    </ModalShell>
  );
}

export function BackupModal({ onClose }) {
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState('');
  const [error, setError] = useState('');

  const performBackup = async (format) => {
    setLoading(true);
    setError('');
    setProgress('Starting backup...');
    try {
      const tables = ['contents', 'team_members', 'channels', 'notifications', 'organizations'];
      const dbData = {};
      const readmeNotes = [];

      for (const table of tables) {
        setProgress(`Fetching ${table}...`);
        let allRows = [];
        let page = 0;
        const pageSize = 1000;
        while (true) {
          const { data, error: err } = await supabase
            .from(table)
            .select('*')
            .order('id', { ascending: true })
            .range(page * pageSize, (page + 1) * pageSize - 1);
          if (err) throw new Error(`Table ${table} failed: ${err.message}`);
          if (!data || data.length === 0) break;
          allRows = allRows.concat(data);
          setProgress(`Fetching ${table}... ${allRows.length} rows`);
          if (data.length < pageSize) break;
          page++;
        }
        dbData[table] = allRows;
      }

      const d = new Date();
      const stamp = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}-${String(d.getHours()).padStart(2, '0')}${String(d.getMinutes()).padStart(2, '0')}`;

      if (format === 'json') {
        setProgress('Generating JSON file...');
        const blob = new Blob([JSON.stringify(dbData, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `wavedesk-backup-${stamp}.json`;
        a.click();
        URL.revokeObjectURL(url);
      } else if (format === 'excel') {
        setProgress('Generating Excel file...');
        const XLSX = await import('xlsx-js-style');
        const wb = XLSX.utils.book_new();

        for (const table of tables) {
          const rows = dbData[table];
          const sheetData = rows.map((row, rowIndex) => {
            const outRow = {};
            for (const [key, val] of Object.entries(row)) {
              if (val === null || val === undefined) {
                outRow[key] = '';
              } else if (typeof val === 'object') {
                const str = JSON.stringify(val);
                if (str.length > 32767) {
                  outRow[key] = str.substring(0, 32764) + '...';
                  readmeNotes.push(`Table: ${table}, Row: ${row.id || rowIndex}, Field: ${key} was truncated (>32767 chars).`);
                } else {
                  outRow[key] = str;
                }
              } else {
                const str = String(val);
                if (str.length > 32767) {
                  outRow[key] = str.substring(0, 32764) + '...';
                  readmeNotes.push(`Table: ${table}, Row: ${row.id || rowIndex}, Field: ${key} was truncated (>32767 chars).`);
                } else {
                   outRow[key] = val;
                }
              }
            }
            return outRow;
          });
          if (sheetData.length === 0) {
             XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet([{ _empty: true }]), table.substring(0, 31));
          } else {
             XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(sheetData), table.substring(0, 31));
          }
        }

        if (readmeNotes.length > 0) {
          const readmeData = readmeNotes.map(note => ({ Note: note }));
          XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(readmeData), 'README');
        } else {
          XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet([{ Note: 'No data was truncated.' }]), 'README');
        }

        XLSX.writeFile(wb, `wavedesk-backup-${stamp}.xlsx`);
      }
      
      setProgress('Backup complete!');
      setTimeout(() => setProgress(''), 3000);
    } catch (e) {
      console.error(e);
      setError(e.message || 'Backup failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ModalShell title="Database Backup" subtitle="Export your workspace data" onClose={onClose}>
      <div className="flex flex-col gap-4">
        <div className="text-zinc-400 text-sm">
          <Icon name="info" className="inline-block mr-1.5 h-4 w-4 text-sky-400" />
          This is a data export, not a full database backup.
        </div>
        {error && (
          <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
            {error}
          </div>
        )}
        {progress && (
          <div className="p-3 rounded-lg bg-sky-500/10 border border-sky-500/20 text-sky-400 text-sm animate-pulse">
            {progress}
          </div>
        )}
        <div className="flex flex-col sm:flex-row gap-3 mt-2">
          <button className={btnPrimary + " flex-1"} onClick={() => performBackup('json')} disabled={loading}>
            <Icon name="download" /> Download Backup (JSON)
          </button>
          <button className={btnPrimary + " flex-1"} onClick={() => performBackup('excel')} disabled={loading}>
            <Icon name="download" /> Download Backup (Excel)
          </button>
        </div>
      </div>
    </ModalShell>
  );
}
