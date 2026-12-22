'use client';
import React, { useState, useEffect, useRef } from 'react';
import { Icon } from './Icons';
import { Avatar } from './Shared';

/* Left sidebar. Desktop (lg and up): a floating rounded card, either open (icons and labels) or a slim icon rail.
   Smaller screens: hidden, and opened as a slide-in drawer from the header button.
   Entries are plain buttons or groups. A group is one button that expands in place (open sidebar and drawer)
   or opens a small flyout beside the rail. */
const rowCls = (active, collapsed) =>
  `group relative flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-[13px] transition ${
    active ? 'bg-white/[0.1] font-semibold text-white' : 'text-zinc-300 hover:bg-white/[0.06] hover:text-white'
  } ${collapsed ? 'justify-center px-0' : ''}`;

function NavItem({ item, collapsed, onPick, sub }) {
  const active = !!item.active;
  return (
    <button
      type="button"
      onClick={() => onPick(item)}
      title={collapsed ? item.label : undefined}
      aria-label={item.label}
      aria-current={active ? 'page' : undefined}
      className={`${rowCls(active, collapsed)} ${sub ? '!py-1.5 !pl-10 !text-[12.5px]' : ''}`}
    >
      {sub ? null : <Icon name={item.icon} className="h-[18px] w-[18px] shrink-0" />}
      {collapsed ? null : <span className="min-w-0 flex-1 truncate">{item.label}</span>}
      {!collapsed && active ? <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" /> : null}
      {item.badge > 0 ? (
        <span
          className={`flex h-4 min-w-[16px] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white ${collapsed ? 'absolute right-1 top-0.5' : ''}`}
          aria-label={`${item.badge} unread`}
        >
          {item.badge}
        </span>
      ) : null}
    </button>
  );
}

function NavGroup({ entry, collapsed, onPick, flyout, setFlyout, expanded, toggleExpanded, openUp }) {
  const btnRef = useRef(null);
  const isOpen = collapsed ? flyout && flyout.key === entry.key : expanded;
  const click = () => {
    if (!collapsed) {
      toggleExpanded(entry.key);
      return;
    }
    if (flyout && flyout.key === entry.key) {
      setFlyout(null);
      return;
    }
    const r = btnRef.current ? btnRef.current.getBoundingClientRect() : { top: 80, left: 70, bottom: 120 };
    setFlyout({ key: entry.key, entry, top: r.top, bottom: r.bottom, left: r.right + 10, openUp });
  };
  return (
    <div>
      <button
        ref={btnRef}
        type="button"
        onClick={click}
        title={collapsed ? entry.label : undefined}
        aria-label={entry.label}
        aria-expanded={!!isOpen}
        className={rowCls(false, collapsed)}
      >
        <Icon name={entry.icon} className="h-[18px] w-[18px] shrink-0" />
        {collapsed ? null : <span className="min-w-0 flex-1 truncate">{entry.label}</span>}
        {collapsed ? null : <Icon name={isOpen ? 'chevronDown' : 'chevronRight'} className="h-3.5 w-3.5 shrink-0 text-zinc-500" />}
      </button>
      {!collapsed && isOpen ? (
        <div className="mt-0.5 space-y-0.5">
          {entry.items.map((it) => (
            <NavItem key={it.label} item={it} collapsed={false} onPick={onPick} sub />
          ))}
        </div>
      ) : null}
    </div>
  );
}

function Entries({ entries, collapsed, onPick, flyout, setFlyout, expanded, toggleExpanded, openUp }) {
  return entries.map((e) =>
    e.type === 'group' ? (
      <NavGroup key={e.key} entry={e} collapsed={collapsed} onPick={onPick} flyout={flyout} setFlyout={setFlyout} expanded={!!expanded[e.key]} toggleExpanded={toggleExpanded} openUp={openUp} />
    ) : (
      <NavItem key={e.label} item={e} collapsed={collapsed} onPick={onPick} />
    )
  );
}

function SidebarBody({ collapsed, entries, footerEntries, user, userSubtitle, onPick, onOpenProfile, orgName, onToggleCollapse, showCollapseButton, onClose, onHome, flyout, setFlyout }) {
  const [expanded, setExpanded] = useState({});
  const toggleExpanded = (key) => setExpanded((p) => ({ ...p, [key]: !p[key] }));
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className={`flex shrink-0 items-center gap-2 px-3 pt-3 pb-2 ${collapsed ? 'flex-col' : ''}`}>
        <button type="button" onClick={onHome} className="flex min-w-0 flex-1 items-center gap-2.5 text-left" title="WaveDesk home">
          <img src="/icon.svg" alt="WaveDesk" className="h-9 w-9 shrink-0 rounded-xl" />
          {collapsed ? null : (
            <span className="min-w-0 leading-tight">
              <span className="block truncate text-[14px] font-semibold tracking-tight text-white">WaveDesk</span>
              <span className="block truncate text-[11px] text-zinc-500">{orgName || ''}</span>
            </span>
          )}
        </button>
        {showCollapseButton ? (
          <button
            type="button"
            onClick={onToggleCollapse}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-zinc-400 transition hover:bg-white/[0.08] hover:text-white"
            title={collapsed ? 'Expand menu' : 'Collapse menu'}
            aria-label={collapsed ? 'Expand menu' : 'Collapse menu'}
          >
            <Icon name={collapsed ? 'chevronRight' : 'chevronLeft'} />
          </button>
        ) : (
          <button type="button" onClick={onClose} className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-zinc-400 hover:bg-white/[0.08] hover:text-white" aria-label="Close menu">
            <Icon name="x" />
          </button>
        )}
      </div>

      <nav className="min-h-0 flex-1 space-y-0.5 overflow-y-auto px-2 pb-2 pt-2" aria-label="Main">
        <Entries entries={entries} collapsed={collapsed} onPick={onPick} flyout={flyout} setFlyout={setFlyout} expanded={expanded} toggleExpanded={toggleExpanded} openUp={false} />
      </nav>

      <div className="shrink-0 space-y-0.5 border-t border-white/[0.06] px-2 py-2">
        <Entries entries={footerEntries} collapsed={collapsed} onPick={onPick} flyout={flyout} setFlyout={setFlyout} expanded={expanded} toggleExpanded={toggleExpanded} openUp />
      </div>

      {user ? (
        <button
          type="button"
          onClick={onOpenProfile}
          className={`m-2 mt-0 flex shrink-0 items-center gap-2.5 rounded-xl bg-white/[0.04] p-2 text-left transition hover:bg-white/[0.08] ${collapsed ? 'justify-center' : ''}`}
          title="My profile"
        >
          <Avatar member={user} size="h-8 w-8" text="text-[12px]" />
          {collapsed ? null : (
            <span className="min-w-0 leading-tight">
              <span className="block truncate text-[13px] font-medium text-white">{user.nickname || user.full_name}</span>
              <span className="block truncate text-[11px] text-zinc-500">{userSubtitle}</span>
            </span>
          )}
        </button>
      ) : null}
    </div>
  );
}

export function Sidebar({ mode, onToggleMode, mobileOpen, onCloseMobile, entries, footerEntries, user, userSubtitle, onOpenProfile, orgName, onHome }) {
  const [flyout, setFlyout] = useState(null);
  const flyRef = useRef(null);

  useEffect(() => {
    if (!flyout) return undefined;
    const onDown = (e) => {
      if (flyRef.current && flyRef.current.contains(e.target)) return;
      if (e.target.closest && e.target.closest('[aria-expanded]')) return;
      setFlyout(null);
    };
    const onKey = (e) => {
      if (e.key === 'Escape') setFlyout(null);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [flyout]);

  useEffect(() => {
    if (mode === 'open') setFlyout(null);
  }, [mode]);

  const pick = (item) => {
    setFlyout(null);
    if (onCloseMobile) onCloseMobile();
    item.onClick();
  };
  const common = {
    entries,
    footerEntries,
    user,
    userSubtitle,
    onPick: pick,
    orgName,
    flyout,
    setFlyout,
    onHome: () => {
      onCloseMobile();
      onHome();
    },
    onOpenProfile: () => {
      onCloseMobile();
      onOpenProfile();
    },
  };
  return (
    <>
      <aside
        className="fixed bottom-3 left-3 top-3 z-[35] hidden overflow-hidden rounded-2xl border border-white/[0.08] bg-panel shadow-xl shadow-black/30 lg:block"
        style={{ width: mode === 'open' ? 248 : 64 }}
        aria-label="Sidebar"
      >
        <SidebarBody {...common} collapsed={mode !== 'open'} showCollapseButton onToggleCollapse={onToggleMode} onClose={onCloseMobile} />
      </aside>
      {flyout ? (
        <div
          ref={flyRef}
          className="fixed z-40 hidden w-56 rounded-2xl border border-white/[0.1] bg-panel p-1.5 shadow-2xl shadow-black/40 lg:block"
          style={flyout.openUp ? { left: flyout.left, bottom: Math.max(12, window.innerHeight - flyout.bottom) } : { left: flyout.left, top: flyout.top }}
        >
          <div className="px-3 pb-1 pt-1.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">{flyout.entry.label}</div>
          {flyout.entry.items.map((it) => (
            <NavItem key={it.label} item={{ ...it, icon: it.icon }} collapsed={false} onPick={pick} />
          ))}
        </div>
      ) : null}
      {mobileOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true">
          <button type="button" className="absolute inset-0 bg-black/60" onClick={onCloseMobile} aria-label="Close menu" />
          <aside className="absolute bottom-2 left-2 top-2 w-[270px] max-w-[85vw] rounded-2xl border border-white/[0.1] bg-panel shadow-2xl">
            <SidebarBody {...common} collapsed={false} showCollapseButton={false} onToggleCollapse={onToggleMode} onClose={onCloseMobile} />
          </aside>
        </div>
      ) : null}
    </>
  );
}
