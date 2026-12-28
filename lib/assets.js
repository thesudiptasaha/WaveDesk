/* Digital Asset Directory (N214). Pure logic, no database calls (the database calls are in services/assetService.js).
   An asset: { id, title, category, location, note }. */

import { ASSET_CATEGORIES } from '../utils/constants.js';

/* Examples: 'graphics' -> 'Graphics assets'; 'nope' -> 'Other'; '' -> 'Other' */
export function assetCategoryLabel(value) {
  const c = ASSET_CATEGORIES.find((x) => x.value === value);
  return c ? c.label : 'Other';
}

/* True when the place is a web link (it gets an Open button), false for a folder path.
   Examples: 'https://drive.google.com/x' -> true; 'D:\\Graphics' -> false; '\\\\NAS\\archive' -> false */
export function isLinkLocation(location) {
  return /^https?:\/\//i.test(String(location || '').trim());
}

/* Filter by category and search text, then sort by category order and title.
   Examples: category 'graphics' keeps only graphics; search 'nas' finds an asset whose place has "NAS"; no filter keeps all */
export function filterAssets(list, { search = '', category = 'all' } = {}) {
  const q = String(search || '').trim().toLowerCase();
  const order = (v) => {
    const i = ASSET_CATEGORIES.findIndex((c) => c.value === v);
    return i < 0 ? ASSET_CATEGORIES.length : i;
  };
  return (list || [])
    .filter((a) => category === 'all' || a.category === category)
    .filter((a) => {
      if (!q) return true;
      return [a.title, a.location, a.note, assetCategoryLabel(a.category)].some((v) => String(v || '').toLowerCase().includes(q));
    })
    .sort((a, b) => order(a.category) - order(b.category) || String(a.title || '').localeCompare(String(b.title || '')));
}

/* Check the form before saving. Returns an error text, or '' when it is fine.
   Examples: { title: '', location: 'x' } -> 'Write a title'; { title: 'Logos', location: ' ' } -> 'Write the folder path or the link'; good -> '' */
export function assetError(form) {
  const title = String((form && form.title) || '').trim();
  const location = String((form && form.location) || '').trim();
  if (!title) return 'Write a title';
  if (title.length > 150) return 'The title can be 150 characters at most';
  if (!location) return 'Write the folder path or the link';
  if (location.length > 1000) return 'The place can be 1000 characters at most';
  if (String((form && form.note) || '').length > 2000) return 'The note can be 2000 characters at most';
  return '';
}
