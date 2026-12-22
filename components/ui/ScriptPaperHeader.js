'use client';

import React from 'react';
import { formatScriptSavedAt } from './ScriptPrint';

/* The header of the script paper: used by the content drawer (script edit) and the New Content form. */
export function ScriptPaperHeader({ row, team }) {
  const channel = row.channel || '—';
  const title = row.title || row.slug_name || 'Untitled';
  const writerMember = (team || []).find((m) => m.full_name === row.writer);
  const writerDisplay = (writerMember && writerMember.nickname) || row.writer || '—';
  const savedDate = formatScriptSavedAt(row.script_saved_at);
  const contentUid = row.content_uid || '—';

  return (
    <div className="script-paper-header">
      <div className="script-paper-mast">
        <span>WAVEDESK · SCRIPT</span>
        <span>{channel}</span>
      </div>
      <h1 className="script-paper-title">{title}</h1>
      <div className="script-paper-by">
        <div className="script-paper-by-item">
          <span className="script-paper-by-label">লেখক</span>
          <span className="script-paper-by-val">{writerDisplay}</span>
        </div>
        <div className="script-paper-by-item">
          <span className="script-paper-by-label">তারিখ</span>
          <span className="script-paper-by-val">{savedDate}</span>
        </div>
        <div className="script-paper-by-item">
          <span className="script-paper-by-label">আইডি</span>
          <span className="script-paper-by-val">{contentUid}</span>
        </div>
      </div>
    </div>
  );
}
