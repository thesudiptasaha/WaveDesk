/* Setup page logic (N191). Pure functions: no React, no DOM, no database.
   The Setup page holds everything that is set up once and changed rarely: channels, photo card templates, shows, platforms,
   sponsors and team (external staff are added inside Team & permissions). Each tab keeps its old permission rule. */

export const SETUP_TAB_KEYS = ['channels', 'templates', 'shows', 'platforms', 'locations', 'sponsors', 'team'];

/* The tabs a member may see, in order.
   Owner/Manager see all (Shows only when the podcast feature is on).
   Others see only what they could open before: Shows (canManagePodcasts), Templates (canManagePhotoTemplates).
   Examples: manager, podcasts on -> all 7; manager, podcasts off -> 6 (no 'shows');
   member with only photo-template permission -> ['templates']; plain member -> []. */
export function setupTabsFor({ isAdmin, canPodcasts, canTemplates, podcastsEnabled }) {
  return SETUP_TAB_KEYS.filter((k) => {
    if (k === 'shows') return !!podcastsEnabled && (!!isAdmin || !!canPodcasts);
    if (isAdmin) return true;
    if (k === 'templates') return !!canTemplates;
    return false;
  });
}

/* The tab to show: the asked one when allowed, otherwise the first allowed one, otherwise ''.
   Examples: ('team', ['channels','team']) -> 'team'; ('shows', ['channels']) -> 'channels'; ('x', []) -> '' */
export function currentSetupTab(tab, tabs) {
  if (tabs.includes(tab)) return tab;
  return tabs[0] || '';
}
