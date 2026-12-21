/* Setup page logic (N191). Pure functions: no React, no DOM, no database.
   The Setup page holds everything that is set up once and changed rarely: channels, photo card templates, shows, platforms,
   sponsors, team and external people. Each tab keeps its old permission rule. */

export const SETUP_TAB_KEYS = ['channels', 'templates', 'shows', 'platforms', 'sponsors', 'team', 'external'];

/* The tabs a member may see, in order.
   Owner/Manager see all (Shows only when the podcast feature is on).
   Others see only what they could open before: Shows (canManagePodcasts), Templates (canManagePhotoTemplates), External people (canManageExternals).
   Examples: manager, podcasts on -> all 7; manager, podcasts off -> 6 (no 'shows');
   member with only photo-template permission -> ['templates']; plain member -> []. */
export function setupTabsFor({ isAdmin, canPodcasts, canTemplates, canExternals, podcastsEnabled }) {
  return SETUP_TAB_KEYS.filter((k) => {
    if (k === 'shows') return !!podcastsEnabled && (!!isAdmin || !!canPodcasts);
    if (isAdmin) return true;
    if (k === 'templates') return !!canTemplates;
    if (k === 'external') return !!canExternals;
    return false;
  });
}

/* The tab to show: the asked one when allowed, otherwise the first allowed one, otherwise ''.
   Examples: ('team', ['channels','team']) -> 'team'; ('shows', ['channels']) -> 'channels'; ('x', []) -> '' */
export function currentSetupTab(tab, tabs) {
  if (tabs.includes(tab)) return tab;
  return tabs[0] || '';
}
