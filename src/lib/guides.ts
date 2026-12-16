/**
 * Long-form guides to cities and neighbourhoods: the built-in ones (guides-data.ts) with admins'
 * rewrites and new guides on top (site_content kind 'guide', same key). A guide's body is a tiny
 * Markdown, parsed here into sections, paragraphs, list lines and [[mentions]].
 */
import { COUNTRY_GUIDE_SEEDS } from './country-guides-data';
import { GUIDE_SEEDS, type GuideSeed } from './guides-data';
import { contentEdits, useContentVersion } from './site-content';

export type Guide = GuideSeed & { key: string; title: string; edited: boolean };

/** "san diego" for a city's guide, "san diego|little-italy" for a neighbourhood's ("country:JP" for a country: countryGuideKey). */
export const guideKey = (cityKey: string, areaKey?: string) => (areaKey ? `${cityKey}|${areaKey}` : cityKey);

/** What an admin can change about a guide (stored whole, as the guide is one piece of writing). */
export type GuideEdit = { title?: string; dek?: string; body?: string; updated?: string; hidden?: boolean };

/** The guide for a city or area, if it has one (and an admin hasn't hidden it). */
export function guideFor(key: string, name: string, opts: { includeHidden?: boolean } = {}): (Guide & { hidden: boolean }) | null {
  const seed = GUIDE_SEEDS[key] ?? COUNTRY_GUIDE_SEEDS[key];
  const edit = contentEdits('guide')[key] as GuideEdit | undefined;
  const dek = edit?.dek ?? seed?.dek;
  const body = edit?.body ?? seed?.body;
  if (!dek || !body?.trim()) return null;
  const hidden = !!edit?.hidden;
  if (hidden && !opts.includeHidden) return null;
  return {
    key,
    title: edit?.title || seed?.title || `${name} travel guide`,
    dek,
    body,
    updated: edit?.updated ?? seed?.updated ?? '',
    edited: !!edit,
    hidden,
  };
}

/** Same as guideFor, refreshed when admins change site content. */
export function useGuide(key: string | undefined, name: string, opts: { includeHidden?: boolean } = {}) {
  useContentVersion();
  return key ? guideFor(key, name, opts) : null;
}

export type Span = { text: string; bold?: boolean; mention?: string };
export type Block = { kind: 'p' | 'li'; spans: Span[] };
export type GuideSection = { heading: string; id: string; blocks: Block[]; mentions: string[] };

/** Splits a guide body into sections ("## Heading"), paragraphs and list lines. */
export function parseGuide(body: string): GuideSection[] {
  const sections: GuideSection[] = [];
  let current: GuideSection | null = null;
  let para: string[] = [];
  const start = (heading: string) => {
    current = { heading, id: anchor(heading), blocks: [], mentions: [] };
    sections.push(current);
  };
  const push = (kind: Block['kind'], text: string) => {
    if (!text.trim()) return;
    if (!current) start('');
    const spans = parseSpans(text.trim());
    current!.blocks.push({ kind, spans });
    for (const s of spans) if (s.mention && !current!.mentions.includes(s.mention)) current!.mentions.push(s.mention);
  };
  const flush = () => {
    push('p', para.join(' '));
    para = [];
  };
  for (const raw of body.replace(/\r\n/g, '\n').split('\n')) {
    const line = raw.trim();
    if (line.startsWith('## ')) {
      flush();
      start(line.slice(3).trim());
    } else if (/^[-*] /.test(line)) {
      flush();
      push('li', line.slice(2));
    } else if (!line) {
      flush();
    } else {
      para.push(line);
    }
  }
  flush();
  return sections.filter((s) => s.heading || s.blocks.length);
}

/** "**bold**" and "[[Name]]" / "[[Name|shown text]]" inside a line. */
export function parseSpans(text: string): Span[] {
  const out: Span[] = [];
  const re = /\*\*(.+?)\*\*|\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g;
  let last = 0;
  let m: RegExpExecArray | null;
  // Bold may wrap a mention ("**[[Little Italy]]**"), so bold text is parsed again for mentions.
  while ((m = re.exec(text))) {
    if (m.index > last) out.push({ text: text.slice(last, m.index) });
    if (m[1] !== undefined) out.push(...parseSpans(m[1]).map((s) => ({ ...s, bold: true })));
    else out.push({ text: (m[3] ?? m[2]).trim(), mention: m[2].trim() });
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push({ text: text.slice(last) });
  return out;
}

/** A guide body without its "## At a glance" facts (they aren't part of the article's text). */
const withoutGlance = (body: string) => body.replace(/^## At a glance[^\n]*\n[\s\S]*?(?=^## |(?![\s\S]))/im, '');

/** Plain text of a guide (for word counts and page descriptions). */
export const plainText = (body: string) =>
  withoutGlance(body)
    .replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_, a: string, b?: string) => b ?? a)
    .replace(/\*\*/g, '')
    .replace(/^## /gm, '');

/** About how long the guide takes to read, at 230 words a minute. */
export const readingMinutes = (body: string) => Math.max(1, Math.round(plainText(body).split(/\s+/).filter(Boolean).length / 230));

/** "Updated December 2026". */
export function updatedLabel(updated: string): string {
  const [y, m] = updated.split('-').map(Number);
  if (!y || !m) return '';
  return `Updated ${new Date(Date.UTC(y, m - 1, 1)).toLocaleString('en', { month: 'long', timeZone: 'UTC' })} ${y}`;
}

const anchor = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
