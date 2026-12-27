'use client';

import React, { useState } from 'react';
import { SCREEN_NAME_LABELS as L } from '../../utils/constants';
import { presenterNamesOf, findPresenter, screenNameLines } from '../../lib/screenName';
import { copyText } from '../../utils/helpers';
import { ModalShell, Avatar, btnGhost } from './Shared';

/* One line of the popup: label, value (or "not given"), Copy button. */
function NameLine({ label, value, missingText }) {
  const [done, setDone] = useState(false);
  const copy = async () => {
    if (!value) return;
    const ok = await copyText(value);
    if (ok) {
      setDone(true);
      setTimeout(() => setDone(false), 1500);
    }
  };
  return (
    <div className="flex items-center gap-3 rounded-xl border border-white/[0.08] bg-white/[0.03] px-3.5 py-2.5">
      <div className="min-w-0 flex-1">
        <div className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">{label}</div>
        {value ? <div className="break-words text-[15px] font-semibold text-white">{value}</div> : <div className="text-[13px] italic text-zinc-500">{missingText}</div>}
      </div>
      <button type="button" className={`${btnGhost} !px-3 !py-1.5 !text-[12px]`} onClick={copy} disabled={!value}>{done ? L.copied : L.copy}</button>
    </div>
  );
}

/* Presenter chips of a content (N207). Click a chip -> popup with the Bangla and English screen name, the full name and the nickname, each with a Copy button.
   Used in the Post-Production tab so a video editor can copy the names into the graphics. */
export function PresenterChips({ row, team }) {
  const [openName, setOpenName] = useState(null);
  const names = presenterNamesOf(row);
  if (names.length === 0) return <p className="text-[12.5px] text-zinc-500">{L.noPresenter}</p>;
  const member = openName ? findPresenter(team, openName) : null;
  const lines = openName ? screenNameLines(member, openName) : [];
  return (
    <>
      <div className="flex flex-wrap gap-2">
        {names.map((name) => {
          const m = findPresenter(team, name);
          return (
            <button
              key={name}
              type="button"
              onClick={() => setOpenName(name)}
              className="inline-flex items-center gap-2 rounded-full border border-white/[0.1] bg-white/[0.04] py-1 pl-1 pr-3.5 text-[13px] font-medium text-zinc-100 transition hover:bg-white/[0.09]"
            >
              <Avatar member={m} name={name} />
              {(m && m.nickname) || name}
            </button>
          );
        })}
      </div>
      {openName ? (
        <ModalShell title={L.popupTitle} subtitle={`${L.popupSub} (${openName})`} onClose={() => setOpenName(null)} footer={<button type="button" className={btnGhost} onClick={() => setOpenName(null)}>Close</button>}>
          <div className="space-y-2.5">
            {!member ? <p className="text-[12.5px] text-amber-300">{L.notInTeam}</p> : null}
            {lines.map((ln) => (
              <NameLine key={ln.key} label={L[ln.key]} value={ln.value} missingText={ln.key === 'bn' || ln.key === 'en' ? L.notGiven : '—'} />
            ))}
          </div>
        </ModalShell>
      ) : null}
    </>
  );
}

/* The two inputs for a presenter's screen names (Team screen, My profile, external profile). */
export function ScreenNameFields({ bn, en, onBn, onEn, Field, inputClass }) {
  return (
    <>
      <Field label={L.bn} hint={L.hint}>
        <input className={inputClass} maxLength={80} value={bn} onChange={(e) => onBn(e.target.value)} placeholder={L.placeholderBn} />
      </Field>
      <Field label={L.en}>
        <input className={inputClass} maxLength={80} value={en} onChange={(e) => onEn(e.target.value)} placeholder={L.placeholderEn} />
      </Field>
    </>
  );
}
