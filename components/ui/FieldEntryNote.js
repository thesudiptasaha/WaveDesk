'use client';

import { useEffect, useState } from 'react';
import { fetchEntryBrief } from '../../services/fieldEntryService';

/* A small line in the content drawer: this clip belongs to a field entry (place, day, number of clips) (N228). */
export default function FieldEntryNote({ entryId }) {
  const [brief, setBrief] = useState(null);
  useEffect(() => {
    let live = true;
    setBrief(null);
    fetchEntryBrief(entryId).then((r) => {
      if (live) setBrief(r.data || null);
    });
    return () => {
      live = false;
    };
  }, [entryId]);
  if (!brief) return null;
  return (
    <p className="text-[12px] text-zinc-400">
      Field entry: <span className="text-zinc-200">{brief.place}</span> · {brief.entry_date} · {brief.total} clip{brief.total === 1 ? '' : 's'}
    </p>
  );
}
