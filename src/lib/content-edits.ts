/**
 * Admins' edits to site content (site_content table), held in memory. Pure: no React Native, no Supabase, so
 * server code (api/) can use the modules that read it. The app fills it from site-content.ts; the Explore
 * index job (api/explore-index.ts) fills it from the database before it works anything out.
 */
export type ContentKind = 'lounge' | 'place-booking' | 'area' | 'place' | 'city' | 'guide' | 'setting';
export type ContentEdits = Record<string, Record<string, unknown>>;
export type AllContentEdits = Partial<Record<ContentKind, ContentEdits>>;

let edits: AllContentEdits = {};

/** The current edits of one kind, keyed by the thing's id. */
export const contentEdits = (kind: ContentKind): ContentEdits => edits[kind] ?? {};

/** Every kind's edits. */
export const allContentEdits = (): AllContentEdits => edits;

/** Replaces the edits held in memory (site-content.ts and server jobs). */
export function setContentEdits(next: AllContentEdits) {
  edits = next;
}

/** site_content rows → edits by kind. */
export function editsFromRows(rows: { kind: ContentKind; key: string; data: Record<string, unknown> }[]): AllContentEdits {
  const next: AllContentEdits = {};
  for (const r of rows) (next[r.kind] ??= {})[r.key] = r.data;
  return next;
}
