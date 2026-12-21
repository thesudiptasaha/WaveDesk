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

/* The order follows one rule: daily work first (Rundown, Production), then the people and things the crew works with,
   then set-up, then reports. Several related items share one expandable button. */
export const SIDEBAR_GROUPS = [
  { key: 'cards', label: 'Photo Cards', icon: 'board' },
  { key: 'people', label: 'People', icon: 'users' },
  { key: 'setup', label: 'Setup', icon: 'plus' },
  { key: 'reports', label: 'Reports', icon: 'chart' },
];

export const SIDEBAR_GROUP_OF_LABEL = {
  'Photo Card Desk': 'cards',
  'Photo Card Templates': 'cards',
  Directory: 'people',
  'Team & permissions': 'people',
  'External people': 'people',
  'Add channel': 'setup',
  'Add publish platform': 'setup',
  Advertisers: 'setup',
  Podcasts: 'setup',
  'Bulk schedule entry': 'setup',
  KPI: 'reports',
  'Employee Report': 'reports',
  'Work Report': 'reports',
  'Production Report': 'reports',
  'Rundown Export': 'reports',
  'Database Backup': 'reports',
};

/* Returns a list of entries: { type: 'item', ...item } or { type: 'group', key, label, icon, items }.
   Home items come first. A group with only one item (for example a person who can see only the Photo Card Desk)
   becomes a plain item. Labels not listed above go to Setup.
   Example: homeItems [Rundown], menu items [Add channel, Advertisers, KPI]
   -> [Rundown, group Setup (2 items), item KPI] */
export function buildSidebarEntries({ homeItems, menuSections, extraItems }) {
  const homeLabels = new Set((homeItems || []).map((i) => i.label));
  const buckets = {};
  SIDEBAR_GROUPS.forEach((g) => {
    buckets[g.key] = [];
  });
  const all = [];
  (menuSections || []).forEach((s) => (s.items || []).forEach((i) => all.push(i)));
  (extraItems || []).forEach((i) => all.push(i));
  all.forEach((i) => {
    if (homeLabels.has(i.label)) return;
    const key = SIDEBAR_GROUP_OF_LABEL[i.label] || 'setup';
    buckets[key].push(i);
  });
  const entries = (homeItems || []).map((i) => ({ type: 'item', ...i }));
  SIDEBAR_GROUPS.forEach((g) => {
    const items = buckets[g.key];
    if (items.length === 0) return;
    if (items.length === 1) entries.push({ type: 'item', ...items[0] });
    else entries.push({ type: 'group', key: g.key, label: g.label, icon: g.icon, items });
  });
  return entries;
}
