/// <reference types="node" />
/**
 * Reads what a shared link says, for importing trip ideas from it (api/link-read.ts). Files starting with _
 * aren't routes.
 *
 * - TikTok: the official oEmbed (the caption and creator), plus the page's link preview and tagged location
 *   when TikTok serves them.
 * - Instagram: the post's public embed (the caption), plus the link preview tags. Instagram often wants a
 *   login, so this can come back with nothing; the app then asks for a screenshot instead.
 * - YouTube: oEmbed (title, channel), the description, and English captions when YouTube serves them.
 * - Google Maps: a saved list's places (Google's own list data), or the name of a single shared place.
 * - Anything else (blog posts, articles): the page's link preview and its main text.
 *
 * Only public http(s) addresses are fetched (no private or internal hosts, checked on every redirect), with
 * a short timeout and a size cap. Nothing here is stored.
 */
import { lookup } from 'node:dns/promises';
import { isIP } from 'node:net';

export type LinkKind = 'tiktok' | 'instagram' | 'youtube' | 'maps' | 'web';

export type LinkSource = {
  kind: LinkKind;
  /** The link as fetched (tracking bits removed, short links followed). */
  url: string;
  /** "Instagram", "TikTok", "YouTube", "Google Maps" or the site's name / host. */
  site: string;
  title: string;
  /** The creator or channel ("@sandiegofoodie"), or the article's author. */
  author: string;
  /** Everything we could read, for the AI. */
  text: string;
};

const UA = 'Mozilla/5.0 (compatible; GetmethereLinkPreview/1.0; +https://getmethere.travel)';
const TIMEOUT_MS = 8000;
const MAX_BYTES = 2_000_000;
/** What goes to the AI from one link, at most (about 12K tokens). */
export const MAX_TEXT = 45_000;

const TRACKING = /^(utm_|fbclid$|gclid$|igsh$|igshid$|si$|feature$|_r$|_t$|is_from_webapp$|sender_device$|share_|mibextid$|ref$|ref_src$)/i;

/** A link the person pasted, cleaned: https added if missing, tracking parameters dropped. Null if it isn't a web address. */
export function cleanUrl(raw: string): URL | null {
  let s = raw.trim();
  // Pasted share text often has words around the link ("Check this out https://vm.tiktok.com/xyz/").
  const found = s.match(/https?:\/\/\S+/i);
  if (found) s = found[0];
  s = s.replace(/[)\].,!?'"»]+$/, '');
  if (!/^https?:\/\//i.test(s)) {
    if (!/^[\w-]+(\.[\w-]+)+(\/|$)/.test(s)) return null;
    s = `https://${s}`;
  }
  let url: URL;
  try {
    url = new URL(s);
  } catch {
    return null;
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
  if (url.username || url.password) return null;
  if (url.port && url.port !== '80' && url.port !== '443') return null;
  for (const key of [...url.searchParams.keys()]) if (TRACKING.test(key)) url.searchParams.delete(key);
  url.hash = '';
  return url;
}

export function kindOf(url: URL): LinkKind {
  const h = url.hostname.toLowerCase().replace(/^www\.|^m\./, '');
  if (h === 'tiktok.com' || h.endsWith('.tiktok.com')) return 'tiktok';
  if (h === 'instagram.com' || h === 'instagr.am') return 'instagram';
  if (h === 'youtube.com' || h === 'youtu.be' || h === 'music.youtube.com') return 'youtube';
  if (h === 'maps.app.goo.gl' || (h === 'goo.gl' && url.pathname.startsWith('/maps')) || h === 'maps.google.com' || (/^google\.[a-z.]+$/.test(h) && url.pathname.startsWith('/maps'))) return 'maps';
  return 'web';
}

// ---------- Safe fetching ----------

/** Private, loopback, link-local and other non-public addresses (IPv4 and IPv6). */
export function isPrivateIp(ip: string): boolean {
  if (isIP(ip) === 4) {
    const [a, b] = ip.split('.').map(Number);
    return (
      a === 0 || a === 10 || a === 127 || (a === 100 && b >= 64 && b <= 127) || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) || (a === 192 && b === 0) || (a === 198 && (b === 18 || b === 19)) || a >= 224
    );
  }
  const v6 = ip.toLowerCase();
  if (v6.startsWith('::ffff:')) return isPrivateIp(v6.slice(7));
  return v6 === '::' || v6 === '::1' || v6.startsWith('fc') || v6.startsWith('fd') || v6.startsWith('fe8') || v6.startsWith('fe9') || v6.startsWith('fea') || v6.startsWith('feb') || v6.startsWith('ff');
}

async function publicHost(host: string): Promise<boolean> {
  const h = host.replace(/^\[|\]$/g, '').toLowerCase();
  if (!h || h === 'localhost' || h.endsWith('.localhost') || h.endsWith('.local') || h.endsWith('.internal') || !h.includes('.') && isIP(h) === 0) return false;
  if (isIP(h)) return !isPrivateIp(h);
  try {
    const all = await lookup(h, { all: true });
    return all.length > 0 && all.every((a) => !isPrivateIp(a.address));
  } catch {
    return false;
  }
}

export class LinkError extends Error {}

/** Fetches a public page, following up to 5 redirects (each one checked). Returns the final URL and the body as text. */
export async function fetchPublic(start: string, opts: { accept?: string; headers?: Record<string, string> } = {}): Promise<{ url: string; status: number; body: string; type: string }> {
  let url = start;
  for (let hop = 0; hop < 6; hop++) {
    const u = new URL(url);
    if ((u.protocol !== 'https:' && u.protocol !== 'http:') || !(await publicHost(u.hostname))) throw new LinkError('That link points somewhere we can’t open.');
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
    let res: Response;
    try {
      res = await fetch(url, {
        redirect: 'manual',
        signal: ctrl.signal,
        headers: { 'user-agent': UA, accept: opts.accept ?? 'text/html,application/xhtml+xml,application/json;q=0.9,*/*;q=0.5', 'accept-language': 'en-US,en;q=0.8', ...opts.headers },
      });
    } catch {
      clearTimeout(timer);
      throw new LinkError('That site didn’t answer. Check the link and try again.');
    }
    if (res.status >= 300 && res.status < 400 && res.headers.get('location')) {
      clearTimeout(timer);
      url = new URL(res.headers.get('location')!, url).toString();
      continue;
    }
    try {
      const body = await readCapped(res);
      return { url, status: res.status, body, type: res.headers.get('content-type') ?? '' };
    } finally {
      clearTimeout(timer);
    }
  }
  throw new LinkError('That link redirects too many times.');
}

async function readCapped(res: Response): Promise<string> {
  if (!res.body) return '';
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done || !value) break;
    chunks.push(value);
    size += value.length;
    if (size >= MAX_BYTES) {
      await reader.cancel().catch(() => undefined);
      break;
    }
  }
  return Buffer.concat(chunks).toString('utf8');
}

async function json<T>(url: string): Promise<T | null> {
  try {
    const r = await fetchPublic(url, { accept: 'application/json' });
    return r.status === 200 ? (JSON.parse(r.body) as T) : null;
  } catch {
    return null;
  }
}

// ---------- Reading pages ----------

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', '#39': "'", hellip: '…', mdash: '—', ndash: '–', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“' };

export function decodeEntities(s: string): string {
  return s
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&([a-z0-9#]+);/gi, (m, name) => ENTITIES[name.toLowerCase()] ?? m);
}

/** A page's <meta> tags: og:title, og:description, description, author, og:site_name… */
export function metaTags(html: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const tag of html.match(/<meta\b[^>]*>/gi) ?? []) {
    const key = tag.match(/\b(?:property|name|itemprop)\s*=\s*["']([^"']+)["']/i)?.[1]?.toLowerCase();
    const value = tag.match(/\bcontent\s*=\s*"([^"]*)"/i)?.[1] ?? tag.match(/\bcontent\s*=\s*'([^']*)'/i)?.[1];
    if (key && value !== undefined && !(key in out)) out[key] = decodeEntities(value).trim();
  }
  const title = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1];
  if (title && !out.title) out.title = decodeEntities(title.replace(/\s+/g, ' ')).trim();
  return out;
}

/** Readable text from HTML: headings, paragraphs, lists (no menus, scripts or footers). */
export function pageText(html: string): string {
  let h = html.replace(/<!--[\s\S]*?-->/g, ' ');
  h = h.replace(/<(script|style|noscript|svg|template|iframe|form|nav|footer|header|aside|button|select)\b[\s\S]*?<\/\1>/gi, ' ');
  // The article itself when the page marks it (blogs and news sites almost always do).
  const main = h.match(/<article\b[\s\S]*<\/article>/i)?.[0] ?? h.match(/<main\b[\s\S]*<\/main>/i)?.[0] ?? h.match(/<body\b[\s\S]*<\/body>/i)?.[0] ?? h;
  return decodeEntities(
    main
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<(h[1-6])\b[^>]*>/gi, '\n## ')
      .replace(/<li\b[^>]*>/gi, '\n- ')
      .replace(/<\/(p|div|section|li|h[1-6]|tr|table|figure|figcaption|blockquote)>/gi, '\n')
      .replace(/<img\b[^>]*\balt\s*=\s*"([^"]{8,})"[^>]*>/gi, ' [photo: $1] ')
      .replace(/<[^>]+>/g, ' '),
  )
    .replace(/[ \t ]+/g, ' ')
    .replace(/\s*\n\s*/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

const cap = (s: string, n = MAX_TEXT) => (s.length > n ? `${s.slice(0, n)}\n[…cut]` : s);
const lines = (...parts: (string | false | null | undefined)[]) => parts.filter((p): p is string => !!p && !!p.trim()).join('\n');

/** The JSON object assigned after `marker` in a page's scripts (balanced braces). */
export function jsonAfter(html: string, marker: string): unknown {
  const at = html.indexOf(marker);
  if (at < 0) return null;
  const start = html.indexOf('{', at + marker.length);
  if (start < 0) return null;
  let depth = 0;
  let inStr = false;
  for (let i = start; i < html.length && i < start + 3_000_000; i++) {
    const c = html[i];
    if (inStr) {
      if (c === '\\') i++;
      else if (c === '"') inStr = false;
    } else if (c === '"') inStr = true;
    else if (c === '{') depth++;
    else if (c === '}' && --depth === 0) {
      try {
        return JSON.parse(html.slice(start, i + 1));
      } catch {
        return null;
      }
    }
  }
  return null;
}

// ---------- Each kind of link ----------

async function readTikTok(url: URL): Promise<LinkSource> {
  // Short links (vm.tiktok.com/…) go to the full video page first.
  let page: Awaited<ReturnType<typeof fetchPublic>> | null = null;
  try {
    page = await fetchPublic(url.toString());
  } catch {
    page = null;
  }
  const full = page?.url ?? url.toString();
  const o = await json<{ title?: string; author_name?: string; author_unique_id?: string }>(`https://www.tiktok.com/oembed?url=${encodeURIComponent(full)}`);
  const meta = page?.body ? metaTags(page.body) : {};
  // The page's own data has the full caption, hashtags and a tagged place ("poi") when there is one.
  const data = page?.body ? (jsonAfter(page.body, 'id="__UNIVERSAL_DATA_FOR_REHYDRATION__"') as Record<string, unknown> | null) : null;
  const item = (data as { __DEFAULT_SCOPE__?: { 'webapp.video-detail'?: { itemInfo?: { itemStruct?: Record<string, unknown> } } } } | null)?.__DEFAULT_SCOPE__?.['webapp.video-detail']?.itemInfo?.itemStruct;
  const desc = typeof item?.desc === 'string' ? item.desc : '';
  const poi = (item?.poi ?? null) as { name?: string; address?: string; city?: string } | null;
  const author = o?.author_unique_id ? `@${o.author_unique_id}` : (o?.author_name ?? '');
  return {
    kind: 'tiktok',
    url: full,
    site: 'TikTok',
    title: (o?.title || desc || meta['og:title'] || '').slice(0, 300),
    author,
    text: cap(lines(o?.title && `Caption: ${o.title}`, desc && desc !== o?.title && `Full caption: ${desc}`, poi?.name && `Tagged location: ${[poi.name, poi.address, poi.city].filter(Boolean).join(', ')}`, meta['og:description'] && meta['og:description'] !== o?.title && `Preview: ${meta['og:description']}`)),
  };
}

/** The shortcode in /p/<code>, /reel/<code>, /reels/<code> or /tv/<code>. */
export function instagramCode(url: URL): string | null {
  return url.pathname.match(/^\/(?:[\w.]+\/)?(?:p|reels?|tv)\/([\w-]{5,})/)?.[1] ?? null;
}

/** The caption in Instagram's embed page (the "Caption" block, without the username and the "View all comments" line). */
export function instagramCaption(html: string): string {
  const block = html.match(/<div class="Caption"[^>]*>([\s\S]*?)<div class="CaptionComments"/i)?.[1] ?? html.match(/<div class="Caption"[^>]*>([\s\S]*?)<\/div>\s*<\/div>/i)?.[1] ?? '';
  if (!block) return '';
  return decodeEntities(block.replace(/<a class="CaptionUsername"[\s\S]*?<\/a>/i, '').replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, ' '))
    .replace(/[ \t]+/g, ' ')
    .replace(/\s*\n\s*/g, '\n')
    .trim();
}

async function readInstagram(url: URL): Promise<LinkSource> {
  const code = instagramCode(url);
  let caption = '';
  let author = '';
  if (code) {
    try {
      const embed = await fetchPublic(`https://www.instagram.com/p/${code}/embed/captioned/`);
      if (embed.status === 200) {
        caption = instagramCaption(embed.body);
        author = embed.body.match(/<a class="CaptionUsername"[^>]*>([^<]+)<\/a>/i)?.[1]?.trim() ?? embed.body.match(/class="UsernameText"[^>]*>([^<]+)</i)?.[1]?.trim() ?? '';
      }
    } catch {
      // Falls back to the link preview below.
    }
  }
  let meta: Record<string, string> = {};
  try {
    const page = await fetchPublic(url.toString());
    if (page.status === 200) meta = metaTags(page.body);
  } catch {
    meta = {};
  }
  // og:description looks like `123 likes, 4 comments - user on May 1, 2026: "caption…"`.
  const ogCaption = (meta['og:description'] ?? '').replace(/^[\d,.KkMm]+ likes?, [\d,.KkMm]+ comments? - [\w.]+ on [^:]+:\s*/, '').replace(/^"|"\.?$/g, '');
  if (!author) author = meta['og:description']?.match(/ - ([\w.]+) on /)?.[1] ?? '';
  return {
    kind: 'instagram',
    url: url.toString(),
    site: 'Instagram',
    title: (meta['og:title'] || (caption ? caption.split('\n')[0] : '') || 'Instagram post').slice(0, 300),
    author: author ? `@${author.replace(/^@/, '')}` : '',
    text: cap(lines(caption && `Caption: ${caption}`, ogCaption && ogCaption !== caption && !caption.includes(ogCaption.slice(0, 60)) && `Preview: ${ogCaption}`)),
  };
}

/** The video id in youtu.be/<id>, /watch?v=<id>, /shorts/<id>, /live/<id> or /embed/<id>. */
export function youtubeId(url: URL): string | null {
  if (/youtu\.be$/i.test(url.hostname)) return url.pathname.slice(1).split('/')[0] || null;
  return url.searchParams.get('v') ?? url.pathname.match(/^\/(?:shorts|live|embed)\/([\w-]{6,})/)?.[1] ?? null;
}

type CaptionTrack = { baseUrl?: string; languageCode?: string; kind?: string };

/** Caption text from YouTube's json3 format. */
export function captionText(data: { events?: { segs?: { utf8?: string }[] }[] } | null): string {
  return (data?.events ?? [])
    .map((e) => (e.segs ?? []).map((s) => s.utf8 ?? '').join(''))
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
}

async function readYouTube(url: URL): Promise<LinkSource> {
  const id = youtubeId(url);
  const watch = id ? `https://www.youtube.com/watch?v=${id}` : url.toString();
  const o = await json<{ title?: string; author_name?: string }>(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(watch)}`);
  let description = '';
  let captions = '';
  try {
    const page = await fetchPublic(watch, { headers: { cookie: 'CONSENT=YES+1' } });
    const player = jsonAfter(page.body, 'ytInitialPlayerResponse =') as {
      videoDetails?: { shortDescription?: string; title?: string; author?: string };
      captions?: { playerCaptionsTracklistRenderer?: { captionTracks?: CaptionTrack[] } };
    } | null;
    description = player?.videoDetails?.shortDescription ?? metaTags(page.body)['og:description'] ?? '';
    const tracks = player?.captions?.playerCaptionsTracklistRenderer?.captionTracks ?? [];
    const track = tracks.find((t) => t.languageCode?.startsWith('en') && t.kind !== 'asr') ?? tracks.find((t) => t.languageCode?.startsWith('en')) ?? tracks[0];
    if (track?.baseUrl && /^https:\/\/www\.youtube\.com\/api\/timedtext/.test(track.baseUrl)) {
      captions = captionText(await json(`${track.baseUrl}&fmt=json3`));
    }
  } catch {
    // oEmbed alone still gives the title.
  }
  return {
    kind: 'youtube',
    url: watch,
    site: 'YouTube',
    title: (o?.title ?? '').slice(0, 300),
    author: o?.author_name ?? '',
    text: cap(lines(o?.title && `Title: ${o.title}`, description && `Description:\n${description}`, captions && `What's said in the video (captions):\n${captions}`)),
  };
}

/** The list id in a Google Maps saved list URL (/maps/placelists/list/<id>). */
export const mapsListId = (url: string) => url.match(/\/maps\/placelists\/list\/([\w-]+)/)?.[1] ?? null;
/** A single shared place: /maps/place/<Name>/@lat,lng… */
export function mapsPlace(url: string): string | null {
  const m = url.match(/\/maps\/place\/([^/@?]+)/);
  return m ? decodeURIComponent(m[1].replace(/\+/g, ' ')).trim() : null;
}

async function readMaps(url: URL): Promise<LinkSource> {
  // Short links (maps.app.goo.gl/…) redirect to the full Maps address.
  const page = await fetchPublic(url.toString()).catch(() => null);
  const full = page?.url ?? url.toString();
  const meta = page?.body ? metaTags(page.body) : {};
  const place = mapsPlace(full);
  if (place) {
    const at = full.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
    return { kind: 'maps', url: full, site: 'Google Maps', title: place, author: '', text: lines(`A single place shared from Google Maps: ${place}`, at && `Map position: ${at[1]}, ${at[2]}`, meta['og:description'] && `Preview: ${meta['og:description']}`) };
  }
  const listId = mapsListId(full);
  let raw = '';
  if (listId) {
    // Google's own data for a shared list: names, addresses and notes of its places (JSON after a )]}' guard).
    try {
      const r = await fetchPublic(
        `https://www.google.com/maps/preview/entitylist/getlist?authuser=0&hl=en&gl=us&pb=!1m4!1s${encodeURIComponent(listId)}!2e1!3m1!1e1!2e2!3e2!4i500!16b1`,
        { accept: 'application/json' },
      );
      if (r.status === 200) raw = listStrings(r.body.replace(/^\)\]\}'\s*/, ''));
    } catch {
      raw = '';
    }
  }
  if (!raw && page?.body) {
    const state = page.body.match(/APP_INITIALIZATION_STATE=([\s\S]*?);window\./)?.[1] ?? '';
    raw = listStrings(state);
  }
  return {
    kind: 'maps',
    url: full,
    site: 'Google Maps',
    title: (meta['og:title'] || 'Google Maps list').replace(/\s*[·-]\s*Google Maps$/i, '').slice(0, 300),
    author: '',
    text: cap(lines(meta['og:description'] && `List description: ${meta['og:description']}`, raw && `Text from the list's data (place names, addresses, notes, in the order Google stores them):\n${raw}`)),
  };
}

/**
 * The readable strings in Google's nested-array data (place names, addresses, notes), one per line, without
 * ids, URLs and codes, so the AI reads a short list instead of a wall of brackets.
 */
export function listStrings(data: string): string {
  const out: string[] = [];
  const seen = new Set<string>();
  for (const m of data.matchAll(/"((?:[^"\\]|\\.){2,400})"/g)) {
    let s: string;
    try {
      s = JSON.parse(`"${m[1]}"`) as string;
    } catch {
      continue;
    }
    s = s.trim();
    if (s.length < 3 || /^(https?:|\/\/|0x|ChIJ|[A-Za-z0-9_-]{20,}$)/.test(s) || /^[\d\s.,:+-]+$/.test(s) || !/[A-Za-zÀ-žЀ-ӿ぀-ヿ一-鿿]/.test(s)) continue;
    if (/^[a-z_]+$/.test(s) || seen.has(s)) continue;
    seen.add(s);
    out.push(s);
    if (out.length >= 1500) break;
  }
  return out.join('\n');
}

async function readWeb(url: URL): Promise<LinkSource> {
  const page = await fetchPublic(url.toString());
  if (page.status >= 400) throw new LinkError(page.status === 404 ? 'That page wasn’t found. Check the link.' : 'That site wouldn’t let us read the page. Try a screenshot instead.');
  if (page.type && !/html|xml|text\/plain/i.test(page.type)) throw new LinkError('That link isn’t a web page we can read. Try a screenshot instead.');
  const meta = metaTags(page.body);
  const host = new URL(page.url).hostname.replace(/^www\./, '');
  const body = page.type.includes('text/plain') ? page.body : pageText(page.body);
  return {
    kind: 'web',
    url: page.url,
    site: meta['og:site_name'] || host,
    title: (meta['og:title'] || meta.title || host).slice(0, 300),
    author: meta.author || meta['article:author'] || '',
    text: cap(lines(meta['og:description'] && `Summary: ${meta['og:description']}`, body)),
  };
}

/** Reads a link. Throws LinkError with a message for the traveller when it can't be read at all. */
export async function readLink(url: URL): Promise<LinkSource> {
  switch (kindOf(url)) {
    case 'tiktok':
      return readTikTok(url);
    case 'instagram':
      return readInstagram(url);
    case 'youtube':
      return readYouTube(url);
    case 'maps':
      return readMaps(url);
    default:
      return readWeb(url);
  }
}

/** Whether a social post gave us too little to go on (no caption), so a screenshot would do better. */
export const tooThin = (s: LinkSource) => s.text.replace(/^(Caption|Preview|Title|Full caption): /gm, '').trim().length < 25;
