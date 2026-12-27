'use client';

import { ScreenNameFields } from './PresenterChips';
import { cleanScreenNames } from '../../lib/screenName';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Avatar, btnPrimary, btnGhost, ModalShell, Field, inputBase } from './Shared';
import { ScriptPrintDocument, waitForPrintImages } from './ScriptPrint';
import { pickPrintLineHeight } from '../../utils/printFit';
import { resizeToJpeg } from '../../utils/helpers';
import { StatusBadge } from './Badges';
import { scriptToHtml, sanitizeScriptHtml } from '../../utils/scriptRich';
import { fetchExternalHome, fetchExternalScript, answerMyBooking, updateMyExternalProfile, uploadMyExternalAvatar, markExternalUpdatesRead } from '../../services/externalService';
import { roleLabel, splitExternalItems, bookingState, needsAnswer, dhakaWhen, dhakaRange, validateExternalProfile, unreadCount } from '../../lib/externalHome';
import { APP_NAME, EXTERNAL_HOME_LABELS as L } from '../../utils/constants';

/* Home page of a signed-in EXTERNAL person (N202). Read-only: his own credited contents + answer "can come / cannot come".
   The database decides what he may see; nothing here is trusted for security. */

function ScriptModal({ item, onClose }) {
  const [state, setState] = useState({ loading: true, script: '', error: '' });
  const [printing, setPrinting] = useState(false);
  const [lineHeight, setLineHeight] = useState(null);
  useEffect(() => {
    let alive = true;
    (async () => {
      const { data, error } = await fetchExternalScript(item.id);
      if (!alive) return;
      if (error) setState({ loading: false, script: '', error: error.message || L.loadError });
      else setState({ loading: false, script: (data && data.script) || '', error: '' });
    })();
    return () => {
      alive = false;
    };
  }, [item.id]);
  const html = useMemo(() => (state.script.trim() ? sanitizeScriptHtml(scriptToHtml(state.script)) : ''), [state.script]);

  /* Print (N204): the same paper layout as the public booking page. 1) measure the line height that fits, 2) print, 3) clean up. */
  const printedRef = useRef(false);
  useEffect(() => {
    if (!printing) {
      printedRef.current = false;
      setLineHeight(null);
      return undefined;
    }
    if (printedRef.current) return undefined;
    let cancelled = false;
    if (lineHeight === null) {
      (async () => {
        let lh = 2;
        try {
          const res = await pickPrintLineHeight({ mode: 'public', row: { content_uid: item.content_uid }, script: state.script });
          if (res && res.lineHeight) lh = res.lineHeight;
        } catch (e) {
          lh = 2;
        }
        if (!cancelled) setLineHeight(lh);
      })();
      return () => {
        cancelled = true;
      };
    }
    printedRef.current = true;
    const after = () => {
      setPrinting(false);
      setLineHeight(null);
    };
    window.addEventListener('afterprint', after);
    let ran = false;
    let raf2 = null;
    const raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(async () => {
        if (cancelled) return;
        await waitForPrintImages(document.getElementById('script-print-root'), 2000);
        if (cancelled) return;
        ran = true;
        window.print();
      });
    });
    return () => {
      cancelled = true;
      if (!ran) printedRef.current = false;
      cancelAnimationFrame(raf1);
      if (raf2) cancelAnimationFrame(raf2);
      window.removeEventListener('afterprint', after);
    };
  }, [printing, lineHeight, item.content_uid, state.script]);

  return (
    <ModalShell title={`${L.scriptTitle}: ${item.slug_name || item.title || ''}`} onClose={onClose} wide>
      {state.loading ? <p className="text-[13px] text-zinc-500">Loading…</p> : null}
      {state.error ? <p className="text-[13px] text-red-300">{state.error}</p> : null}
      {!state.loading && !state.error && !html ? <p className="text-[13px] text-zinc-500">{L.noScript}</p> : null}
      {html ? <div className="script-view text-[15px] leading-relaxed text-zinc-200" dangerouslySetInnerHTML={{ __html: html }} /> : null}
      <div className="mt-5 flex justify-end gap-2">
        {html ? <button type="button" className={btnPrimary} disabled={printing} onClick={() => setPrinting(true)}>{L.printScript}</button> : null}
        <button type="button" className={btnGhost} onClick={onClose}>{L.close}</button>
      </div>
      {printing && typeof document !== 'undefined' && state.script
        ? createPortal(<ScriptPrintDocument mode="public" row={{ content_uid: item.content_uid }} script={state.script} lineHeight={lineHeight} />, document.body)
        : null}
    </ModalShell>
  );
}

/* His own details (N204). The full name is shown but cannot be changed (credits are saved under it). */
function ProfileModal({ person, orgId, onClose, onSaved }) {
  const P = L.profile;
  const [f, setF] = useState({ nickname: person.nickname || '', phone: person.phone || '', whatsapp: person.whatsapp || '' });
  const [avatar, setAvatar] = useState(person.avatar_url || '');
  const [screenBn, setScreenBn] = useState(person.screen_name_bn || '');
  const [screenEn, setScreenEn] = useState(person.screen_name_en || '');
  const [busy, setBusy] = useState(false);
  const [tried, setTried] = useState(false);
  const [error, setError] = useState('');
  const errors = validateExternalProfile(f);
  const set = (k) => (e) => setF((p) => ({ ...p, [k]: e.target.value }));

  const pickPhoto = async (e) => {
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!file) return;
    setError('');
    if (!file.type.startsWith('image/')) {
      setError(P.notImage);
      return;
    }
    setBusy(true);
    try {
      const blob = await resizeToJpeg(file);
      const { url, error: upErr } = await uploadMyExternalAvatar(orgId, person.id, blob);
      if (upErr) throw upErr;
      setAvatar(url);
    } catch (err) {
      setError(`${P.saveError}: ${err.message || 'photo'}`);
    }
    setBusy(false);
  };

  const save = async () => {
    setTried(true);
    if (Object.keys(errors).length || busy) return;
    const sn = person.role_presenter ? cleanScreenNames(screenBn, screenEn) : { bn: null, en: null, error: '' };
    if (sn.error) {
      setError(sn.error);
      return;
    }
    setBusy(true);
    const { error: err } = await updateMyExternalProfile({ nickname: f.nickname.trim(), phone: f.phone.trim(), whatsapp: f.whatsapp.trim(), avatarUrl: avatar, screenNameBn: sn.bn, screenNameEn: sn.en });
    setBusy(false);
    if (err) {
      setError(`${P.saveError}: ${err.message || ''}`);
      return;
    }
    await onSaved();
    onClose();
  };

  return (
    <ModalShell
      title={P.title}
      subtitle={P.subtitle}
      onClose={onClose}
      footer={
        <>
          <button type="button" className={btnGhost} onClick={onClose} disabled={busy}>{L.close}</button>
          <button type="button" className={btnPrimary} onClick={save} disabled={busy}>{busy ? '…' : 'Save'}</button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="flex items-center gap-3">
          <Avatar member={{ ...person, avatar_url: avatar }} name={person.full_name} size="h-16 w-16" text="text-[22px]" />
          <div className="flex flex-wrap gap-2">
            <label className={`${btnGhost} cursor-pointer`}>
              {P.choosePhoto}
              <input type="file" accept="image/*" className="hidden" onChange={pickPhoto} disabled={busy} />
            </label>
            {avatar ? <button type="button" className={btnGhost} onClick={() => setAvatar('')} disabled={busy}>{P.removePhoto}</button> : null}
          </div>
        </div>
        <Field label={P.fullName}>
          <input className={`${inputBase} opacity-70`} value={person.full_name || ''} readOnly />
        </Field>
        <Field label={P.nickname}>
          <input className={inputBase} maxLength={60} value={f.nickname} onChange={set('nickname')} />
          {tried && errors.nickname ? <p className="mt-1.5 text-[12px] text-red-400">{errors.nickname}</p> : null}
        </Field>
        {person.role_presenter ? <ScreenNameFields bn={screenBn} en={screenEn} onBn={setScreenBn} onEn={setScreenEn} Field={Field} inputClass={inputBase} /> : null}
        <Field label={P.phone}>
          <input className={inputBase} inputMode="tel" value={f.phone} onChange={set('phone')} placeholder="+8801712345678" />
          <p className="mt-1 text-[11.5px] text-zinc-500">{P.phoneHint}</p>
          {tried && errors.phone ? <p className="mt-1 text-[12px] text-red-400">{errors.phone}</p> : null}
        </Field>
        <Field label={P.whatsapp}>
          <input className={inputBase} inputMode="tel" value={f.whatsapp} onChange={set('whatsapp')} placeholder="+8801712345678" />
          {tried && errors.whatsapp ? <p className="mt-1.5 text-[12px] text-red-400">{errors.whatsapp}</p> : null}
        </Field>
        {error ? <p className="text-[12.5px] text-red-300">{error}</p> : null}
      </div>
    </ModalShell>
  );
}

function Line({ label, value }) {
  if (!value) return null;
  return (
    <div className="flex gap-2 text-[13px]">
      <span className="w-24 shrink-0 text-zinc-500">{label}</span>
      <span className="min-w-0 text-zinc-200">{value}</span>
    </div>
  );
}

function ItemCard({ item, busy, onAnswer, onScript }) {
  const b = item.booking;
  const bs = bookingState(item);
  const shoot = dhakaRange(item.shoot_planned_at, item.shoot_planned_end_at);
  return (
    <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="truncate text-[15px] font-semibold text-white">{item.slug_name || item.title}</div>
          {item.slug_name && item.title && item.title !== item.slug_name ? <div className="truncate text-[12.5px] text-zinc-500">{item.title}</div> : null}
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          {item.time_changed ? <span className="rounded-full bg-amber-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-amber-300">{L.timeChanged}</span> : null}
          <StatusBadge status={item.status} compact />
        </div>
      </div>
      <div className="mt-3 space-y-1.5">
        <Line label={L.yourRole} value={(item.my_roles || []).map(roleLabel).join(', ')} />
        <Line label={L.shoot} value={b ? dhakaWhen(b.starts_at) : shoot} />
        <Line label={L.place} value={(b && b.place) || item.shoot_location} />
        <Line label={L.publishAt} value={dhakaWhen(item.scheduled_publish_time)} />
        <Line label={L.invitedBy} value={b ? [b.invited_by_name, b.invited_by_phone].filter(Boolean).join(' · ') : ''} />
        <Line label={L.note} value={b && b.note} />
      </div>
      {item.channel ? <div className="mt-3 text-[11px] uppercase tracking-wider text-zinc-600">{item.channel}</div> : null}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {bs === 'answer' ? (
          <>
            <button type="button" className={btnPrimary} disabled={busy} onClick={() => onAnswer(b.id, 'confirmed')}>{L.canCome}</button>
            <button type="button" className={btnGhost} disabled={busy} onClick={() => onAnswer(b.id, 'declined')}>{L.cannotCome}</button>
          </>
        ) : null}
        {bs === 'confirmed' ? (
          <>
            <span className="rounded-full bg-emerald-500/15 px-3 py-1 text-[12px] text-emerald-300">{L.youCanCome}</span>
            <button type="button" className={btnGhost} disabled={busy} onClick={() => onAnswer(b.id, 'declined')}>{L.changeAnswer}</button>
          </>
        ) : null}
        {bs === 'declined' ? (
          <>
            <span className="rounded-full bg-red-500/15 px-3 py-1 text-[12px] text-red-300">{L.youCannotCome}</span>
            <button type="button" className={btnGhost} disabled={busy} onClick={() => onAnswer(b.id, 'confirmed')}>{L.changeAnswer}</button>
          </>
        ) : null}
        {bs === 'closed' ? <span className="text-[12px] text-zinc-500">{L.closed}</span> : null}
        {item.show_script ? <button type="button" className={btnGhost} onClick={() => onScript(item)}>{L.viewScript} / {L.printScript}</button> : null}
      </div>
    </div>
  );
}

function Section({ title, count, children }) {
  return (
    <section className="mt-6">
      <h2 className="mb-2 text-[12px] font-semibold uppercase tracking-wider text-zinc-500">{title} · {count}</h2>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">{children}</div>
    </section>
  );
}

export function ExternalHome({ initial, onSignOut }) {
  const [data, setData] = useState(initial);
  const [busyId, setBusyId] = useState('');
  const [loading, setLoading] = useState(false);
  const [scriptItem, setScriptItem] = useState(null);
  const [message, setMessage] = useState('');
  const [showProfile, setShowProfile] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    const { data: next, error } = await fetchExternalHome();
    setLoading(false);
    if (error) {
      setMessage(L.loadError);
      return;
    }
    setMessage('');
    if (next && next.state === 'ok') setData(next);
  }, []);

  /* Refresh when the person comes back to the tab. */
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === 'visible') refresh();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [refresh]);

  const answer = async (bookingId, ans) => {
    setBusyId(bookingId);
    const { data: res, error } = await answerMyBooking(bookingId, ans);
    setBusyId('');
    if (error || !res || res.state !== 'ok') {
      await refresh();
      setMessage(`${L.answerError}${error && error.message ? `: ${error.message}` : ''}`);
      return;
    }
    await refresh();
  };

  const person = data.person || {};
  const { current, past } = useMemo(() => splitExternalItems(data.items), [data.items]);
  const waiting = useMemo(() => needsAnswer(current), [current]);
  const rest = useMemo(() => current.filter((it) => !waiting.includes(it)), [current, waiting]);
  const updates = data.updates || [];
  const unread = unreadCount(updates);
  const entries = data.entries || [];
  const markRead = async () => {
    await markExternalUpdatesRead();
    await refresh();
  };

  return (
    <div className="min-h-screen bg-black px-4 py-6 text-zinc-200">
      <div className="mx-auto max-w-4xl">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Avatar member={person} name={person.full_name} size="h-11 w-11" text="text-[16px]" />
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-[0.2em] text-sky-400">{data.org_name || APP_NAME}</div>
              <div className="text-[18px] font-semibold text-white">{L.hello}, {person.nickname || person.full_name}</div>
            </div>
          </div>
          <div className="flex gap-2">
            <button type="button" className={btnGhost} onClick={() => setShowProfile(true)}>{L.myProfile}</button>
            <button type="button" className={btnGhost} onClick={refresh} disabled={loading}>{loading ? '…' : L.refresh}</button>
            <button type="button" className={btnGhost} onClick={onSignOut}>{L.signOut}</button>
          </div>
        </header>
        <p className="mt-3 text-[13px] text-zinc-500">{L.intro}</p>
        {message ? <p className="mt-3 rounded-xl border border-red-500/20 bg-red-500/10 px-3 py-2 text-[13px] text-red-300">{message}</p> : null}

        {updates.length ? (
          <section className="mt-5 rounded-2xl border border-white/[0.08] bg-white/[0.03] p-4">
            <div className="mb-2 flex items-center justify-between gap-2">
              <h2 className="text-[12px] font-semibold uppercase tracking-wider text-zinc-500">{L.updatesTitle}{unread ? ` · ${unread} new` : ''}</h2>
              {unread ? <button type="button" className={btnGhost} onClick={markRead}>{L.markRead}</button> : null}
            </div>
            <ul className="space-y-1.5">
              {updates.slice(0, 6).map((u) => (
                <li key={u.id} className={`flex items-start gap-2 text-[13px] ${u.read ? 'text-zinc-500' : 'text-zinc-100'}`}>
                  <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${u.read ? 'bg-zinc-700' : 'bg-amber-400'}`} />
                  <span className="min-w-0 flex-1">{u.message}</span>
                  <span className="shrink-0 text-[11px] text-zinc-600">{dhakaWhen(u.created_at)}</span>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {waiting.length ? (
          <Section title={L.needAnswer} count={waiting.length}>
            {waiting.map((it) => <ItemCard key={it.id} item={it} busy={busyId === (it.booking && it.booking.id)} onAnswer={answer} onScript={setScriptItem} />)}
          </Section>
        ) : null}

        <Section title={L.current} count={rest.length}>
          {rest.length ? rest.map((it) => <ItemCard key={it.id} item={it} busy={busyId === (it.booking && it.booking.id)} onAnswer={answer} onScript={setScriptItem} />) : <p className="text-[13px] text-zinc-600">{L.emptyCurrent}</p>}
        </Section>

        {entries.length ? (
          <Section title={L.otherShoots} count={entries.length}>
            {entries.map((e) => (
              <div key={e.id} className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-4">
                <div className="text-[15px] font-semibold text-white">{e.title}</div>
                <div className="mt-3 space-y-1.5">
                  <Line label={L.shoot} value={dhakaRange(e.planned_at, e.planned_end_at)} />
                  <Line label={L.place} value={e.location} />
                </div>
              </div>
            ))}
          </Section>
        ) : null}

        <Section title={L.past} count={past.length}>
          {past.length ? past.map((it) => <ItemCard key={it.id} item={it} busy={false} onAnswer={answer} onScript={setScriptItem} />) : <p className="text-[13px] text-zinc-600">{L.emptyPast}</p>}
        </Section>
      </div>
      {scriptItem ? <ScriptModal item={scriptItem} onClose={() => setScriptItem(null)} /> : null}
      {showProfile ? <ProfileModal person={person} orgId={person.organization_id} onClose={() => setShowProfile(false)} onSaved={refresh} /> : null}
    </div>
  );
}
