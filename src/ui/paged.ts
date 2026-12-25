import type { PanelRow } from './Panel';

/** Rows of a list shown at once. */
const PAGE = 11;

/** A long list, a page at a time. */
export function paged(rows: PanelRow[], page: number, go: (page: number) => void): PanelRow[] {
  if (rows.length <= PAGE) return rows;
  const pages = Math.ceil(rows.length / PAGE);
  return [...rows.slice(page * PAGE, (page + 1) * PAGE),
    { label: `MORE (${page + 1}/${pages})`, act: () => go((page + 1) % pages) }];
}
