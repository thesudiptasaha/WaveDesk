'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Avatar, btnPrimary, btnGhost, ModalShell } from './Shared';
import { StatusBadge } from './Badges';
import { scriptToHtml, sanitizeScriptHtml } from '../../utils/scriptRich';
import { fetchExternalHome, fetchExternalScript, answerMyBooking } from '../../services/externalService';
import { roleLabel, splitExternalItems, bookingState, needsAnswer, dhakaWhen } from '../../lib/externalHome';
import { APP_NAME, EXTERNAL_HOME_LABELS as L } from '../../utils/constants';

/* Home page of a signed-in EXTERNAL person (N202). Read-only: his own credited contents + answer "can come / cannot come".
   The database decides what he may see; nothing here is trusted for security. */

function ScriptModal({ item, onClose }) {
  const [state, setState] = useState({ loading: true, script: '', error: '' });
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
  return (
    <ModalShell title={`${L.scriptTitle}: ${item.slug_name || item.title || ''}`} onClose={onClose} wide>
      {state.loading ? <p className="text-[13px] text-zinc-500">Loading…</p> : null}
      {state.error ? <p className="text-[13px] text-red-300">{state.error}</p> : null}
      {!state.loading && !state.error && !html ? <p className="text-[13px] text-zinc-500">{L.noScript}</p> : null}
      {html ? <div className="script-view text-[15px] leading-relaxed text-zinc-200" dangerouslySetInnerHTML={{ __html: html }} /> : null}
      <div className="mt-5 flex justify-end">
        <button type="button" className={btnGhost} onClick={onClose}>{L.close}</button>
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
  const shoot = dhakaWhen(item.shoot_planned_at);
  return (
    <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="truncate text-[15px] font-semibold text-white">{item.slug_name || item.title}</div>
          {item.slug_name && item.title && item.title !== item.slug_name ? <div className="truncate text-[12.5px] text-zinc-500">{item.title}</div> : null}
        </div>
        <StatusBadge status={item.status} compact />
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
        {item.show_script ? <button type="button" className={btnGhost} onClick={() => onScript(item)}>{L.viewScript}</button> : null}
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
            <button type="button" className={btnGhost} onClick={refresh} disabled={loading}>{loading ? '…' : L.refresh}</button>
            <button type="button" className={btnGhost} onClick={onSignOut}>{L.signOut}</button>
          </div>
        </header>
        <p className="mt-3 text-[13px] text-zinc-500">{L.intro}</p>
        {message ? <p className="mt-3 rounded-xl border border-red-500/20 bg-red-500/10 px-3 py-2 text-[13px] text-red-300">{message}</p> : null}

        {waiting.length ? (
          <Section title={L.needAnswer} count={waiting.length}>
            {waiting.map((it) => <ItemCard key={it.id} item={it} busy={busyId === (it.booking && it.booking.id)} onAnswer={answer} onScript={setScriptItem} />)}
          </Section>
        ) : null}

        <Section title={L.current} count={rest.length}>
          {rest.length ? rest.map((it) => <ItemCard key={it.id} item={it} busy={busyId === (it.booking && it.booking.id)} onAnswer={answer} onScript={setScriptItem} />) : <p className="text-[13px] text-zinc-600">{L.emptyCurrent}</p>}
        </Section>

        <Section title={L.past} count={past.length}>
          {past.length ? past.map((it) => <ItemCard key={it.id} item={it} busy={false} onAnswer={answer} onScript={setScriptItem} />) : <p className="text-[13px] text-zinc-600">{L.emptyPast}</p>}
        </Section>
      </div>
      {scriptItem ? <ScriptModal item={scriptItem} onClose={() => setScriptItem(null)} /> : null}
    </div>
  );
}
