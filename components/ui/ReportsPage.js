'use client';

import React from 'react';
import { REPORTS_LABELS as L } from '../../utils/constants';
import { FilterChip, PageHeader } from './ProductionPage';
import { ProductionReportPage } from './ProductionReportPage';
import { WorkReportPage } from './WorkReportPage';
import { KpiModal, EmployeeReportModal } from './Modals';

/* One Reports page with tabs: Production Report, KPI, Employee Report, Work Report. Replaces the pop-ups.
   tabs = the tab keys this person may open (Managers: all four; others: Employee Report only). */
export function ReportsPage({ tab, tabs, onTab, onBack, kpiRows, rangeLabel, empProps, workEnabled }) {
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
      {current === 'kpi' ? (
        <div className="space-y-3">
          <p className="text-[12px] text-zinc-500">{L.kpiNote} {rangeLabel}</p>
          <KpiModal rows={kpiRows} rangeLabel={rangeLabel} onClose={onBack} asPage />
        </div>
      ) : null}
      {current === 'employee' ? <EmployeeReportModal {...empProps} onClose={onBack} asPage /> : null}
      {current === 'work' ? <WorkReportPage embedded onBack={onBack} /> : null}
    </div>
  );
}
