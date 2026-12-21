'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { todayDhaka, addDaysYmd } from '../../lib/core';
import {
  toBnDigits,
  formatBnDay,
  formatBnTime,
  formatBnWhen,
  formatClock,
  reportRangeBounds,
  presetRange,
  reportPeople,
  buildWorkReport,
  dayKey,
} from '../../lib/workReport';
import { fetchWorkReport } from '../../services/reportService';
import { WORK_REPORT_LABELS as L } from '../../utils/constants';
import { channelLogoSrc } from '../../utils/channelLogo';
import { waitForPrintImages } from './ScriptPrint';
import { Icon } from './Icons';
import { btnPrimary } from './Shared';
import { PageHeader, FilterChip } from './ProductionPage';

const KIND_TITLE = { writers: 'রাইটার রিপোর্ট', editors: 'ভিডিও এডিটর রিপোর্ট' };
const TYPE_LABEL = { EXPLAINER: 'Explainer', PODCAST: 'Podcast', UNCUT: 'Uncut', 'RECORDED LIVE': 'Recorded Live', SOT: 'SOT', SHOW: 'Show', PACKAGE: 'Package', LIVE: 'Live' };

function rangeText(start, end) {
  return start === end ? formatBnDay(start) : `${formatBnDay(start)} – ${formatBnDay(end)}`;
}

function SlugCell({ item }) {
  return (
    <td>
      <b>{item.slug || '—'}</b>
      <span className="wr-small wr-block">{item.uid}</span>
    </td>
  );
}

/* The paper. Used for the on-screen preview and for printing (same markup, so they always match). */
export function WorkReportDocument({ kind, report, start, end, now }) {
  const logo = channelLogoSrc('The Wave');
  const isWriters = kind === 'writers';
  const cols = 6;
  const typeKeys = report.typeKeys || [];
  return (
    <div className="wr-doc">
      <div className="wr-top">
        <span className="wr-top-label">কাজের রিপোর্ট</span>
        {logo ? <img src={logo} alt="" className="wr-logo" loading="eager" decoding="sync" /> : null}
      </div>
      <h1 className="wr-title">{KIND_TITLE[kind]}</h1>
      <div className="wr-by">
        <span>
          সময়কাল <b>{rangeText(start, end)}</b>
        </span>
        <span>
          তৈরি <b>{formatBnDay(dayKey(now))}, {formatBnTime(now)}</b>
        </span>
      </div>

      <h2 className="wr-h2">সারাংশ</h2>
      <table className="wr-table">
        <thead>
          <tr>
            <th>{isWriters ? 'রাইটার' : 'এডিটর'}</th>
            <th className="wr-num">{isWriters ? 'মোট স্ক্রিপ্ট' : 'মোট কাজ'}</th>
            {typeKeys.map((k) => (
              <th key={k} className="wr-num">{TYPE_LABEL[k] || k}</th>
            ))}
            {isWriters ? null : <th className="wr-num">Reel</th>}
            <th className="wr-num">আনুমানিক সময়</th>
            {isWriters ? <th className="wr-num">কাজের দিন</th> : null}
          </tr>
        </thead>
        <tbody>
          {report.people.map((p) => (
            <tr key={p.name}>
              <td>{p.name}</td>
              <td className="wr-num">{toBnDigits(p.total)}</td>
              {typeKeys.map((k) => (
                <td key={k} className="wr-num">{p.types[k] ? toBnDigits(p.types[k]) : '—'}</td>
              ))}
              {isWriters ? null : <td className="wr-num">{toBnDigits(p.reels)}</td>}
              <td className="wr-num">{p.seconds > 0 ? toBnDigits(formatClock(p.seconds)) : '—'}</td>
              {isWriters ? <td className="wr-num">{toBnDigits(p.days.length)}</td> : null}
            </tr>
          ))}
          <tr className="wr-sum">
            <td>মোট</td>
            <td className="wr-num">{toBnDigits(report.totals.total)}</td>
            {typeKeys.map((k) => (
              <td key={k} className="wr-num">{toBnDigits(report.totals.types[k] || 0)}</td>
            ))}
            {isWriters ? null : <td className="wr-num">{toBnDigits(report.totals.reels)}</td>}
            <td className="wr-num">{report.totals.seconds > 0 ? toBnDigits(formatClock(report.totals.seconds)) : '—'}</td>
            {isWriters ? <td /> : null}
          </tr>
        </tbody>
      </table>
      <p className="wr-small">সময়কাল স্ক্রিপ্টের শব্দ সংখ্যা থেকে আনুমানিক হিসাব (প্রতি মিনিটে ১৩০ শব্দ); স্ক্রিপ্ট না থাকলে ফাঁকা।</p>

      {report.people.map((p) => (
        <section key={p.name} className="wr-person">
          <h2 className="wr-h2">
            {p.name} <span className="wr-small">· {toBnDigits(p.total)}টি{p.seconds > 0 ? ` · ${toBnDigits(formatClock(p.seconds))}` : ''}{!isWriters && p.reels > 0 ? ` · ${toBnDigits(p.reels)}টি রিল` : ''}</span>
          </h2>
          <table className="wr-table">
            <thead>
              <tr>
                <th style={{ width: '6%' }}>ক্রম</th>
                <th>স্লাগ ও আইডি</th>
                <th style={{ width: '13%' }}>ধরন</th>
                <th className="wr-num" style={{ width: '10%' }}>সময়কাল</th>
                {isWriters ? (
                  <>
                    <th style={{ width: '18%' }}>জমার সময়</th>
                    <th style={{ width: '24%' }}>অনুমোদনের সময়</th>
                  </>
                ) : (
                  <>
                    <th className="wr-num" style={{ width: '7%' }}>রিল</th>
                    <th style={{ width: '20%' }}>Video Review-এ পাঠানো</th>
                  </>
                )}
              </tr>
            </thead>
            <tbody>
              {p.days.map((d) => {
                let n = 0;
                return (
                  <React.Fragment key={d.day}>
                    <tr className="wr-day">
                      <td colSpan={cols}>
                        {formatBnDay(d.day)} · {toBnDigits(d.items.length)}টি{!isWriters && d.reels > 0 ? ` · ${toBnDigits(d.reels)}টি রিল` : ''}
                      </td>
                    </tr>
                    {d.items.map((it) => {
                      n += 1;
                      return (
                        <tr key={`${it.id}-${it.at}`}>
                          <td>{toBnDigits(n)}</td>
                          <SlugCell item={it} />
                          <td>{TYPE_LABEL[it.type] || it.type || '—'}</td>
                          <td className="wr-num">{it.durationLabel ? toBnDigits(it.durationLabel) : '—'}</td>
                          {isWriters ? (
                            <>
                              <td>{formatBnTime(it.at)}</td>
                              <td>
                                {it.approvedAt ? formatBnWhen(it.approvedAt, d.day) : <span className="wr-small">অপেক্ষায়</span>}
                                {it.approvedBy ? <span className="wr-small wr-block">{it.approvedBy}</span> : null}
                              </td>
                            </>
                          ) : (
                            <>
                              <td className="wr-num">{it.reels > 0 ? toBnDigits(it.reels) : '—'}</td>
                              <td>{formatBnTime(it.at)}</td>
                            </>
                          )}
                        </tr>
                      );
                    })}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </section>
      ))}
    </div>
  );
}

export function WorkReportPage({ onBack, embedded = false }) {
  const [kind, setKind] = useState('writers');
  const [preset, setPreset] = useState('today');
  const today = todayDhaka();
  const [custom, setCustom] = useState({ start: today, end: today });
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [picked, setPicked] = useState([]);
  const [printing, setPrinting] = useState(false);
  const [now, setNow] = useState(() => new Date().toISOString());

  const range = useMemo(() => (preset === 'custom' ? custom : presetRange(preset, today, addDaysYmd)), [preset, custom, today]);
  const rangeOk = range.start && range.end && range.start <= range.end;

  useEffect(() => {
    if (!rangeOk) return undefined;
    let cancelled = false;
    setLoading(true);
    setError('');
    const b = reportRangeBounds(range.start, range.end, addDaysYmd);
    fetchWorkReport(b.from, b.to).then(({ data, error: err }) => {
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

  useEffect(() => {
    setPicked([]);
  }, [kind, range.start, range.end]);

  const people = useMemo(() => reportPeople(rows, kind), [rows, kind]);
  const report = useMemo(() => buildWorkReport(rows, kind, picked), [rows, kind, picked]);

  const togglePerson = (name) => setPicked((p) => (p.includes(name) ? p.filter((n) => n !== name) : [...p, name]));

  const startPrint = () => {
    setNow(new Date().toISOString());
    setPrinting(true);
  };

  useEffect(() => {
    if (!printing) return undefined;
    let cancelled = false;
    const done = () => setPrinting(false);
    window.addEventListener('afterprint', done);
    const r1 = requestAnimationFrame(() => {
      requestAnimationFrame(async () => {
        if (cancelled) return;
        await waitForPrintImages(document.getElementById('script-print-root'), 2000);
        if (!cancelled) window.print();
      });
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(r1);
      window.removeEventListener('afterprint', done);
    };
  }, [printing]);

  const hasData = report.people.length > 0;

  return (
    <div className="space-y-5">
      {embedded ? (
        <div className="flex justify-end">
          <button type="button" className={btnPrimary} onClick={startPrint} disabled={!hasData || loading}>
            <Icon name="download" className="h-4 w-4" />
            <span>{L.print}</span>
          </button>
        </div>
      ) : (
      <PageHeader
        title={L.pageTitle}
        subtitle={L.pageSubtitle}
        backLabel={L.backToRundown}
        onBack={onBack}
        right={
          <button type="button" className={btnPrimary} onClick={startPrint} disabled={!hasData || loading}>
            <Icon name="download" className="h-4 w-4" />
            <span>{L.print}</span>
          </button>
        }
      />
      )}

      <div className="flex flex-wrap items-center gap-2">
        <FilterChip active={kind === 'writers'} label={L.writers} onClick={() => setKind('writers')} />
        <FilterChip active={kind === 'editors'} label={L.editors} onClick={() => setKind('editors')} />
        <span className="mx-1 h-5 w-px bg-white/10" />
        {L.presets.map((p) => (
          <FilterChip key={p.id} active={preset === p.id} label={p.label} onClick={() => setPreset(p.id)} />
        ))}
        {preset === 'custom' ? (
          <span className="flex items-center gap-2 text-[12px] text-zinc-400">
            <input
              type="date"
              value={custom.start}
              max={custom.end}
              onChange={(e) => e.target.value && setCustom((c) => ({ ...c, start: e.target.value }))}
              className="rounded-lg border border-white/[0.1] bg-panel2 px-2 py-1 text-[12px] text-white"
            />
            <span>to</span>
            <input
              type="date"
              value={custom.end}
              min={custom.start}
              onChange={(e) => e.target.value && setCustom((c) => ({ ...c, end: e.target.value }))}
              className="rounded-lg border border-white/[0.1] bg-panel2 px-2 py-1 text-[12px] text-white"
            />
          </span>
        ) : null}
      </div>

      {people.length > 0 ? (
        <div className="flex flex-wrap items-center gap-2">
          <FilterChip active={picked.length === 0} label={L.everybody} count={people.length} onClick={() => setPicked([])} />
          {people.map((p) => (
            <FilterChip key={p.name} active={picked.includes(p.name)} label={p.name} count={p.count} onClick={() => togglePerson(p.name)} />
          ))}
        </div>
      ) : null}

      {error ? <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-[13px] text-red-200">{error}</div> : null}

      {loading ? (
        <div className="rounded-2xl border border-white/[0.08] bg-panel/80 px-6 py-14 text-center text-[13px] text-zinc-500">{L.loading}</div>
      ) : !hasData && !error ? (
        <div className="rounded-2xl border border-white/[0.08] bg-panel/80 px-6 py-14 text-center text-[13px] text-zinc-500">{L.empty}</div>
      ) : hasData ? (
        <div className="wr-paper">
          <WorkReportDocument kind={kind} report={report} start={range.start} end={range.end} now={now} />
        </div>
      ) : null}

      {printing && typeof document !== 'undefined'
        ? createPortal(
            <div id="script-print-root">
              <style
                dangerouslySetInnerHTML={{
                  __html: `@page { @bottom-left { content: "কাজের রিপোর্ট"; font-size: 7pt; color: #666666; font-family: 'Noto Serif Bengali', Georgia, serif; vertical-align: middle; white-space: nowrap; } @bottom-right { content: "পাতা " counter(page, bengali) "/" counter(pages, bengali); text-align: right; font-size: 7pt; color: #666666; font-family: 'Noto Serif Bengali', Georgia, serif; vertical-align: middle; white-space: nowrap; } }`,
                }}
              />
              <WorkReportDocument kind={kind} report={report} start={range.start} end={range.end} now={now} />
            </div>,
            document.body
          )
        : null}
    </div>
  );
}
