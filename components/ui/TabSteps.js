'use client';

import React from 'react';
import { Icon } from './Icons';
import { stepCounts, TAB_EXTRA_ACTIONS } from '../../lib/tabSteps';

/* The first thing in every Drawer tab (N187; compact = the same buttons inside a Production page table row, N203): the tab's main action buttons in one row.
   Green = done, blue = it is this person's turn and they may press it, grey = not yet / not allowed (hover for the reason).
   steps = from lib/tabSteps.js stepsFor(); actions = getActions() of the content; onRun(action) runs a workflow action;
   toolHandlers = { play: fn } for helper buttons; stepHandlers = { files: { enabled, reason, run } } for steps that are not workflow actions. */
export function TabSteps({ tab, steps, actions = [], onRun, toolHandlers = {}, stepHandlers = {}, compact = false }) {
  if (!steps || steps.length === 0) return null;
  const { done, total } = stepCounts(steps);
  const extraIds = TAB_EXTRA_ACTIONS[tab] || [];
  const extras = compact ? [] : actions.filter((a) => extraIds.includes(a.id));
  /* compact = the same buttons in a table row (N203): smaller, no box around them */
  const sizeCls = compact ? 'gap-1.5 px-2.5 py-1 text-[11px]' : 'gap-2 px-4 py-2 text-[13px]';

  const renderStep = (s) => {
    if (s.kind === 'tool') {
      const h = toolHandlers[s.key];
      if (!h) return null;
      return (
        <button
          key={s.key}
          type="button"
          disabled={!h.enabled}
          title={h.enabled ? s.label : h.reason}
          onClick={h.run}
          className={`inline-flex items-center ${sizeCls} rounded-full border font-semibold transition active:scale-[0.98] ${
            h.enabled ? 'border-white/[0.18] bg-white/[0.06] text-zinc-100 hover:bg-white/[0.1]' : 'cursor-not-allowed border-white/[0.06] bg-white/[0.02] text-zinc-600'
          }`}
        >
          <svg viewBox="0 0 24 24" fill="currentColor" className="h-3.5 w-3.5" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg>
          {s.label}
        </button>
      );
    }
    const action = s.actionId ? actions.find((a) => a.id === s.actionId) : null;
    const custom = stepHandlers[s.key];
    let state = 'pending';
    let title = 'Not yet';
    let run = null;
    if (s.done) {
      state = 'done';
      title = 'Done';
    } else if (action) {
      if (!action.allowed) { title = action.why; } else if (action.blocked) { title = action.blocked; } else { state = 'ready'; title = action.label; run = () => onRun(action); }
    } else if (custom) {
      if (custom.enabled) { state = 'ready'; title = s.label; run = custom.run; } else { title = custom.reason || 'Not yet'; }
    }
    const cls = state === 'done'
      ? 'border-emerald-400/40 bg-emerald-500/20 text-emerald-200'
      : state === 'ready'
      ? 'border-sky-400/50 bg-sky-500/20 text-sky-100 hover:bg-sky-500/30'
      : 'cursor-not-allowed border-white/[0.06] bg-white/[0.02] text-zinc-500';
    return (
      <button
        key={s.key}
        type="button"
        disabled={state !== 'ready'}
        title={title}
        onClick={run || undefined}
        className={`inline-flex items-center ${sizeCls} rounded-full border font-semibold transition active:scale-[0.98] ${cls}`}
      >
        {state === 'done' ? <Icon name="check" className="h-3.5 w-3.5" strokeWidth={3} /> : <span className={`h-2 w-2 rounded-full ${state === 'ready' ? 'bg-sky-300' : 'bg-zinc-600'}`} />}
        {s.label}
      </button>
    );
  };

  if (compact) {
    return <div className="flex flex-wrap items-center gap-1.5">{steps.map(renderStep)}</div>;
  }
  return (
    <div className="mb-5 rounded-2xl border border-white/[0.08] bg-white/[0.025] px-5 py-4">
      <div className="mb-3 flex items-center justify-between gap-3">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">Steps</span>
        <span className={`text-[12px] font-semibold ${done === total ? 'text-emerald-300' : 'text-zinc-400'}`}>{done} of {total} done</span>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {steps.map(renderStep)}
        {extras.map((a) => (
          <button
            key={a.id}
            type="button"
            disabled={!a.allowed || !!a.blocked}
            title={!a.allowed ? a.why : a.blocked}
            onClick={() => onRun(a)}
            className="rounded-full px-3 py-2 text-[12px] font-medium text-zinc-400 underline-offset-2 hover:text-white hover:underline disabled:cursor-not-allowed disabled:opacity-40"
          >
            {a.label}
          </button>
        ))}
      </div>
    </div>
  );
}
