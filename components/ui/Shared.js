import { APP_NAME } from '../../utils/constants';
import React, { useState, useEffect, useMemo, useRef, createContext, useContext } from 'react';
import { Icon, LockIcon } from './Icons';
import { StatusBadge, TypeBadge, RoleBadge, DesignationPill } from './Badges';

export const inputBase = 'w-full rounded-xl border border-white/[0.08] bg-white/[0.04] px-3.5 py-2.5 text-[14px] text-zinc-100 placeholder:text-zinc-600 outline-none transition focus:border-sky-400/60 focus:bg-white/[0.06] focus:ring-4 focus:ring-sky-500/10';
export const inputLocked = 'w-full rounded-xl border border-white/[0.05] bg-white/[0.02] px-3.5 py-2.5 text-[14px] text-zinc-400 outline-none cursor-not-allowed select-text';
export const btnPrimary = 'inline-flex items-center justify-center gap-2 rounded-full bg-white px-4 py-2 text-[13px] font-semibold text-black transition hover:bg-zinc-200 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40';
export const btnGhost = 'inline-flex items-center justify-center gap-2 rounded-full border border-white/[0.1] bg-white/[0.04] px-4 py-2 text-[13px] font-medium text-zinc-200 transition hover:bg-white/[0.09] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40';
export const btnDanger = 'inline-flex items-center justify-center gap-2 rounded-full border border-red-500/30 bg-red-500/10 px-4 py-2 text-[13px] font-medium text-red-300 transition hover:bg-red-500/20 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40';

export function Avatar({ member, name, size = 'h-6 w-6', text = 'text-[10px]' }) {
  const [failed, setFailed] = useState(false);
  const url = member && member.avatar_url;
  useEffect(() => {
    setFailed(false);
  }, [url]);
  const label = String((member && member.full_name) || name || '?').trim().slice(0, 1).toUpperCase() || '?';
  if (url && !failed) {
    return <img src={url} alt="" onError={() => setFailed(true)} className={`${size} shrink-0 rounded-full object-cover ring-1 ring-white/10`} />;
  }
  return <span className={`${size} ${text} flex shrink-0 items-center justify-center rounded-full bg-white/[0.1] font-semibold text-zinc-200 ring-1 ring-white/10`}>{label}</span>;
}

export function PersonName({ name, team, hideDesignation }) {
  if (!name) return <span className="text-zinc-600">—</span>;
  const m = (team || []).find((x) => x.full_name === name);
  const shown = (m && m.nickname) || name;

  if (hideDesignation) {
    return (
      <div className="flex items-center gap-1.5" title={name}>
        <Avatar member={m} name={name} size="h-5 w-5" />
        <span className="text-[11px] font-medium text-zinc-200">{shown}</span>
      </div>
    );
  }

  return (
    <span className="flex items-center gap-2">
      <Avatar member={m} name={name} />
      <span className="flex min-w-0 flex-col items-start gap-0.5">
        <span className="truncate text-zinc-200" title={name}>{shown}</span>
        {m && m.designation && !hideDesignation ? <DesignationPill designation={m.designation} /> : null}
      </span>
    </span>
  );
}

/* Round photos side by side, as many as `max` and then "+N". Example: 5 names, max 3 -> three photos and "+2". */
export function AvatarStack({ names, team, size = 'h-9 w-9', text = 'text-[13px]', max = 3 }) {
  const list = names || [];
  const shown = list.slice(0, max);
  const more = list.length - shown.length;
  return (
    <span className="inline-flex items-center" title={list.join(', ')}>
      {shown.map((n, i) => (
        <span key={n} className={i === 0 ? '' : '-ml-2'}>
          <Avatar member={(team || []).find((m) => m.full_name === n)} name={n} size={`${size} ring-2 ring-[#0b0b0d]`} text={text} />
        </span>
      ))}
      {more > 0 ? <span className={`${size} ${text} -ml-2 flex shrink-0 items-center justify-center rounded-full bg-white/[0.14] font-semibold text-zinc-100 ring-2 ring-[#0b0b0d]`}>+{more}</span> : null}
    </span>
  );
}

/* ONE Credit column: for each line a small role label and the people with their photo (once) and name.
   lines come from creditLines() in lib/credits.js. A required line without a name shows "Unassigned". */
export function CreditList({ lines, team, labelWidth = 'w-[84px]' }) {
  if (!lines || lines.length === 0) return <span className="text-zinc-600">—</span>;
  return (
    <div className="flex flex-col gap-1.5">
      {lines.map((l) => (
        <div key={l.label} className="flex items-start gap-2">
          <span className={`${labelWidth} shrink-0 pt-0.5 text-[10px] font-medium uppercase tracking-wider text-zinc-500`}>{l.label}</span>
          <div className="flex min-w-0 flex-col gap-1">
            {l.names.length === 0 ? (
              <span className="text-[11.5px] italic text-zinc-600">Unassigned</span>
            ) : (
              l.names.map((n) => <PersonName key={n} name={n} team={team} hideDesignation />)
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

export function Field({ label, locked = false, lockMessage, hint, children, className = '' }) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1.5 flex items-center justify-between text-[11px] font-medium uppercase tracking-wider text-zinc-500">
        <span className="flex items-center gap-1.5">
          {label}
          {locked ? <LockIcon message={lockMessage} /> : null}
        </span>
        {hint ? <span className="normal-case tracking-normal text-zinc-600">{hint}</span> : null}
      </span>
      {children}
    </label>
  );
}

export function SelectBox({ value, onChange, options, disabled = false, placeholder = 'Select…', className = '' }) {
  const list = useMemo(() => {
    const opts = options.map((o) => (typeof o === 'string' ? { value: o, label: o } : o));
    if (value && !opts.some((o) => o.value === value)) opts.unshift({ value, label: value });
    return opts;
  }, [options, value]);
  return (
    <div className={`relative ${className}`}>
      <select
        value={value || ''}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        className={`${disabled ? inputLocked : inputBase} appearance-none pr-9`}
      >
        <option value="" className="bg-panel">
          {placeholder}
        </option>
        {list.map((o) => (
          <option key={o.value} value={o.value} className="bg-panel">
            {o.label}
          </option>
        ))}
      </select>
      <Icon name="chevronDown" className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
    </div>
  );
}

export function BlurInput({ value, onCommit, disabled = false, placeholder, type = 'text', multiline = false, rows = 3, className, maxLength, list }) {
  const [draft, setDraft] = useState(value || '');
  const isFocusedRef = useRef(false);
  const dirtyRef = useRef(false);
  useEffect(() => {
    if (!isFocusedRef.current) setDraft(value || '');
  }, [value]);
  const commit = () => {
    isFocusedRef.current = false;
    if (dirtyRef.current) {
      dirtyRef.current = false;
      const nextVal = draft || '';
      if (nextVal !== (value || '')) onCommit(nextVal);
    } else {
      setDraft(value || '');
    }
  };
  const common = {
      value: draft,
      disabled,
      placeholder,
      maxLength,
      list,
    onFocus: () => {
      isFocusedRef.current = true;
    },
    onChange: (e) => {
      dirtyRef.current = true;
      setDraft(e.target.value);
    },
    onBlur: commit,
    className: className || (disabled ? inputLocked : inputBase),
  };
  if (multiline) return <textarea rows={rows} {...common} />;
  return (
    <input
      type={type}
      {...common}
      onKeyDown={(e) => {
        if (e.key === 'Enter') e.currentTarget.blur();
      }}
    />
  );
}

/* When true, a ModalShell draws itself as a normal panel inside the page (no overlay, no close button).
   The Setup page wraps the old pop-up forms in it. Children get false again, so a pop-up opened from inside stays a pop-up. */
export const ModalInlineContext = createContext(false);

export function ModalShell({ title, subtitle, onClose, children, footer, wide = false, full = false, drawer = false }) {
  const inline = useContext(ModalInlineContext);
  if (inline) {
    return (
      <ModalInlineContext.Provider value={false}>
        <div className="overflow-hidden rounded-2xl border border-white/[0.08] bg-panel/80">
          <div className="border-b border-white/[0.06] px-5 py-4">
            <h2 className="text-[16px] font-semibold tracking-tight text-white">{title}</h2>
            {subtitle ? <p className="mt-0.5 text-[12.5px] text-zinc-500">{subtitle}</p> : null}
          </div>
          <div className="px-5 py-5">{children}</div>
          {footer ? <div className="flex items-center justify-end gap-2 border-t border-white/[0.06] bg-black/20 px-5 py-4">{footer}</div> : null}
        </div>
      </ModalInlineContext.Provider>
    );
  }
  if (drawer) {
    /* A side drawer from the right, with the same look as the content drawer. */
    return (
      <div className="fixed inset-0 z-[60]">
        <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
        <aside className="absolute right-0 top-0 flex h-full w-full max-w-[580px] flex-col border-l border-white/[0.08] bg-black/60 shadow-2xl shadow-black backdrop-blur-xl lg:w-[94vw] lg:max-w-[1600px]">
          <header className="flex items-start justify-between gap-3 border-b border-white/[0.06] px-4 pb-3 pt-3 sm:px-5 lg:px-6">
            <div className="min-w-0">
              <h2 className="truncate text-[20px] font-black tracking-tight text-white lg:text-[22px]">{title}</h2>
              {subtitle ? <p className="mt-0.5 text-[12.5px] text-zinc-500">{subtitle}</p> : null}
            </div>
            <button
              type="button"
              onClick={onClose}
              className="drawer-close-btn flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-red-500/15 text-red-300 ring-1 ring-red-400/30 transition hover:bg-red-500 hover:text-white"
              aria-label="Close"
            >
              <Icon name="x" className="h-4 w-4" />
            </button>
          </header>
          <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-4 py-5 sm:px-5 lg:p-0">{children}</div>
          {footer ? <div className="flex items-center justify-end gap-2 border-t border-white/[0.06] bg-black/30 px-4 py-3 sm:px-5 lg:px-6">{footer}</div> : null}
        </aside>
      </div>
    );
  }
  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center sm:items-center sm:p-6">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
      <div
        className={`relative flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-3xl border border-white/[0.1] bg-panel/90 shadow-2xl shadow-black/60 backdrop-blur-2xl sm:rounded-3xl ${wide ? 'sm:max-w-3xl' : full ? 'sm:max-w-3xl lg:h-[92vh] lg:max-w-[1600px]' : 'sm:max-w-xl'}`}
      >
        <div className="flex items-start justify-between gap-4 border-b border-white/[0.06] px-6 py-5">
          <div>
            <h2 className="text-[17px] font-semibold tracking-tight text-white">{title}</h2>
            {subtitle ? <p className="mt-0.5 text-[13px] text-zinc-500">{subtitle}</p> : null}
          </div>
          <button onClick={onClose} className="rounded-full p-1.5 text-zinc-400 transition hover:bg-white/10 hover:text-white" aria-label="Close">
            <Icon name="x" className="h-5 w-5" />
          </button>
        </div>
        <div className={`flex-1 overflow-y-auto px-6 py-5 ${full ? 'lg:flex lg:flex-col lg:p-0' : ''}`}>{children}</div>
        {footer ? <div className="flex items-center justify-end gap-2 border-t border-white/[0.06] bg-black/30 px-6 py-4">{footer}</div> : null}
      </div>
    </div>
  );
}

export function ConfirmDialog({ title, message, confirmLabel = 'Confirm', cancelLabel = 'Cancel', danger = true, onConfirm, onCancel }) {
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onCancel();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onCancel]);

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4" role="alertdialog" aria-modal="true" aria-label={title}>
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onCancel} />
      <div className="relative w-full max-w-sm rounded-2xl border border-white/[0.1] bg-panel p-6 shadow-2xl shadow-black/60">
        <h2 className="text-[16px] font-semibold tracking-tight text-white">{title}</h2>
        <p className="mt-2 text-[13px] leading-relaxed text-zinc-400">{message}</p>
        <div className="mt-5 flex items-center justify-end gap-2">
          <button type="button" autoFocus className={btnGhost} onClick={onCancel}>{cancelLabel}</button>
          <button type="button" className={danger ? btnDanger : btnPrimary} onClick={onConfirm}>{confirmLabel}</button>
        </div>
      </div>
    </div>
  );
}

export function FullScreenCard({ title, children }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-black p-6">
      <div className="w-full max-w-md rounded-3xl border border-white/[0.08] bg-panel p-8 shadow-2xl shadow-black/60">
        <div className="mb-1 text-[11px] font-semibold uppercase tracking-[0.2em] text-sky-400">{APP_NAME}</div>
        <h1 className="mb-5 text-2xl font-semibold tracking-tight text-white">{title}</h1>
        {children}
      </div>
    </div>
  );
}

export function Toggle({ on, disabled, onChange }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      disabled={disabled}
      onClick={() => onChange(!on)}
      className={`relative h-6 w-10 shrink-0 rounded-full transition ${on ? 'bg-emerald-500' : 'bg-white/15'} ${disabled ? 'cursor-not-allowed opacity-50' : ''}`}
    >
      <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${on ? 'left-[18px]' : 'left-0.5'}`} />
    </button>
  );
}

export function ActionButtons({ actions, onRun, compact = false }) {
  if (compact) actions = actions.filter(a => a.id !== 'hold' && a.id !== 'drop' && a.id !== 'download_script');
  if (!actions.length) return <p className={compact ? 'text-[12px] text-zinc-600' : 'text-[13px] text-zinc-600'}>{compact ? '—' : 'No actions available for you at this stage.'}</p>;
  const size = compact ? ' !px-2.5 !py-1 !text-[11px]' : '';
  return (
    <div className={`flex flex-wrap ${compact ? 'gap-1.5' : 'gap-2'}`}>
      {actions.map((a) => {
        const cls = (a.tone === 'primary' ? btnPrimary : a.tone === 'danger' ? btnDanger : btnGhost) + size;
        const disabled = !a.allowed || !!a.blocked;
        return (
          <button
            key={a.id}
            className={cls}
            disabled={disabled}
            title={!a.allowed ? a.why : a.blocked}
            onClick={(e) => {
              e.stopPropagation();
              onRun(a);
            }}
          >
            {!a.allowed ? <Icon name="lock" className="h-3 w-3" /> : null}
            {a.label}
          </button>
        );
      })}
    </div>
  );
}

export function useNow(intervalMs = 30000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}

