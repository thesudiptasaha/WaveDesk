/* Content-type choice for the work reports (N219). Pure functions: no React, no DOM, no database.
   The Reports page lets the user pick which content types a report includes. A report is built from only the rows of the picked types.
   picked = [] means every type. */

export const TYPE_LABEL = { EXPLAINER: 'Explainer', PODCAST: 'Podcast', UNCUT: 'Uncut', 'VOX POP': 'Vox Pop', 'RECORDED LIVE': 'Recorded Live', SOT: 'SOT', SHOW: 'Show', PACKAGE: 'Package', LIVE: 'Live', 'NO TYPE': 'No type yet', OTHER: 'Other', 'PHOTO CARD': 'Photo Card' };

/* The type key of a row. Examples: ({content_type:'SOT'}) -> 'SOT'; ({content_type:' '}) -> 'OTHER'; ({}) -> 'OTHER' */
export const rowTypeKey = (r) => String((r && r.content_type) || '').trim() || 'OTHER';

/* "Explainer" for 'EXPLAINER'; unknown keys are shown as they are. */
export const typeLabel = (key) => TYPE_LABEL[key] || key;

/* The types found in the rows with their counts, most rows first.
   Example: rows of SOT, SOT, PACKAGE -> [{ key:'SOT', label:'SOT', count:2 }, { key:'PACKAGE', label:'Package', count:1 }] */
export function reportTypesIn(rows) {
  const map = new Map();
  (rows || []).forEach((r) => {
    const k = rowTypeKey(r);
    map.set(k, (map.get(k) || 0) + 1);
  });
  return [...map.entries()]
    .map(([key, count]) => ({ key, label: typeLabel(key), count }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
}

/* Only the rows of the picked types (nothing picked = all rows).
   Examples: ([SOT row, PACKAGE row], ['PACKAGE']) -> [PACKAGE row]; ([..], []) -> all */
export function filterByTypes(rows, picked) {
  const list = rows || [];
  if (!picked || picked.length === 0) return list;
  return list.filter((r) => picked.includes(rowTypeKey(r)));
}

/* Text for the report header, or '' when every type is included.
   Examples: (['PACKAGE','SOT']) -> 'Package, SOT'; ([]) -> '' */
export function typesText(picked) {
  if (!picked || picked.length === 0) return '';
  return picked.map(typeLabel).sort((a, b) => a.localeCompare(b)).join(', ');
}
