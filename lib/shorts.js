/* Short clips of a content (N216). Pure functions: no React, no DOM, no database.
   A short lives in contents.shorts (jsonb list). Fields: { id, n, title, caption (= description), on_video_text, platforms[],
   links { platformId: url }, url (old single link, still read), publish_at, published }.
   Editors write title, description and on-video text in Post-Production; the Publisher adds one link per platform in Publish. */

/* A new short from the editor's form. Examples: ({title:' Goal ', description:'Best goal', onVideoText:'GOAL!'}, 3, 'x1') ->
   { id:'x1', n:3, title:'Goal', caption:'Best goal', on_video_text:'GOAL!', thumb_text:'GOAL!', platforms:[], links:{}, url:'', publish_at:null, published:false } */
export function makeShort({ title, description, onVideoText }, n, id, platforms = []) {
  const t = (title || '').trim();
  const d = (description || '').trim();
  const v = (onVideoText || '').trim();
  return { id, n, title: t, caption: d, on_video_text: v, thumb_text: v, platforms, links: {}, url: '', publish_at: null, published: false };
}

/* Why a new short cannot be added, or ''. Example: ({title:' '}) -> 'Write a title for the short' */
export function shortError({ title }) {
  return (title || '').trim() ? '' : 'Write a title for the short';
}

/* The platforms a short is meant for: its own list, else the old single platform, else [].
   Examples: {platforms:['youtube']} -> ['youtube']; {platform:'facebook'} -> ['facebook']; {} -> [] */
export function shortPlatformIds(s) {
  if (s && Array.isArray(s.platforms) && s.platforms.length > 0) return s.platforms;
  if (s && s.platform) return [s.platform];
  return [];
}

/* Links of a short as [{ platform, url }], links map first, the old single url under its platform.
   Examples: {links:{youtube:'https://y', facebook:''}} -> [{platform:'youtube',url:'https://y'}];
   {url:'https://old', platform:'facebook'} -> [{platform:'facebook',url:'https://old'}]; {} -> [] */
export function shortLinks(s) {
  if (!s) return [];
  const out = Object.entries(s.links || {})
    .map(([platform, url]) => ({ platform, url: (url || '').trim() }))
    .filter((x) => x.url);
  const old = (s.url || '').trim();
  if (old && !out.some((x) => x.url === old)) out.push({ platform: s.platform || shortPlatformIds(s)[0] || '', url: old });
  return out;
}

export const shortHasLink = (s) => shortLinks(s).length > 0;

/* The same short with one platform's link set (empty text removes it). Example: setShortLink({links:{}}, 'youtube', ' https://y ') -> {links:{youtube:'https://y'}} */
export function setShortLink(s, platform, url) {
  const links = { ...(s.links || {}) };
  const clean = (url || '').trim();
  if (clean) links[platform] = clean; else delete links[platform];
  return { ...s, links };
}

/* Text for the Rundown line of a short: its title once a link is set, otherwise the plain note.
   Examples: ({title:'Goal of the day', links:{youtube:'https://y'}}, 2, 3) -> 'Goal of the day';
   ({title:'Goal'}, 2, 3) -> 'Short clip 2 of 3, cut from the main video' */
export function shortRundownText(s, n, total) {
  if (shortHasLink(s) && (s.title || '').trim()) return s.title.trim();
  return `Short clip ${n} of ${total}, cut from the main video`;
}
