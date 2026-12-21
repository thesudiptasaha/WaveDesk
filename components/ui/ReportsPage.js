'use client';

import React from 'react';
import { REPORTS_LABELS as L } from '../../utils/constants';
import { FilterChip, PageHeader } from './ProductionPage';
import { ProductionReportPage } from './ProductionReportPage';
import { WorkReportPage } from './WorkReportPage';
import { btnPrimary } from './Shared';

/* One Reports page with tabs: Production Report, Work Report and Export & Backup (Manager/Owner only). */
export function ReportsPage({ tab, tabs, onTab, onBack, workEnabled, onExport, onBackup }) {
  const shown = tabs.filter((t) => t !== 'work' || workEnabled);
  const current = shown.includes(tab) ? tab : shown[0];
  return (
    <div className="space-y-5">
      <PageHeader title={L.title} subtitle={L.subtitle} backLabel={L.backToRundown} onBack={onBack} />
      <div className="flex flex-wrap items-center gap-2">
        {shown.map((t) => (
          <FilterChip key={t} active={current === t} label={L.tabs[t]} onClick={() => onTab(t)} />
        ))}
      </div>
      {current === 'production' ? <ProductionReportPage /> : null}
      {current === 'work' ? <WorkReportPage embedded onBack={onBack} /> : null}
      {current === 'data' ? (
        <div className="grid gap-4 md:grid-cols-2">
          {[
            [L.data.exportTitle, L.data.exportText, L.data.exportBtn, onExport],
            [L.data.backupTitle, L.data.backupText, L.data.backupBtn, onBackup],
          ].map(([title, text, btn, run]) => (
            <div key={title} className="rounded-2xl border border-white/[0.08] bg-panel/80 p-5">
              <div className="text-[15px] font-bold text-white">{title}</div>
              <p className="mt-1 text-[12.5px] text-zinc-400">{text}</p>
              <button type="button" onClick={() => run && run()} className={`${btnPrimary} mt-4`}>{btn}</button>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
