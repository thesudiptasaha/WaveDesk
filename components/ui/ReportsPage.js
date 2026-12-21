'use client';

import React from 'react';
import { REPORTS_LABELS as L } from '../../utils/constants';
import { FilterChip, PageHeader } from './ProductionPage';
import { ProductionReportPage } from './ProductionReportPage';
import { WorkReportPage } from './WorkReportPage';

/* One Reports page with tabs: Production Report and Work Report (Manager/Owner only). */
export function ReportsPage({ tab, tabs, onTab, onBack, workEnabled }) {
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
    </div>
  );
}
