'use client';

import React, { useState } from 'react';
import { PAGE_REPORT_LABELS as L } from '../../utils/constants';
import { canAssignPublisher } from '../../lib/core';
import { isFeatureEnabled } from '../../utils/features';
import { WorkReportPage } from './WorkReportPage';
import { btnGhost } from './Shared';

/* The same work report as in Reports, only one kind, at the bottom of a page (N205).
   kind = 'production' | 'writers' | 'editors' | 'publishing'. Only the Owner, Managers, Producers and Production Managers see it
   (the database checks too). */
export function PageReportBox({ kind, actor }) {
  const [open, setOpen] = useState(false);
  if (!actor || !canAssignPublisher(actor) || !isFeatureEnabled('work_report')) return null;
  return (
    <section className="rounded-2xl border border-white/[0.08] bg-panel/60 p-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-[14px] font-bold uppercase tracking-wider text-white">{L.titles[kind]}</h2>
        <button type="button" className={`${btnGhost} !px-3 !py-1.5 !text-[12px]`} aria-expanded={open} onClick={() => setOpen((v) => !v)}>
          {open ? L.close : L.open}
        </button>
      </div>
      {open ? <div className="mt-4"><WorkReportPage embedded kinds={[kind]} /></div> : null}
    </section>
  );
}
