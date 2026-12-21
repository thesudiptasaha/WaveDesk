'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { todayDhaka, addDaysYmd } from '../../lib/core';
import { reportRangeBounds, presetRange } from '../../lib/workReport';
import { buildProductionReport, formatDayShort } from '../../lib/productionReport';
import { fetchProductionReport } from '../../services/reportService';
import { REPORTS_LABELS, WORK_REPORT_LABELS } from '../../utils/constants';
import { FilterChip } from './ProductionPage';

const L = REPORTS_LABELS.production;
const KINDS = [
  { key: 'shot', label: L.shot, tone: 'text-sky-300' },
  { key: 'audio', label: L.audio, tone: 'text-violet-300' },
  { key: 'script', label: L.script, tone: 'text-emerald-300' },
];

function BigNumber({ label, value, tone }) {
  return (
    <div className="rounded-2xl border border-white/[0.08] bg-panel/80 p-4">
      <div className={`text-[32px] font-bold leading-none ${tone}`}>{value}</div>
      <div className="mt-2 text-[12px] font-semibold uppercase tracking-wider text-zinc-500">{label}</div>
    </div>
  );
}

function Table({ title, firstCol, rows, labelOf }) {
  return (
    <section className="rounded-2xl border border-white/[0.08] bg-panel/80 p-4">
      <h3 className="mb-3 text-[13px] font-bold text-zinc-200">{title}</h3>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-[13px]">
          <thead>
            <tr className="text-[11px] uppercase tracking-wider text-zinc-500">
              <th className="py-1.5 pr-3 font-semibold">{firstCol}</th>
              {KINDS.map((k) => (
                <th key={k.key} className="px-2 py-1.5 text-right font-semibold">{k.label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.key || r.name || r.day} className="border-t border-white/[0.06]">
                <td className="py-1.5 pr-3 text-zinc-200">{labelOf(r)}</td>
                {KINDS.map((k) => (
                  <td key={k.key} className={`px-2 py-1.5 text-right tabular-nums ${r[k.key] ? 'font-semibold text-zinc-100' : 'text-zinc-600'}`}>{r[k.key]}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

/* Reports page > Production Report: how much was shot, how many audio recordings, how many scripts were submitted. */
export function ProductionReportPage() {
  const today = todayDhaka();
  const [preset, setPreset] = useState('last7');
  const [custom, setCustom] = useState({ start: today, end: today });
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const range = useMemo(() => (preset === 'custom' ? custom : presetRange(preset, today, addDaysYmd)), [preset, custom, today]);
  const rangeOk = range.start && range.end && range.start <= range.end;

  useEffect(() => {
    if (!rangeOk) return undefined;
    let cancelled = false;
    setLoading(true);
    setError('');
    const b = reportRangeBounds(range.start, range.end, addDaysYmd);
    fetchProductionReport(b.from, b.to).then(({ data, error: err }) => {
      if (cancelled) return;
      if (err) {
        setError(err.message || 'Could not load the report');
        setRows([]);
      } else {
        setRows(data);
      }
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [range.start, range.end, rangeOk]);

  const report = useMemo(() => buildProductionReport(rows, range.start, range.end, addDaysYmd), [rows, range.start, range.end]);
  const days = useMemo(() => [...report.days].reverse(), [report.days]);
  const any = report.totals.shot + report.totals.audio + report.totals.script > 0;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        {WORK_REPORT_LABELS.presets.map((p) => (
          <FilterChip key={p.id} active={preset === p.id} label={p.label} onClick={() => setPreset(p.id)} />
        ))}
        {preset === 'custom' ? (
          <span className="flex items-center gap-2 text-[12px] text-zinc-400">
            <input type="date" value={custom.start} max={custom.end} onChange={(e) => e.target.value && setCustom((c) => ({ ...c, start: e.target.value }))} className="rounded-lg border border-white/[0.1] bg-panel2 px-2 py-1 text-[12px] text-white" />
            <span>to</span>
            <input type="date" value={custom.end} min={custom.start} onChange={(e) => e.target.value && setCustom((c) => ({ ...c, end: e.target.value }))} className="rounded-lg border border-white/[0.1] bg-panel2 px-2 py-1 text-[12px] text-white" />
          </span>
        ) : null}
        {loading ? <span className="text-[12px] text-zinc-500">{L.loading}</span> : null}
      </div>

      {error ? <p className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-[13px] text-red-300">{error}</p> : null}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {KINDS.map((k) => (
          <BigNumber key={k.key} label={k.label} value={report.totals[k.key]} tone={k.tone} />
        ))}
      </div>

      {any ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="lg:col-span-2">
            <Table title={L.byDay} firstCol={L.day} rows={days} labelOf={(r) => formatDayShort(r.day)} />
          </div>
          <Table title={L.byChannel} firstCol={L.channel} rows={report.channels} labelOf={(r) => r.name} />
          <Table title={L.byType} firstCol={L.type} rows={report.types} labelOf={(r) => r.name} />
        </div>
      ) : !loading && !error ? (
        <p className="py-8 text-center text-[13px] text-zinc-500">{L.empty}</p>
      ) : null}

      <p className="text-[12px] text-zinc-500">{L.note}</p>
    </div>
  );
}
