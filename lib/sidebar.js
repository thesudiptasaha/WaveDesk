/* Pure logic for the left sidebar (no React, no DOM).
   buildSidebarGroups turns the existing menu sections into sidebar groups.
   Example: sections [{ title: 'Manage', items: [{ label: 'Production' }, { label: 'Add channel' }] }]
   with hasProductionPage true -> the 'Manage' group no longer lists 'Production' (it is under Home). */

export const SIDEBAR_STORAGE_KEY = 'nw-sidebar';
export const SIDEBAR_WIDE_BREAKPOINT = 1536;

/* Saved choice wins; otherwise open on wide screens and a slim icon rail on smaller ones.
   resolveSidebarMode(null, 1920) -> 'open'; resolveSidebarMode(null, 1366) -> 'rail'; resolveSidebarMode('open', 1366) -> 'open' */
export function resolveSidebarMode(saved, viewportWidth) {
  if (saved === 'open' || saved === 'rail') return saved;
  return viewportWidth >= SIDEBAR_WIDE_BREAKPOINT ? 'open' : 'rail';
}

/* Width in pixels the page content must leave free on the left (sidebar width plus its margins). */
export function sidebarReservedWidth(mode) {
  return mode === 'open' ? 272 : 88;
}

export function buildSidebarGroups({ homeItems, menuSections, peopleItems }) {
  const groups = [];
  if (homeItems && homeItems.length > 0) groups.push({ title: 'Home', items: homeItems });
  const homeLabels = new Set((homeItems || []).map((i) => i.label));
  (menuSections || []).forEach((s) => {
    const items = (s.items || []).filter((i) => !homeLabels.has(i.label));
    if (items.length > 0) groups.push({ title: s.title, items });
  });
  if (peopleItems && peopleItems.length > 0) groups.push({ title: 'People', items: peopleItems });
  return groups;
}
