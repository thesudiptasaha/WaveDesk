'use client';

import React from 'react';
import { dhakaClockParts } from '../../lib/dhakaClock';
import { useNow } from './Shared';

/* Today's date and the live time in Bangladesh Standard Time, shown under the RUNDOWN heading.
   Only this small part redraws every second. */
export function RundownClock() {
  const now = useNow(1000);
  const p = dhakaClockParts(now);
  return (
    <div className="mt-1 flex flex-wrap items-center justify-center gap-x-2 text-[12.5px] text-zinc-400" aria-live="off">
      <span>{p.date}</span>
      <span className="text-zinc-600">·</span>
      <span className="tabular-nums text-zinc-300">{p.time}</span>
      <span className="text-[11px] font-semibold tracking-wider text-zinc-500">{p.zone}</span>
    </div>
  );
}
