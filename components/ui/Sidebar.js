'use client';
import React from 'react';
import { Icon } from './Icons';
import { Avatar } from './Shared';

/* Left sidebar. Desktop (lg and up): a floating rounded card, either open (icons and labels) or a slim icon rail.
   Smaller screens: hidden, and opened as a slide-in drawer from the header button. */
function NavItem({ item, collapsed, onPick }) {
  const active = !!item.active;
  return (
    <button
      type="button"
      onClick={() => onPick(item)}
      title={collapsed ? item.label : undefined}
      aria-label={item.label}
      aria-current={active ? 'page' : undefined}
      className={`group flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-[13px] transition ${
        active ? 'bg-white/[0.1] font-semibold text-white' : 'text-zinc-300 hover:bg-white/[0.06] hover:text-white'
      } ${collapsed ? 'justify-center px-0' : ''}`}
    >
      <Icon name={item.icon} className="h-[18px] w-[18px] shrink-0" />
      {collapsed ? null : <span className="min-w-0 flex-1 truncate">{item.label}</span>}
      {!collapsed && active ? <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" /> : null}
    </button>
  );
}

function SidebarBody({ collapsed, groups, footerItems, user, userSubtitle, onPick, onOpenProfile, orgName, onToggleCollapse, showCollapseButton, onClose, onHome }) {
  return (
    <div className="flex h-full flex-col">
      <div className={`flex items-center gap-2 px-3 pt-3 pb-2 ${collapsed ? 'flex-col' : ''}`}>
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

      <nav className="min-h-0 flex-1 space-y-3 overflow-y-auto px-2 pb-2 pt-1" aria-label="Main">
        {groups.map((g) => (
          <div key={g.title}>
            {collapsed ? (
              <div className="mx-3 mb-1 mt-1 border-t border-white/[0.06]" />
            ) : (
              <div className="px-3 pb-1 pt-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">{g.title}</div>
            )}
            <div className="space-y-0.5">
              {g.items.map((it) => (
                <NavItem key={g.title + it.label} item={it} collapsed={collapsed} onPick={onPick} />
              ))}
            </div>
          </div>
        ))}
      </nav>

      <div className="space-y-0.5 border-t border-white/[0.06] px-2 py-2">
        {footerItems.map((it) => (
          <NavItem key={it.label} item={it} collapsed={collapsed} onPick={onPick} />
        ))}
      </div>

      {user ? (
        <button
          type="button"
          onClick={onOpenProfile}
          className={`m-2 mt-0 flex items-center gap-2.5 rounded-xl bg-white/[0.04] p-2 text-left transition hover:bg-white/[0.08] ${collapsed ? 'justify-center' : ''}`}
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

export function Sidebar({ mode, onToggleMode, mobileOpen, onCloseMobile, groups, footerItems, user, userSubtitle, onOpenProfile, orgName, onHome }) {
  const pick = (item) => {
    if (onCloseMobile) onCloseMobile();
    item.onClick();
  };
  const common = { groups, footerItems, user, userSubtitle, onPick: pick, orgName, onHome: () => { onCloseMobile(); onHome(); }, onOpenProfile: () => { onCloseMobile(); onOpenProfile(); } };
  return (
    <>
      <aside
        className="fixed bottom-3 left-3 top-3 z-30 hidden rounded-2xl border border-white/[0.08] bg-panel shadow-xl shadow-black/30 lg:block"
        style={{ width: mode === 'open' ? 248 : 64 }}
        aria-label="Sidebar"
      >
        <SidebarBody {...common} collapsed={mode !== 'open'} showCollapseButton onToggleCollapse={onToggleMode} onClose={onCloseMobile} />
      </aside>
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
