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
  buildProductionWorkReport,
  buildPublishingWorkReport,
  dayKey,
} from '../../lib/workReport';
import { fetchWorkReport, fetchWorkReportProduction, fetchWorkReportPublishing } from '../../services/reportService';
import { WORK_REPORT_LABELS as L, PLATFORMS } from '../../utils/constants';
import { channelLogoSrc } from '../../utils/channelLogo';
import { waitForPrintImages } from './ScriptPrint';
import { Icon } from './Icons';
import { btnPrimary } from './Shared';
import { PageHeader, FilterChip } from './ProductionPage';

const KIND_TITLE = { writers: 'রাইটার রিপোর্ট', editors: 'ভিডিও এডিটর রিপোর্ট', production: 'প্রোডাকশন রিপোর্ট', publishing: 'পাবলিশিং রিপোর্ট' };
const ALL_KINDS = ['writers', 'editors', 'production', 'publishing'];

/* Platform id -> name. Examples: 'youtube' -> 'YouTube'; 'unknown' -> 'unknown' */
function platformName(id) {
  const p = PLATFORMS.find((x) => x.id === id);
  return p ? p.label : id;
}
const TYPE_LABEL = { EXPLAINER: 'Explainer', PODCAST: 'Podcast', UNCUT: 'Uncut', 'RECORDED LIVE': 'Recorded Live', SOT: 'SOT', SHOW: 'Show', PACKAGE: 'Package', LIVE: 'Live', AUDITION: 'Audition', 'TEST SHOOT': 'Test shoot', 'OWN VIDEO': 'Own video', OTHER: 'Other', 'PHOTO CARD': 'Photo Card' };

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


function DocHead({ title, start, end, now }) {
  const logo = channelLogoSrc('The Wave');
  return (
    <>
      <div className="wr-top">
        <span className="wr-top-label">কাজের রিপোর্ট</span>
        {logo ? <img src={logo} alt="" className="wr-logo" loading="eager" decoding="sync" /> : null}
      </div>
      <h1 className="wr-title">{title}</h1>
      <div className="wr-by">
        <span>
          সময়কাল <b>{rangeText(start, end)}</b>
        </span>
        <span>
          তৈরি <b>{formatBnDay(dayKey(now))}, {formatBnTime(now)}</b>
        </span>
      </div>
    </>
  );
}

/* Production report: every shoot of the range, day by day (N205). */
function ProductionDoc({ report, start, end, now }) {
  const cols = 8;
  return (
    <div className="wr-doc">
      <DocHead title={KIND_TITLE.production} start={start} end={end} now={now} />
      <h2 className="wr-h2">সারাংশ</h2>
      <table className="wr-table">
        <thead>
          <tr>
            <th>দিন</th>
            <th className="wr-num">মোট শ্যুট</th>
            {report.typeKeys.map((k) => (
              <th key={k} className="wr-num">{TYPE_LABEL[k] || k}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {report.days.map((d) => (
            <tr key={d.day}>
              <td>{formatBnDay(d.day)}</td>
              <td className="wr-num">{toBnDigits(d.items.length)}</td>
              {report.typeKeys.map((k) => (
                <td key={k} className="wr-num">{d.types[k] ? toBnDigits(d.types[k]) : '—'}</td>
              ))}
            </tr>
          ))}
          <tr className="wr-sum">
            <td>মোট</td>
            <td className="wr-num">{toBnDigits(report.totals.total)}</td>
            {report.typeKeys.map((k) => (
              <td key={k} className="wr-num">{toBnDigits(report.totals.types[k] || 0)}</td>
            ))}
          </tr>
        </tbody>
      </table>
      <p className="wr-small">অডিশন, টেস্ট শ্যুট ও নিজস্ব ভিডিওও গণনায় আছে ({toBnDigits(report.totals.entries)}টি)।</p>

      {report.days.map((d) => (
        <section key={d.day} className="wr-person">
          <h2 className="wr-h2">
            {formatBnDay(d.day)} <span className="wr-small">· {toBnDigits(d.items.length)}টি শ্যুট</span>
          </h2>
          <table className="wr-table">
            <thead>
              <tr>
                <th style={{ width: '5%' }}>ক্রম</th>
                <th style={{ width: '14%' }}>শ্যুটের সময়</th>
                <th>স্লাগ ও আইডি</th>
                <th style={{ width: '11%' }}>ধরন</th>
                <th style={{ width: '12%' }}>প্রোডাকশন ম্যানেজার</th>
                <th style={{ width: '11%' }}>প্রডিউসার</th>
                <th style={{ width: '11%' }}>রাইটার</th>
                <th style={{ width: '11%' }}>প্রেজেন্টার</th>
              </tr>
            </thead>
            <tbody>
              {d.items.map((it) => (
                <tr key={`${it.source}-${it.id}`}>
                  <td>{toBnDigits(it.no)}</td>
                  <td>
                    {formatBnTime(it.startedAt)}
                    {it.finishedAt ? ` – ${formatBnTime(it.finishedAt)}` : ''}
                    {it.minutes > 0 ? <span className="wr-small wr-block">{toBnDigits(it.minutes)} মিনিট</span> : null}
                  </td>
                  <SlugCell item={{ slug: it.slug, uid: it.uid || (it.source === 'entry' ? 'কনটেন্ট ছাড়া শ্যুট' : '') }} />
                  <td>{TYPE_LABEL[it.type] || it.type || '—'}</td>
                  <td>{it.productionManager || '—'}</td>
                  <td>{it.producer || '—'}</td>
                  <td>{it.writer || '—'}</td>
                  <td>{it.presenter || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ))}
    </div>
  );
}

/* Publishing report: what went out, which page (platform) and when, day by day (N205). */
function PublishingDoc({ report, start, end, now }) {
  return (
    <div className="wr-doc">
      <DocHead title={KIND_TITLE.publishing} start={start} end={end} now={now} />
      <h2 className="wr-h2">সারাংশ</h2>
      <table className="wr-table">
        <thead>
          <tr>
            <th>দিন</th>
            <th className="wr-num">মোট কনটেন্ট</th>
            {report.typeKeys.map((k) => (
              <th key={k} className="wr-num">{TYPE_LABEL[k] || k}</th>
            ))}
            <th className="wr-num">আনুমানিক সময়</th>
          </tr>
        </thead>
        <tbody>
          {report.days.map((d) => {
            const types = {};
            d.items.forEach((i) => { types[i.type] = (types[i.type] || 0) + 1; });
            return (
              <tr key={d.day}>
                <td>{formatBnDay(d.day)}</td>
                <td className="wr-num">{toBnDigits(d.items.length)}</td>
                {report.typeKeys.map((k) => (
                  <td key={k} className="wr-num">{types[k] ? toBnDigits(types[k]) : '—'}</td>
                ))}
                <td className="wr-num">{d.seconds > 0 ? toBnDigits(formatClock(d.seconds)) : '—'}</td>
              </tr>
            );
          })}
          <tr className="wr-sum">
            <td>মোট</td>
            <td className="wr-num">{toBnDigits(report.totals.total)}</td>
            {report.typeKeys.map((k) => (
              <td key={k} className="wr-num">{toBnDigits(report.totals.types[k] || 0)}</td>
            ))}
            <td className="wr-num">{report.totals.seconds > 0 ? toBnDigits(formatClock(report.totals.seconds)) : '—'}</td>
          </tr>
        </tbody>
      </table>
      {report.platformKeys.length > 0 ? (
        <p className="wr-small">
          প্ল্যাটফর্ম অনুযায়ী: {report.platformKeys.map((k) => `${platformName(k)} ${toBnDigits(report.totals.platforms[k])}টি`).join(' · ')}
        </p>
      ) : null}
      <p className="wr-small">সময়কাল স্ক্রিপ্টের শব্দ সংখ্যা থেকে আনুমানিক হিসাব। স্ক্রিপ্ট না থাকলে "—"। প্ল্যাটফর্ম হলো কনটেন্টে ঠিক করা লক্ষ্য প্ল্যাটফর্ম।</p>

      {report.days.map((d) => (
        <section key={d.day} className="wr-person">
          <h2 className="wr-h2">
            {formatBnDay(d.day)} <span className="wr-small">· {toBnDigits(d.items.length)}টি{d.seconds > 0 ? ` · ${toBnDigits(formatClock(d.seconds))}` : ''}</span>
          </h2>
          <table className="wr-table">
            <thead>
              <tr>
                <th style={{ width: '5%' }}>ক্রম</th>
                <th style={{ width: '13%' }}>সময়</th>
                <th>নাম, স্লাগ ও আইডি</th>
                <th style={{ width: '12%' }}>ধরন</th>
                <th style={{ width: '17%' }}>পেইজ / প্ল্যাটফর্ম</th>
                <th className="wr-num" style={{ width: '9%' }}>সময়কাল</th>
                <th style={{ width: '12%' }}>পাবলিশার</th>
              </tr>
            </thead>
            <tbody>
              {d.items.map((it) => (
                <tr key={`${it.id}-${it.at}`}>
                  <td>{toBnDigits(it.no)}</td>
                  <td>{formatBnTime(it.at)}</td>
                  <td>
                    <b>{it.title || it.slug || '—'}</b>
                    <span className="wr-small wr-block">{[it.slug && it.slug !== it.title ? it.slug : '', it.uid].filter(Boolean).join(' · ')}</span>
                  </td>
                  <td>{TYPE_LABEL[it.type] || it.type || '—'}</td>
                  <td>{it.platforms.length ? it.platforms.map(platformName).join(', ') : '—'}{it.channel ? <span className="wr-small wr-block">{it.channel}</span> : null}</td>
                  <td className="wr-num">{it.durationLabel ? toBnDigits(it.durationLabel) : '—'}</td>
                  <td>{it.by || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ))}
    </div>
  );
}

/* The paper. Used for the on-screen preview and for printing (same markup, so they always match). */
export function WorkReportDocument({ kind, report, start, end, now }) {
  if (kind === 'production') return <ProductionDoc report={report} start={start} end={end} now={now} />;
  if (kind === 'publishing') return <PublishingDoc report={report} start={start} end={end} now={now} />;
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

/* kinds = which reports this page may show (the Reports page shows all four; a page like Production shows only its own, N205). */
export function WorkReportPage({ onBack, embedded = false, kinds = ALL_KINDS }) {
  const [kind, setKind] = useState(kinds[0]);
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
  /* writers and editors share one database call; production and publishing have their own */
  const group = kind === 'production' ? 'production' : kind === 'publishing' ? 'publishing' : 'work';

  useEffect(() => {
    if (!rangeOk) return undefined;
    let cancelled = false;
    setLoading(true);
    setError('');
    const b = reportRangeBounds(range.start, range.end, addDaysYmd);
    const load = group === 'production' ? fetchWorkReportProduction : group === 'publishing' ? fetchWorkReportPublishing : fetchWorkReport;
    load(b.from, b.to).then(({ data, error: err }) => {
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
  }, [range.start, range.end, rangeOk, group]);

  useEffect(() => {
    setPicked([]);
  }, [kind, range.start, range.end]);

  const people = useMemo(() => (group === 'work' ? reportPeople(rows, kind) : []), [rows, kind, group]);
  const report = useMemo(() => {
    if (group === 'production') return buildProductionWorkReport(rows);
    if (group === 'publishing') return buildPublishingWorkReport(rows);
    return buildWorkReport(rows, kind, picked);
  }, [rows, kind, picked, group]);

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

  const hasData = group === 'work' ? report.people.length > 0 : report.days.length > 0;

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
        {kinds.length > 1 ? (
          <>
            {kinds.map((k) => (
              <FilterChip key={k} active={kind === k} label={L[k]} onClick={() => setKind(k)} />
            ))}
            <span className="mx-1 h-5 w-px bg-white/10" />
          </>
        ) : null}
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
