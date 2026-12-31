'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { todayDhaka, addDaysYmd } from '../../lib/core';
import {
  formatDay,
  formatTime,
  formatWhen,
  formatClock,
  reportRangeBounds,
  presetRange,
  reportPeople,
  buildWorkReport,
  buildProductionWorkReport,
  buildPublishingWorkReport,
  dayKey,
} from '../../lib/workReport';
import { fetchWorkReport, fetchWorkReportProduction, fetchWorkReportPublishing, fetchWorkReportDailyShots } from '../../services/reportService';
import { buildDailySummary, buildContentSummary, PUBLISHED_TYPES_TEXT } from '../../lib/dailySummary';
import { WORK_REPORT_LABELS as L, PLATFORMS } from '../../utils/constants';
import { channelLogoSrc } from '../../utils/channelLogo';
import { waitForPrintImages } from './ScriptPrint';
import { Icon } from './Icons';
import { btnPrimary } from './Shared';
import { PageHeader, FilterChip } from './ProductionPage';
import { TYPE_LABEL, reportTypesIn, filterByTypes, typesText as pickedTypesText } from '../../lib/reportTypes';

const KIND_TITLE = { writers: 'Writers Report', editors: 'Video Editors Report', production: 'Production Report', publishing: 'Publishing Report', daily: 'Daily Summary', content: 'Daily Content Summary' };
const ALL_KINDS = ['writers', 'editors', 'production', 'publishing', 'daily', 'content'];

/* Platform id -> name. Examples: 'youtube' -> 'YouTube'; 'unknown' -> 'unknown' */
function platformName(id) {
  const p = PLATFORMS.find((x) => x.id === id);
  return p ? p.label : id;
}

/* Examples: count(1, 'shoot') -> '1 shoot'; count(3, 'shoot') -> '3 shoots' */
function count(n, word) {
  return `${n} ${word}${n === 1 ? '' : 's'}`;
}

function rangeText(start, end) {
  return start === end ? formatDay(start) : `${formatDay(start)} – ${formatDay(end)}`;
}

function SlugCell({ item }) {
  return (
    <td>
      <b>{item.slug || '—'}</b>
      <span className="wr-small wr-block">{item.uid}</span>
    </td>
  );
}


function DocHead({ title, start, end, now, typesText = '' }) {
  const logo = channelLogoSrc('The Wave');
  return (
    <>
      <div className="wr-top">
        <span className="wr-top-label">Work Report</span>
        {logo ? <img src={logo} alt="" className="wr-logo" loading="eager" decoding="sync" /> : null}
      </div>
      <h1 className="wr-title">{title}</h1>
      <div className="wr-by">
        <span>
          Period <b>{rangeText(start, end)}</b>
        </span>
        {typesText ? (
          <span>
            Types <b>{typesText}</b>
          </span>
        ) : null}
        <span>
          Generated <b>{formatDay(dayKey(now))}, {formatTime(now)}</b>
        </span>
      </div>
    </>
  );
}

/* Production report: every shoot of the range, day by day (N205). */
function ProductionDoc({ report, start, end, now, typesText }) {
  const cols = 8;
  return (
    <div className="wr-doc">
      <DocHead title={KIND_TITLE.production} start={start} end={end} now={now} typesText={typesText} />
      <h2 className="wr-h2">Summary</h2>
      <table className="wr-table">
        <thead>
          <tr>
            <th>Day</th>
            <th className="wr-num">Total shoots</th>
            {report.typeKeys.map((k) => (
              <th key={k} className="wr-num">{TYPE_LABEL[k] || k}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {report.days.map((d) => (
            <tr key={d.day}>
              <td>{formatDay(d.day)}</td>
              <td className="wr-num">{d.items.length}</td>
              {report.typeKeys.map((k) => (
                <td key={k} className="wr-num">{d.types[k] ? d.types[k] : '—'}</td>
              ))}
            </tr>
          ))}
          <tr className="wr-sum">
            <td>Total</td>
            <td className="wr-num">{report.totals.total}</td>
            {report.typeKeys.map((k) => (
              <td key={k} className="wr-num">{(report.totals.types[k] || 0)}</td>
            ))}
          </tr>
        </tbody>
      </table>
      <p className="wr-small">Shoots with no content type yet are also counted ({report.totals.entries}).</p>

      <div className="wr-details">
      {report.days.map((d) => (
        <section key={d.day} className="wr-person">
          <h2 className="wr-h2">
            {formatDay(d.day)} <span className="wr-small">· {count(d.items.length, 'shoot')}</span>
          </h2>
          <table className="wr-table">
            <thead>
              <tr>
                <th style={{ width: '5%' }}>No.</th>
                <th style={{ width: '13%' }}>Shoot time</th>
                <th>Slug & ID</th>
                <th style={{ width: '11%' }}>Type</th>
                <th style={{ width: '11%' }}>Production Manager</th>
                <th style={{ width: '10%' }}>Producer</th>
                <th style={{ width: '10%' }}>Writer</th>
                <th style={{ width: '10%' }}>Presenter</th>
                <th style={{ width: '10%' }}>Voice artist</th>
              </tr>
            </thead>
            <tbody>
              {d.items.map((it) => (
                <tr key={`${it.source}-${it.id}`}>
                  <td>{it.no}</td>
                  <td>
                    {formatTime(it.startedAt)}
                    {it.finishedAt ? ` – ${formatTime(it.finishedAt)}` : ''}
                    {it.minutes > 0 ? <span className="wr-small wr-block">{it.minutes} min</span> : null}
                  </td>
                  <SlugCell item={{ slug: it.slug, uid: it.uid || (it.source === 'entry' ? 'Shoot without content' : '') }} />
                  <td>{TYPE_LABEL[it.type] || it.type || '—'}</td>
                  <td>{it.productionManager || '—'}</td>
                  <td>{it.producer || '—'}</td>
                  <td>{it.writer || '—'}</td>
                  <td>{it.presenter || '—'}</td>
                  <td>{it.voiceArtist || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ))}
      </div>
    </div>
  );
}

/* Publishing report: what went out, which page (platform) and when, day by day (N205). */
function PublishingDoc({ report, start, end, now, typesText }) {
  return (
    <div className="wr-doc">
      <DocHead title={KIND_TITLE.publishing} start={start} end={end} now={now} typesText={typesText} />
      <h2 className="wr-h2">Summary</h2>
      <table className="wr-table">
        <thead>
          <tr>
            <th>Day</th>
            <th className="wr-num">Total contents</th>
            {report.typeKeys.map((k) => (
              <th key={k} className="wr-num">{TYPE_LABEL[k] || k}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {report.days.map((d) => {
            const types = {};
            d.items.forEach((i) => { types[i.type] = (types[i.type] || 0) + 1; });
            return (
              <tr key={d.day}>
                <td>{formatDay(d.day)}</td>
                <td className="wr-num">{d.items.length}</td>
                {report.typeKeys.map((k) => (
                  <td key={k} className="wr-num">{types[k] ? types[k] : '—'}</td>
                ))}
              </tr>
            );
          })}
          <tr className="wr-sum">
            <td>Total</td>
            <td className="wr-num">{report.totals.total}</td>
            {report.typeKeys.map((k) => (
              <td key={k} className="wr-num">{(report.totals.types[k] || 0)}</td>
            ))}
          </tr>
        </tbody>
      </table>
      {report.platformKeys.length > 0 ? (
        <p className="wr-small">
          By platform: {report.platformKeys.map((k) => `${platformName(k)} ${report.totals.platforms[k]}`).join(' · ')}
        </p>
      ) : null}
      <div className="wr-details">
        <p className="wr-small">Duration is an estimate from the script word count. "—" when there is no script. Platform is the target platform set on the content.</p>

      {report.days.map((d) => (
        <section key={d.day} className="wr-person">
          <h2 className="wr-h2">
            {formatDay(d.day)} <span className="wr-small">· {count(d.items.length, 'content')}{d.seconds > 0 ? ` · ${formatClock(d.seconds)}` : ''}</span>
          </h2>
          <table className="wr-table">
            <thead>
              <tr>
                <th style={{ width: '5%' }}>No.</th>
                <th style={{ width: '13%' }}>Time</th>
                <th>Name, slug & ID</th>
                <th style={{ width: '12%' }}>Type</th>
                <th style={{ width: '17%' }}>Page / Platform</th>
                <th className="wr-num" style={{ width: '9%' }}>Duration</th>
                <th style={{ width: '12%' }}>Publisher</th>
              </tr>
            </thead>
            <tbody>
              {d.items.map((it) => (
                <tr key={`${it.id}-${it.at}`}>
                  <td>{it.no}</td>
                  <td>{formatTime(it.at)}</td>
                  <td>
                    <b>{it.title || it.slug || '—'}</b>
                    <span className="wr-small wr-block">{[it.slug && it.slug !== it.title ? it.slug : '', it.uid].filter(Boolean).join(' · ')}</span>
                  </td>
                  <td>{TYPE_LABEL[it.type] || it.type || '—'}</td>
                  <td>{it.platforms.length ? it.platforms.map(platformName).join(', ') : '—'}{it.channel ? <span className="wr-small wr-block">{it.channel}</span> : null}</td>
                  <td className="wr-num">{it.durationLabel ? it.durationLabel : '—'}</td>
                  <td>{it.by || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ))}
      </div>
    </div>
  );
}

/* The paper. Used for the on-screen preview and for printing (same markup, so they always match). */
/* N221: the Daily Summary paper: four tables on one A4 page (scripts submitted, shoots / recordings, videos edited, published). */
function PeopleTypeTable({ block, nameHead, hiddenNote = '' }) {
  const keys = block.typeKeys;
  return (
    <table className="wr-table">
      <thead>
        <tr>
          <th>{nameHead}</th>
          {keys.map((k) => (
            <th key={k} className="wr-num">{TYPE_LABEL[k] || k}</th>
          ))}
          <th className="wr-num">Total {hiddenNote}</th>
        </tr>
      </thead>
      <tbody>
        {block.people.map((p) => (
          <tr key={p.name}>
            <td>{p.name}</td>
            {keys.map((k) => (
              <td key={k} className="wr-num">{p.types[k] || '—'}</td>
            ))}
            <td className="wr-num">{p.total}</td>
          </tr>
        ))}
        <tr className="wr-sum">
          <td>All</td>
          {keys.map((k) => (
            <td key={k} className="wr-num">{block.types[k]}</td>
          ))}
          <td className="wr-num">{block.total}</td>
        </tr>
      </tbody>
    </table>
  );
}

/* Examples: ['EXPLAINER','PACKAGE'] -> '(Explainer, Package)'; [] -> '' */
const bracketNames = (keys) => (keys && keys.length > 0 ? `(${keys.map((k) => TYPE_LABEL[k] || k).join(', ')})` : '');

/* The Daily Summary tables, shared by the Daily Summary and the Daily Content Summary (N227). */
function ProductionsTable({ shots }) {
  return (
    <table className="wr-table">
      <thead>
        <tr>
          <th>Content type</th>
          <th className="wr-num">Count</th>
        </tr>
      </thead>
      <tbody>
        {shots.rows.map((x) => (
          <tr key={x.key}>
            <td>{x.label}</td>
            <td className="wr-num">{x.count}</td>
          </tr>
        ))}
        <tr className="wr-sum">
          <td>Total</td>
          <td className="wr-num">{shots.total}</td>
        </tr>
      </tbody>
    </table>
  );
}

function CrewTable({ people }) {
  return people.rows.length > 0 ? (
      <table className="wr-table">
        <thead>
          <tr>
            <th>Name</th>
            <th className="wr-num">Presenter (Explainer, Live, Recorded Live, Show and Podcast)</th>
            <th className="wr-num">Voice artist (Package)</th>
          </tr>
        </thead>
        <tbody>
          {people.rows.map((p) => (
            <tr key={p.name}>
              <td>{p.name}</td>
              <td className="wr-num">{p.presenter || '—'}</td>
              <td className="wr-num">{p.voice || '—'}</td>
            </tr>
          ))}
          <tr className="wr-sum">
            <td>Total</td>
            <td className="wr-num">{people.presenterTotal}</td>
            <td className="wr-num">{people.voiceTotal}</td>
          </tr>
        </tbody>
      </table>
    ) : (
      <p className="wr-small">No presenter or voice artist was named on the finished productions.</p>
    );
}

function PublishedTable({ published }) {
  return (
    <table className="wr-table">
      <thead>
        <tr>
          <th>Page</th>
          <th className="wr-num">Published {PUBLISHED_TYPES_TEXT}</th>
        </tr>
      </thead>
      <tbody>
        {published.channels.map((c) => (
          <tr key={c.name}>
            <td>{c.name}</td>
            <td className="wr-num">{c.count}</td>
          </tr>
        ))}
        <tr className="wr-sum">
          <td>Total</td>
          <td className="wr-num">{published.total}</td>
        </tr>
      </tbody>
    </table>
  );
}

function DailyDoc({ report, start, end, now }) {
  const { scripts, shots, people, edits, published } = report;
  return (
    <div className="wr-doc">
      <DocHead title={KIND_TITLE.daily} start={start} end={end} now={now} />

      <h2 className="wr-h2">1. Scripts submitted <span className="wr-small">· {scripts.total}</span></h2>
      {scripts.total > 0 ? <PeopleTypeTable block={scripts} nameHead="Writer" hiddenNote="(Explainer, Package)" /> : <p className="wr-small">No Explainer or Package script was submitted.</p>}

      <h2 className="wr-h2">2. Productions <span className="wr-small">· {shots.total}</span></h2>
      <ProductionsTable shots={shots} />

      {/* at most 2 tables on one printed page: tables 1-2, then 3-4, then 5 */}
      <div style={{ breakBefore: 'page', pageBreakBefore: 'always' }} />
      <h2 className="wr-h2" style={{ marginTop: 0 }}>3. Presenters and voice artists <span className="wr-small">· {people.rows.length}</span></h2>
      <CrewTable people={people} />

      <h2 className="wr-h2">4. Videos edited <span className="wr-small">· {edits.total}</span></h2>
      {edits.total > 0 ? <PeopleTypeTable block={edits} nameHead="Video editor" hiddenNote="(Explainer, Package, Podcast)" /> : <p className="wr-small">No video was sent to review.</p>}

      <div style={{ breakBefore: 'page', pageBreakBefore: 'always' }} />
      <h2 className="wr-h2" style={{ marginTop: 0 }}>5. Published <span className="wr-small">· {published.total}</span></h2>
      <PublishedTable published={published} />

      <p className="wr-small">
        Scripts: Explainer and Package, the day a script was first submitted. Productions: the day Finish Shoot was pressed (Live: Finish Live; Package: Finish Recording, audio). Edited: the day the editor sent the video to review (Recorded Live, Uncut and Vox Pop are not counted). Published: the publish day.
      </p>
    </div>
  );
}

/* N227: Daily Content Summary, for management. All the Daily Summary tables plus the published summary of the previous day, on ONE A4 page (two columns, small type). */
function PreviousPublishedTable({ previous }) {
  const keys = previous.typeKeys;
  return (
    <table className="wr-table">
      <thead>
        <tr>
          <th>Page</th>
          {keys.map((k) => (
            <th key={k} className="wr-num">{TYPE_LABEL[k] || k}</th>
          ))}
          <th className="wr-num">Total</th>
        </tr>
      </thead>
      <tbody>
        {previous.channels.map((c) => (
          <tr key={c.name}>
            <td>{c.name}</td>
            {keys.map((k) => (
              <td key={k} className="wr-num">{c.types[k] || '—'}</td>
            ))}
            <td className="wr-num">{c.count}</td>
          </tr>
        ))}
        <tr className="wr-sum">
          <td>Total</td>
          {keys.map((k) => (
            <td key={k} className="wr-num">{previous.channels.reduce((n, c) => n + (c.types[k] || 0), 0)}</td>
          ))}
          <td className="wr-num">{previous.total}</td>
        </tr>
      </tbody>
    </table>
  );
}

/* Big number tile of the Daily Content Summary: the number first, then what it is. */
function Tile({ value, label, note = '' }) {
  return (
    <div className="wr-tile">
      <div className="wr-tile-n">{value}</div>
      <div className="wr-tile-l">{label}</div>
      {note ? <div className="wr-tile-s">{note}</div> : null}
    </div>
  );
}

function ContentDoc({ report, start, now, prevDay }) {
  const { scripts, shots, people, edits, previous } = report;
  return (
    <div className="wr-doc wr-onepage">
      <div className="wr-top">
        <span className="wr-top-label">Work Report</span>
        {channelLogoSrc('The Wave') ? <img src={channelLogoSrc('The Wave')} alt="" className="wr-logo" loading="eager" decoding="sync" /> : null}
      </div>
      <h1 className="wr-title">{KIND_TITLE.content}</h1>
      <div className="wr-by">
        <span>
          Day <b>{formatDay(start)}</b>
        </span>
        <span>
          Published data of <b>{formatDay(prevDay)}</b>
        </span>
        <span>
          Generated <b>{formatDay(dayKey(now))}, {formatTime(now)}</b>
        </span>
      </div>

      <div className="wr-tiles">
        <Tile value={scripts.total} label="Scripts submitted" note="Explainer, Package" />
        <Tile value={shots.total} label="Productions" note="shot or recorded" />
        <Tile value={edits.total} label="Videos edited" note="sent to review" />
        <Tile value={previous.total} label="Published" note={`on ${formatDay(prevDay)}`} />
      </div>

      <div className="wr-cols">
        <div>
          <h2 className="wr-h2">Scripts submitted by writer</h2>
          {scripts.total > 0 ? <PeopleTypeTable block={scripts} nameHead="Writer" hiddenNote="(Explainer, Package)" /> : <p className="wr-small">No Explainer or Package script was submitted.</p>}
          <h2 className="wr-h2">Productions</h2>
          <ProductionsTable shots={shots} />
          <h2 className="wr-h2">Presenters and voice artists</h2>
          <CrewTable people={people} />
        </div>
        <div>
          <h2 className="wr-h2">Published on {formatDay(prevDay)}</h2>
          <PreviousPublishedTable previous={previous} />
          <h2 className="wr-h2">Videos edited by editor</h2>
          {edits.total > 0 ? <PeopleTypeTable block={edits} nameHead="Video editor" hiddenNote="(Explainer, Package, Podcast)" /> : <p className="wr-small">No video was sent to review.</p>}
        </div>
      </div>
      <p className="wr-small">
        The day's own published data is not in this report; the Published table is the day before. Published counts Explainer, Package, Live and Recorded Live.
      </p>
    </div>
  );
}

export function WorkReportDocument({ kind, report, start, end, now, typesText = '', prevDay = '' }) {
  if (kind === 'content') return <ContentDoc report={report} start={start} end={end} now={now} prevDay={prevDay} />;
  if (kind === 'daily') return <DailyDoc report={report} start={start} end={end} now={now} />;
  if (kind === 'production') return <ProductionDoc report={report} start={start} end={end} now={now} typesText={typesText} />;
  if (kind === 'publishing') return <PublishingDoc report={report} start={start} end={end} now={now} typesText={typesText} />;
  const logo = channelLogoSrc('The Wave');
  const isWriters = kind === 'writers';
  const cols = 6;
  const typeKeys = report.typeKeys || [];
  return (
    <div className="wr-doc">
      <div className="wr-top">
        <span className="wr-top-label">Work Report</span>
        {logo ? <img src={logo} alt="" className="wr-logo" loading="eager" decoding="sync" /> : null}
      </div>
      <h1 className="wr-title">{KIND_TITLE[kind]}</h1>
      <div className="wr-by">
        <span>
          Period <b>{rangeText(start, end)}</b>
        </span>
        {typesText ? (
          <span>
            Types <b>{typesText}</b>
          </span>
        ) : null}
        <span>
          Generated <b>{formatDay(dayKey(now))}, {formatTime(now)}</b>
        </span>
      </div>

      <h2 className="wr-h2">Summary</h2>
      <table className="wr-table">
        <thead>
          <tr>
            <th>{isWriters ? 'Writer' : 'Editor'}</th>
            <th className="wr-num">{isWriters ? 'Total scripts' : 'Total jobs'}</th>
            {typeKeys.map((k) => (
              <th key={k} className="wr-num">{TYPE_LABEL[k] || k}</th>
            ))}
            {isWriters ? null : <th className="wr-num">Reel</th>}
            {isWriters ? <th className="wr-num">Working days</th> : null}
          </tr>
        </thead>
        <tbody>
          {report.people.map((p) => (
            <tr key={p.name}>
              <td>{p.name}</td>
              <td className="wr-num">{p.total}</td>
              {typeKeys.map((k) => (
                <td key={k} className="wr-num">{p.types[k] ? p.types[k] : '—'}</td>
              ))}
              {isWriters ? null : <td className="wr-num">{p.reels}</td>}
              {isWriters ? <td className="wr-num">{p.days.length}</td> : null}
            </tr>
          ))}
          <tr className="wr-sum">
            <td>Total</td>
            <td className="wr-num">{report.totals.total}</td>
            {typeKeys.map((k) => (
              <td key={k} className="wr-num">{(report.totals.types[k] || 0)}</td>
            ))}
            {isWriters ? null : <td className="wr-num">{report.totals.reels}</td>}
            {isWriters ? <td /> : null}
          </tr>
        </tbody>
      </table>
      <div className="wr-details">
        <p className="wr-small">Duration is an estimate from the script word count (130 words per minute); blank when there is no script.</p>

      {report.people.map((p) => (
        <section key={p.name} className="wr-person">
          <h2 className="wr-h2">
            {p.name} <span className="wr-small">· {count(p.total, 'content')}{p.seconds > 0 ? ` · ${formatClock(p.seconds)}` : ''}{!isWriters && p.reels > 0 ? ` · ${count(p.reels, 'reel')}` : ''}</span>
          </h2>
          <table className="wr-table">
            <thead>
              <tr>
                <th style={{ width: '6%' }}>No.</th>
                <th>Slug & ID</th>
                <th style={{ width: '13%' }}>Type</th>
                <th className="wr-num" style={{ width: '10%' }}>Duration</th>
                {isWriters ? (
                  <>
                    <th style={{ width: '18%' }}>Submitted</th>
                    <th style={{ width: '24%' }}>Approved</th>
                  </>
                ) : (
                  <>
                    <th className="wr-num" style={{ width: '7%' }}>Reels</th>
                    <th style={{ width: '20%' }}>Sent to Video Review</th>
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
                        {formatDay(d.day)} · {count(d.items.length, 'content')}{!isWriters && d.reels > 0 ? ` · ${count(d.reels, 'reel')}` : ''}
                      </td>
                    </tr>
                    {d.items.map((it) => {
                      n += 1;
                      return (
                        <tr key={`${it.id}-${it.at}`}>
                          <td>{n}</td>
                          <SlugCell item={it} />
                          <td>{TYPE_LABEL[it.type] || it.type || '—'}</td>
                          <td className="wr-num">{it.durationLabel ? it.durationLabel : '—'}</td>
                          {isWriters ? (
                            <>
                              <td>{formatTime(it.at)}</td>
                              <td>
                                {it.approvedAt ? formatWhen(it.approvedAt, d.day) : <span className="wr-small">Waiting</span>}
                                {it.approvedBy ? <span className="wr-small wr-block">{it.approvedBy}</span> : null}
                              </td>
                            </>
                          ) : (
                            <>
                              <td className="wr-num">{it.reels > 0 ? it.reels : '—'}</td>
                              <td>{formatTime(it.at)}</td>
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
    </div>
  );
}

/* kinds = which reports this page may show (the Reports page shows all four; a page like Production shows only its own, N205). */
export function WorkReportPage({ onBack, embedded = false, kinds = ALL_KINDS }) {
  const [kind, setKind] = useState(kinds[0]);
  const [preset, setPreset] = useState('today');
  const today = todayDhaka();
  const [custom, setCustom] = useState({ start: today, end: today });
  /* N227: the Daily Content Summary is always ONE day (default today); no range */
  const [contentDay, setContentDay] = useState(today);
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [picked, setPicked] = useState([]);
  const [pickedTypes, setPickedTypes] = useState([]);
  const [printing, setPrinting] = useState(false);
  const [now, setNow] = useState(() => new Date().toISOString());

  const range = useMemo(() => {
    if (kind === 'content') return { start: contentDay, end: contentDay };
    return preset === 'custom' ? custom : presetRange(preset, today, addDaysYmd);
  }, [kind, contentDay, preset, custom, today]);
  const prevDay = range.start ? addDaysYmd(range.start, -1) : '';
  const rangeOk = range.start && range.end && range.start <= range.end;
  /* writers and editors share one database call; production and publishing have their own */
  const group = kind === 'production' ? 'production' : kind === 'publishing' ? 'publishing' : kind === 'daily' ? 'daily' : kind === 'content' ? 'content' : 'work';

  useEffect(() => {
    if (!rangeOk) return undefined;
    let cancelled = false;
    setLoading(true);
    setError('');
    const b = reportRangeBounds(range.start, range.end, addDaysYmd);
    /* the Daily Summary reads three sources and tags each row with where it came from */
    const loadDaily = (from, to) =>
      Promise.all([fetchWorkReport(from, to), fetchWorkReportDailyShots(from, to), fetchWorkReportPublishing(from, to)]).then(([w, s, p]) => ({
        data: [...w.data.map((r) => ({ ...r, _src: 'work' })), ...s.data.map((r) => ({ ...r, _src: 'shot' })), ...p.data.map((r) => ({ ...r, _src: 'pub' }))],
        error: w.error || s.error || p.error,
      }));
    /* the Daily Content Summary also reads the publishing rows of the day before the range */
    const loadContent = (from, to) => {
      const prevDay = addDaysYmd(range.start, -1);
      const pb = reportRangeBounds(prevDay, prevDay, addDaysYmd);
      /* scripts, edits and finished shoots of the day; published data is only the PREVIOUS day (the day's own publishing is not read) */
      return Promise.all([fetchWorkReport(from, to), fetchWorkReportDailyShots(from, to), fetchWorkReportPublishing(pb.from, pb.to)]).then(([w, sh, p]) => ({
        data: [...w.data.map((r) => ({ ...r, _src: 'work' })), ...sh.data.map((r) => ({ ...r, _src: 'shot' })), ...p.data.map((r) => ({ ...r, _src: 'prev' }))],
        error: w.error || sh.error || p.error,
      }));
    };
    const load = group === 'content' ? loadContent : group === 'daily' ? loadDaily : group === 'production' ? fetchWorkReportProduction : group === 'publishing' ? fetchWorkReportPublishing : fetchWorkReport;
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
    setPickedTypes([]);
  }, [kind, range.start, range.end]);

  /* N219: the content types found in the loaded rows; the report is built from the picked types only */
  const typeChoices = useMemo(() => reportTypesIn(rows), [rows]);
  const shownRows = useMemo(() => filterByTypes(rows, pickedTypes), [rows, pickedTypes]);
  const typesText = pickedTypesText(pickedTypes);
  const people = useMemo(() => (group === 'work' ? reportPeople(shownRows, kind) : []), [shownRows, kind, group]);
  const report = useMemo(() => {
    if (group === 'content') return buildContentSummary(shownRows);
    if (group === 'daily') return buildDailySummary(shownRows);
    if (group === 'production') return buildProductionWorkReport(shownRows);
    if (group === 'publishing') return buildPublishingWorkReport(shownRows);
    return buildWorkReport(shownRows, kind, picked);
  }, [shownRows, kind, picked, group]);
  const toggleType = (key) => setPickedTypes((p) => (p.includes(key) ? p.filter((k) => k !== key) : [...p, key]));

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

  const hasData = group === 'daily' || group === 'content' ? !report.empty : group === 'work' ? report.people.length > 0 : report.days.length > 0;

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
        {kind === 'content' ? (
          <span className="flex flex-wrap items-center gap-2">
            <FilterChip active={contentDay === today} label="Today" onClick={() => setContentDay(today)} />
            <FilterChip active={contentDay === addDaysYmd(today, -1)} label="Yesterday" onClick={() => setContentDay(addDaysYmd(today, -1))} />
            <input
              type="date"
              value={contentDay}
              max={today}
              onChange={(e) => e.target.value && setContentDay(e.target.value)}
              className="rounded-lg border border-white/[0.1] bg-panel2 px-2 py-1 text-[12px] text-white"
            />
          </span>
        ) : (
          L.presets.map((p) => (
            <FilterChip key={p.id} active={preset === p.id} label={p.label} onClick={() => setPreset(p.id)} />
          ))
        )}
        {kind !== 'content' && preset === 'custom' ? (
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

      {typeChoices.length > 1 && group !== 'daily' && group !== 'content' ? (
        <div className="flex flex-wrap items-center gap-2">
          <FilterChip active={pickedTypes.length === 0} label="All types" count={typeChoices.length} onClick={() => setPickedTypes([])} />
          {typeChoices.map((t) => (
            <FilterChip key={t.key} active={pickedTypes.includes(t.key)} label={t.label} count={t.count} onClick={() => toggleType(t.key)} />
          ))}
        </div>
      ) : null}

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
          <WorkReportDocument kind={kind} report={report} start={range.start} end={range.end} now={now} typesText={typesText} prevDay={prevDay} />
        </div>
      ) : null}

      {printing && typeof document !== 'undefined'
        ? createPortal(
            <div id="script-print-root">
              <style
                dangerouslySetInnerHTML={{
                  __html: `@page { @bottom-left { content: "Work Report"; font-size: 7pt; color: #666666; font-family: Georgia, serif; vertical-align: middle; white-space: nowrap; } @bottom-right { content: "Page " counter(page) " / " counter(pages); text-align: right; font-size: 7pt; color: #666666; font-family: Georgia, serif; vertical-align: middle; white-space: nowrap; } }`,
                }}
              />
              <WorkReportDocument kind={kind} report={report} start={range.start} end={range.end} now={now} typesText={typesText} prevDay={prevDay} />
            </div>,
            document.body
          )
        : null}
    </div>
  );
}
