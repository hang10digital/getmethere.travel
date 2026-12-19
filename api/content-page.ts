/**
 * GET /how-to/<id>, /rewards/learn/<id>, /airports/<CODE>, /airlines/<CODE>, /news/<id>,
 * /places/<city>/guide, /countries/<country>/guide (vercel.json rewrites them here).
 *
 * The app is a single-page app: its pages are drawn by JavaScript. Google runs that JavaScript, but most AI
 * search crawlers (ChatGPT search, Perplexity, Claude search) and link previews don't, so to them every
 * page was the same empty shell. This serves the app's own index.html with, for these pages:
 * - the page's real <title>, description, canonical, share tags and schema.org data in <head>;
 * - the article itself as plain HTML (one h1, h2 sections, h3s, lists, tables, alt text, links to related
 *   pages) in <div id="ssr">, which index.html hides as soon as JavaScript runs, so people see the app.
 * Everything comes from the same data files the app reads, so the two can't drift apart. Unknown ids get
 * the plain shell (the app shows its own "not found").
 */
import { airlineFull } from '../src/lib/airline-guide-full';
import { AIRLINE_GUIDE } from '../src/lib/airline-guide-data';
import { listedAirline } from '../src/lib/airline-list';
import { AIRLINE_PHOTOS } from '../src/lib/airline-photos-data';
import { commonsThumb } from '../src/lib/commons';
import { isShown, withAddedSource } from '../src/lib/data-trust';
import { AIRLINE_NAMES } from '../src/lib/airport-guide-data';
import { airportDetail } from '../src/lib/airport-details-data';
import { airportInfo } from '../src/lib/airport-guide';
import { COUNTRY_GUIDE_SEEDS } from '../src/lib/country-guides-data';
import { countryGuideHref, countryHref } from '../src/lib/country-links';
import { COUNTRIES } from '../src/lib/countries';
import { GUIDE_SEEDS, type GuideSeed } from '../src/lib/guides-data';
import { NEWS, type NewsPost } from '../src/lib/news-data';
import { placeGuide } from '../src/lib/place-guides';
import { learnById, learnCover, LEARN, type LearnBlock, type LearnGuide } from '../src/lib/rewards-learn';
import { articleLd, breadcrumbLd, crumbsFor, faqLd, faqsIn, isoDay, metaDescription, SITE, siteLd } from '../src/lib/seo';
import { howtoById, howtoTab, TRAVEL_HOWTOS } from '../src/lib/travel-howtos';
import { widgetText } from '../src/lib/widget-text';
import { AREA_SEEDS } from '../src/lib/areas-data';
import { autoLink, type LinkClaims } from '../src/lib/auto-links';
import { supabaseConfig } from './_profile';
import { hiddenPlaceKeys } from './_hidden-places';

type Json = Record<string, unknown>;

// What the airline page needs, read straight from the data files: src/lib/airline-guide.ts can't be used
// here, as it pulls in the lounge list, which reads admin edits through the app's Supabase client.
const ALLIANCES: Record<string, string> = { star: 'Star Alliance', oneworld: 'oneworld', skyteam: 'SkyTeam' };
type AirlineBasics = { code: string; name: string; alliance?: string; country?: string; hubs: string[]; loyalty?: string; summary?: string };
function airlineInfo(raw: string): AirlineBasics | null {
  const code = raw.trim().toUpperCase();
  if (!/^[A-Z0-9]{2}$/.test(code)) return null;
  const row = AIRLINE_GUIDE.split('\n')
    .map((line) => line.split('|').map((x) => x.trim()))
    .find((r) => r[0] === code);
  const l = row ? undefined : listedAirline(code);
  const name = AIRLINE_NAMES[code] ?? l?.name;
  if (!name || (!row && !l)) return null;
  if (l) return { code, name, alliance: l.alliance, country: l.country, hubs: l.hubs, loyalty: l.loyalty };
  const [, alliance, country, hubs, loyalty, summary] = row!;
  const sure = withAddedSource('airline', code, airlineFull(code)?.site ? 'sourced' : 'unverified');
  return { code, name, alliance: alliance || undefined, country: country || undefined, hubs: hubs ? hubs.split(/\s+/) : [], loyalty: loyalty || undefined, summary: summary && isShown('airline', code, sure) ? summary : undefined };
}
const allianceLabel = (a?: string) => (a ? (ALLIANCES[a] ?? a) : 'No alliance');
function airlinePhoto(code: string): { url: string } | null {
  const p = AIRLINE_PHOTOS[code];
  if (!p) return null;
  return { url: p.width > 1280 ? commonsThumb(p.file, p.path, 1280) : `https://upload.wikimedia.org/wikipedia/commons/${p.path}/${encodeURIComponent(p.file.replace(/ /g, '_'))}` };
}
type Page = { title: string; description: string; image?: string; type?: 'article' | 'website'; ld: Json[]; body: string; crumbs?: { name: string; path: string }[] };

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const slug = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[’']/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

/** **bold** and [label](/path) to HTML, the rest escaped. */
// The page being drawn, for automatic links (first mention only, never to itself). Set by pageFor.
let linking: { claims: LinkClaims; self: string } | null = null;

function rich(text: string): string {
  return esc(linking ? autoLink(text, linking.claims, linking.self) : text)
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_m, label: string, href: string) => `<a href="${href.replace(/"/g, '')}">${label}</a>`)
    .replace(/\[\[([^\]|]+)\|([^\]]+)\]\]/g, '$2')
    .replace(/\[\[([^\]]+)\]\]/g, '$1');
}

const list = (items: string[], ordered = false) => (items.length ? `<${ordered ? 'ol' : 'ul'}>${items.map((i) => `<li>${rich(i)}</li>`).join('')}</${ordered ? 'ol' : 'ul'}>` : '');
const titled = (items: { title: string; text: string; tag?: string }[]) =>
  items.map((c) => `<h3>${esc(c.title)}${c.tag ? ` <small>(${esc(c.tag)})</small>` : ''}</h3><p>${rich(c.text)}</p>`).join('');
const table = (head: string[], rows: string[][]) =>
  `<table><thead><tr>${head.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${rich(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
const faqs = (items: { q: string; a: string }[]) => items.map((f) => `<h3>${esc(f.q)}</h3><p>${rich(f.a)}</p>`).join('');

/** A how-to block as HTML: text where it has text; interactive tools become their one-line description. */
function block(b: LearnBlock): string {
  const x = b as LearnBlock & Record<string, unknown>;
  switch (b.kind) {
    case 'p':
      return `<p>${rich(b.text)}</p>`;
    case 'steps':
      return `<ol>${b.items.map((s) => `<li><strong>${esc(s.title)}</strong>: ${rich(s.text)}</li>`).join('')}</ol>`;
    case 'cards':
      return titled(b.items);
    case 'table':
      return table(b.head, b.rows) + (b.note ? `<p>${rich(b.note)}</p>` : '');
    case 'compare':
      return `<h3>${esc(b.good.title)}</h3>${list(b.good.items)}<h3>${esc(b.poor.title)}</h3>${list(b.poor.items)}`;
    case 'checklist':
      return list(b.items);
    case 'faq':
      return faqs(b.items);
    case 'bars':
      return list(b.items.map((i) => `${i.label}: ${i.value}${b.unit ?? ''}`)) + (b.note ? `<p>${rich(b.note)}</p>` : '');
    case 'tools':
      return list(b.items.map((t) => `[${t.title}](${t.href}): ${t.note}`));
    case 'widget': {
      const w = widgetText(b.id);
      return w ? `<p>${rich(w)}</p>` : '';
    }
    default: {
      // Callouts and other text blocks: show whatever words they carry.
      const words = [x.title, x.text].filter((v): v is string => typeof v === 'string');
      return words.length ? `<p>${words.map((w, i) => (i === 0 && words.length > 1 ? `<strong>${rich(w)}</strong>` : rich(w))).join(' ')}</p>` : '';
    }
  }
}

function guideBody(g: LearnGuide, kicker: string, related: { title: string; href: string }[], extra = ''): string {
  return [
    `<p>${esc(kicker)}</p>`,
    `<h1>${esc(g.title)}</h1>`,
    `<p>${rich(g.blurb)}</p>`,
    `<img src="${esc(learnCover(g, 960))}" alt="${esc(g.title)}" width="960">`,
    g.glance.length ? `<h2>At a glance</h2>${list(g.glance.map((f) => `**${f.label}**: ${f.value}`))}` : '',
    ...g.sections.map((s) => `<section><h2>${esc(s.heading)}</h2>${s.blocks.map(block).join('')}</section>`),
    extra,
    g.sources?.length ? `<h2>Sources</h2>${list(g.sources.map((s) => `[${s.label}](${s.url})`))}` : '',
    related.length ? `<h2>Related guides</h2>${list(related.map((r) => `[${r.title}](${r.href})`))}` : '',
  ].join('\n');
}

function howtoPage(id: string): Page | null {
  const g = howtoById(id);
  if (!g) return null;
  const tab = howtoTab(g.group);
  const related = TRAVEL_HOWTOS.filter((o) => o.id !== g.id && o.group === g.group)
    .slice(0, 8)
    .map((o) => ({ title: o.title, href: `/how-to/${o.id}` }));
  const faq = faqLd(faqsIn(g.sections));
  const image = learnCover(g, 960);
  return {
    title: `${g.title} · Travel how-to`,
    description: g.blurb,
    image,
    ld: [articleLd({ title: g.title, description: g.blurb, image, path: `/how-to/${g.id}`, updated: isoDay(g.read ?? g.checked ?? g.updated), section: tab.label }), ...(faq ? [faq] : [])],
    body: guideBody(g, tab.kicker, [...related, { title: `All ${tab.label.toLowerCase()}`, href: tab.href }]),
  };
}

function learnPage(id: string): Page | null {
  const g = learnById(id);
  if (!g) return null;
  const related = LEARN.filter((o) => o.id !== g.id && o.section === g.section)
    .slice(0, 8)
    .map((o) => ({ title: o.title, href: `/rewards/learn/${o.id}` }));
  const faq = faqLd(faqsIn(g.sections));
  const image = learnCover(g, 960);
  return {
    title: `${g.title} · Points how-to`,
    description: g.blurb,
    image,
    ld: [articleLd({ title: g.title, description: g.blurb, image, path: `/rewards/learn/${g.id}`, updated: isoDay(g.updated), section: 'Points and miles' }), ...(faq ? [faq] : [])],
    body: guideBody(g, 'Points and miles how-to', [...related, { title: 'All points and miles guides', href: '/rewards' }]),
  };
}

function airportPage(code: string): Page | null {
  const a = airportInfo(code);
  if (!a) return null;
  const d = airportDetail(a.code);
  const where = [a.city, a.region, a.country].filter(Boolean).join(', ');
  const description = d?.intro ?? a.summary ?? `${a.name} (${a.code}) in ${where}: getting there, terminals, airlines, lounges and cheap flights.`;
  const airlines = (d?.airlines?.length ? d.airlines : a.airlines).slice(0, 30);
  const body = [
    `<p>Airport guide</p>`,
    `<h1>${esc(a.name)} (${esc(a.code)})</h1>`,
    `<p>${rich(description)}</p>`,
    `<h2>At a glance</h2>`,
    list([`**Code**: ${a.code}`, `**Serves**: ${where}`, ...(d ? [`**Passengers**: ${d.passengers}`, `**To the centre**: ${d.toCentre}`, `**Wi-Fi**: ${d.wifi}`] : [])]),
    d?.terminals.length ? `<h2>Terminals</h2>${table(['Terminal', 'Airlines'], d.terminals.map((t) => [t.name, t.airlines + (t.note ? ` (${t.note})` : '')]))}${d.terminalNote ? `<p>${rich(d.terminalNote)}</p>` : ''}` : '',
    airlines.length
      ? `<h2>Airlines at ${esc(a.code)}</h2>${list(airlines.map((x) => (/^[A-Z0-9]{2}$/.test(x) && airlineInfo(x) ? `[${airlineInfo(x)!.name}](/airlines/${x})` : x)))}`
      : '',
    d?.ways.length ? `<h2>Getting to and from the airport</h2>${titled(d.ways.map((w) => ({ title: w.title, text: [w.text, w.time, w.cost].filter(Boolean).join(' · ') })))}` : '',
    d?.pickup.length ? `<h2>Pick-ups and drop-offs</h2>${titled(d.pickup)}` : '',
    d?.parking.length ? `<h2>Parking</h2>${titled(d.parking)}` : '',
    d?.security.length ? `<h2>Security</h2>${list(d.security)}` : '',
    d?.food?.length ? `<h2>Food and drink</h2>${list(d.food)}` : '',
    d?.comfort.length ? `<h2>Comfort</h2>${list(d.comfort)}` : '',
    d?.families.length ? `<h2>With kids</h2>${list(d.families)}` : '',
    d?.hotels?.length ? `<h2>Airport hotels</h2>${titled(d.hotels.map((h) => ({ title: h.name, text: h.note })))}` : '',
    d?.tips.length ? `<h2>Tips</h2>${list(d.tips)}` : '',
    `<h2>More</h2>`,
    list([`[Every airport guide](/flights/airports)`, `[Airport lounges](/flights/lounges)`, `[Flight deals](/flights)`]),
  ].join('\n');
  return {
    title: `${a.name} (${a.code}) · Airport guide`,
    description,
    ld: [
      {
        '@context': 'https://schema.org',
        '@type': 'Airport',
        name: a.name,
        iataCode: a.code,
        description,
        address: { '@type': 'PostalAddress', addressLocality: a.city, ...(a.region ? { addressRegion: a.region } : {}), ...(a.country ? { addressCountry: a.country } : {}) },
      },
    ],
    body,
  };
}

function airlinePage(code: string): Page | null {
  const a = airlineInfo(code);
  if (!a) return null;
  const f = airlineFull(a.code);
  const photo = airlinePhoto(a.code);
  const description = a.summary ?? `Fares, bags, cabins, lounges and loyalty on ${a.name}.`;
  const body = [
    `<p>Airline guide</p>`,
    `<h1>${esc(a.name)}</h1>`,
    `<p>${rich(description)}</p>`,
    photo ? `<img src="${esc(photo.url)}" alt="${esc(`${a.name} plane`)}" width="960">` : '',
    `<h2>At a glance</h2>`,
    list([`**IATA code**: ${a.code}`, `**Alliance**: ${allianceLabel(a.alliance)}`, ...(a.country ? [`**Country**: ${a.country}`] : []), ...(a.loyalty ? [`**Loyalty program**: ${a.loyalty}`] : [])]),
    a.hubs.length ? `<h2>Hubs</h2>${list(a.hubs.map((h) => `[${h}](/airports/${h})`))}` : '',
    f
      ? [
          `<h2>Fares</h2><p>${rich(f.faresIntro)}</p>`,
          `<h2>Cabins</h2>${titled(f.cabins)}`,
          `<h2>On board</h2>${list([`**Wi-Fi**: ${f.wifi}`, `**Screens and power**: ${f.screens}`, `**Food and drink**: ${f.food}`])}`,
          `<h2>Fleet</h2><p>${rich(f.fleet)}</p>`,
          `<h2>Where it flies</h2><p>${rich(f.where)}</p>`,
          `<h2>Lounges</h2><p>${rich(f.lounges)}</p>`,
          `<h2>Loyalty</h2><p>${rich(f.loyalty)}</p>`,
          `<h2>Partners</h2><p>${rich(f.partners)}</p>`,
          f.tips.length ? `<h2>Tips</h2>${list(f.tips)}` : '',
          f.faq.length ? `<h2>Questions people ask</h2>${faqs(f.faq)}` : '',
        ].join('\n')
      : '',
    `<h2>More</h2>`,
    list([`[Every airline guide](/flights/airlines)`, `[Basic economy compared](/how-to/basic-economy-compared)`, `[Points and miles guides](/rewards)`]),
  ].join('\n');
  const faq = f ? faqLd(f.faq) : null;
  return {
    title: `${a.name} guide: fares, bags, seats and lounges`,
    description,
    image: photo?.url,
    ld: [{ '@context': 'https://schema.org', '@type': 'Airline', name: a.name, iataCode: a.code, description, ...(f?.site ? { url: f.site } : {}) }, ...(faq ? [faq] : [])],
    body,
  };
}

function newsPage(id: string): Page | null {
  const n: NewsPost | undefined = NEWS.find((x) => x.id === id);
  if (!n) return null;
  const more = NEWS.filter((x) => x.id !== n.id).slice(0, 6);
  const body = [
    `<p>Travel news · ${esc(n.date)}</p>`,
    `<h1>${esc(n.title)}</h1>`,
    `<p>${rich(n.summary)}</p>`,
    ...n.body.map((p) => `<p>${rich(p)}</p>`),
    n.background.length ? `<h2>Background</h2>${n.background.map((p) => `<p>${rich(p)}</p>`).join('')}` : '',
    n.affects.length ? `<h2>Who it affects</h2>${n.affects.map((p) => `<p>${rich(p)}</p>`).join('')}` : '',
    n.steps.length ? `<h2>What to do</h2>${list(n.steps, true)}` : '',
    n.sources.length ? `<h2>Sources</h2>${list(n.sources.map((s) => `[${s.label}](${s.url})`))}` : '',
    more.length ? `<h2>More travel news</h2>${list(more.map((m) => `[${m.title}](/news/${m.id})`))}` : '',
  ].join('\n');
  return {
    title: `${n.title} · Travel news`,
    description: n.summary,
    ld: [{ ...articleLd({ title: n.title, description: n.summary, path: `/news/${n.id}`, updated: isoDay(n.date) }), '@type': 'NewsArticle', ...(isoDay(n.date) ? { datePublished: isoDay(n.date) } : {}) }],
    body,
  };
}

/** A written city or country guide: "## " headings, "- " list lines, **bold**, [[Place]] mentions. */
function writtenGuide(seed: GuideSeed, name: string, path: string, links: { title: string; href: string }[]): Page {
  const title = seed.title ?? `${name} travel guide`;
  const parts: string[] = [`<h1>${esc(title)}</h1>`, `<p>${rich(seed.dek)}</p>`];
  let items: string[] = [];
  const flush = () => {
    if (items.length) parts.push(list(items));
    items = [];
  };
  for (const raw of seed.body.split('\n')) {
    const line = raw.trim();
    if (!line) continue;
    if (line.startsWith('## ')) {
      flush();
      parts.push(`<h2>${esc(line.slice(3))}</h2>`);
    } else if (line.startsWith('- ')) items.push(line.slice(2));
    else {
      flush();
      parts.push(`<p>${rich(line)}</p>`);
    }
  }
  flush();
  parts.push(`<h2>More about ${esc(name)}</h2>`, list(links.map((l) => `[${l.title}](${l.href})`)));
  return {
    title,
    description: seed.dek,
    ld: [articleLd({ title, description: seed.dek, path, updated: isoDay(seed.updated) })],
    body: parts.join('\n'),
  };
}

function cityGuidePage(citySlug: string): Page | null {
  const key = Object.keys(GUIDE_SEEDS).find((k) => !k.includes('|') && slug(k) === citySlug);
  if (!key) return null;
  const name = key.replace(/\b\w/g, (c) => c.toUpperCase());
  const base = `/places/${citySlug}`;
  return writtenGuide(GUIDE_SEEDS[key], name, `${base}/guide`, [
    { title: `${name} city page`, href: base },
    { title: `Neighbourhoods of ${name}`, href: `${base}/areas` },
    { title: `Things to see and do in ${name}`, href: `${base}/see-and-do` },
    { title: `Where to eat in ${name}`, href: `${base}/eat-and-drink` },
    { title: `Where to stay in ${name}`, href: `${base}/stays` },
    { title: `Events in ${name}`, href: `${base}/events` },
  ]);
}

function countryGuidePage(countrySlug: string): Page | null {
  const c = COUNTRIES.find((x) => slug(x.name) === countrySlug);
  const seed = c ? COUNTRY_GUIDE_SEEDS[`country:${c.code}`] : undefined;
  if (!c || !seed) return null;
  return writtenGuide(seed, c.name, countryGuideHref(c.code), [
    { title: `${c.name} country page`, href: countryHref(c.code) },
    { title: 'Every country', href: '/world/countries' },
  ]);
}


// ── Pages built from the database (read with the publishable key: only what a signed-out visitor sees) ──

type PlaceRow = { city_key: string; slug: string; name: string; category: string; subtype: string | null; location: string | null; photo_url: string | null; description: string | null; lat: number | null; lng: number | null; wikidata_id: string | null };

async function rest<T>(path: string, extra: Record<string, string> = {}): Promise<T | null> {
  const c = supabaseConfig();
  if (!c) return null;
  try {
    const res = await fetch(`${c.url}/rest/v1/${path}`, { headers: { apikey: c.key, Authorization: `Bearer ${c.key}`, ...extra } });
    return res.ok ? ((await res.json()) as T) : null;
  } catch {
    return null;
  }
}

const PLACE_COLS = 'city_key,slug,name,category,subtype,location,photo_url,description,lat,lng,wikidata_id';
const titleCase = (s: string) => s.replace(/\b\w/g, (c) => c.toUpperCase());
/** "san-diego" → the places table's city key ("san diego"); "-" matches a space or any one character. */
async function cityKeyFor(citySlug: string): Promise<string | null> {
  if (!/^[a-z0-9-]{1,80}$/.test(citySlug)) return null;
  const rows = await rest<{ city_key: string }[]>(`places?select=city_key&city_key=ilike.${encodeURIComponent(citySlug.replace(/-/g, '_'))}&limit=20`);
  return rows?.find((r) => slug(r.city_key) === citySlug)?.city_key ?? null;
}

const KIND: Record<string, string> = { stay: 'Where to stay', activity: 'Things to see and do', travel: 'Getting around', other: 'More places' };
const isEat = (p: PlaceRow) => /food|restaurant|cafe|bar|bakery|drink/i.test(p.subtype ?? '');
const placeHref = (p: PlaceRow) => `/places/${slug(p.city_key)}/${p.slug}`;
const ldType = (p: PlaceRow) => (p.category === 'stay' ? (p.subtype === 'hotel' ? 'Hotel' : 'LodgingBusiness') : isEat(p) ? 'Restaurant' : 'TouristAttraction');

async function cityPage(citySlug: string): Promise<Page | null> {
  const key = await cityKeyFor(citySlug);
  if (!key) return null;
  const hidden = await hiddenPlaceKeys();
  const places = ((await rest<PlaceRow[]>(`places?select=${PLACE_COLS}&city_key=eq.${encodeURIComponent(key)}&order=fame.desc.nullslast,name&limit=120`)) ?? []).filter((p) => !hidden.has(`${p.city_key}/${p.slug}`));
  if (!places.length) return null;
  const name = titleCase(key);
  const base = `/places/${citySlug}`;
  const groups = new Map<string, PlaceRow[]>();
  for (const p of places) {
    const g = p.category === 'activity' && isEat(p) ? 'Where to eat and drink' : (KIND[p.category] ?? KIND.other);
    groups.set(g, [...(groups.get(g) ?? []), p]);
  }
  const areas = AREA_SEEDS[key] ?? [];
  const guide = GUIDE_SEEDS[key];
  const description = guide?.dek ?? `Plan a trip to ${name}: things to do, where to eat and stay, neighbourhoods, sample days and real itineraries from travellers.`;
  const body = [
    `<p>City guide</p>`,
    `<h1>${esc(name)} travel guide</h1>`,
    `<p>${rich(description)}</p>`,
    guide ? `<p><a href="${base}/guide">Read the ${esc(name)} guide</a></p>` : '',
    ...[...groups].map(([g, list]) => `<h2>${esc(g)}</h2>${list.length ? `<ul>${list.slice(0, 30).map((p) => `<li><a href="${placeHref(p)}">${esc(p.name)}</a>${p.description ? `: ${esc(metaDescription(p.description, 140) ?? '')}` : ''}</li>`).join('')}</ul>` : ''}`),
    areas.length ? `<h2>Neighbourhoods</h2>${areas.map((a) => `<h3><a href="${base}/areas/${slug(a.name)}">${esc(a.name)}</a></h3><p>${esc(a.blurb)}</p>`).join('')}` : '',
    `<h2>More about ${esc(name)}</h2>`,
    list([`[See and do](${base}/see-and-do)`, `[Eat and drink](${base}/eat-and-drink)`, `[Where to stay](${base}/stays)`, `[Trips to ${name}](${base}/trips)`, `[Sample days](${base}/days)`, `[Events](${base}/events)`]),
  ].join('\n');
  return {
    title: `${name} travel guide`,
    description,
    type: 'website',
    ld: [
      { '@context': 'https://schema.org', '@type': ['City', 'TouristDestination'], name },
      { '@context': 'https://schema.org', '@type': 'ItemList', name: `Places in ${name}`, itemListElement: places.slice(0, 30).map((p, i) => ({ '@type': 'ListItem', position: i + 1, name: p.name, url: placeHref(p) })) },
    ],
    body,
  };
}

async function placePage(citySlug: string, placeSlug: string): Promise<Page | null> {
  if (!/^[a-z0-9-]{1,160}$/.test(placeSlug)) return null;
  const key = await cityKeyFor(citySlug);
  if (!key) return null;
  const rows = await rest<PlaceRow[]>(`places?select=${PLACE_COLS}&city_key=eq.${encodeURIComponent(key)}&slug=eq.${placeSlug}&limit=1`);
  const p = rows?.[0];
  const hidden = await hiddenPlaceKeys();
  // A hidden place (closed, no longer a hotel…) has no public page: crawlers get the not-found answer.
  if (!p || hidden.has(`${p.city_key}/${p.slug}`)) return null;
  const town = (p.location || titleCase(key)).split(',')[0].trim();
  const nearby = ((await rest<PlaceRow[]>(`places?select=${PLACE_COLS}&city_key=eq.${encodeURIComponent(key)}&category=eq.${p.category}&slug=neq.${placeSlug}&order=fame.desc.nullslast&limit=12`)) ?? []).filter((n) => !hidden.has(`${n.city_key}/${n.slug}`)).slice(0, 8);
  const guide = placeGuide(p.wikidata_id);
  const fallback = `${p.name} in ${town}: what travellers say, photos, when to go and how to book. Add it to your trip on getmethere.travel.`;
  const description = (guide ? metaDescription(guide.blurb.replace(/\*\*/g, '')) : p.description) ?? fallback;
  // A written guide (place-guides.ts): its facts, sections and sources, for crawlers and AI search.
  const guideHtml = guide
    ? [
        `<ul>${guide.glance.map((f) => `<li><strong>${esc(f.label)}:</strong> ${esc(f.value)}</li>`).join('')}</ul>`,
        ...guide.sections.map((sec) => `<h2>${esc(sec.heading)}</h2>${sec.blocks.map(block).join('')}`),
        `<h2>Sources</h2><ul>${guide.sources.map((src) => `<li><a href="${esc(src.url)}">${esc(src.label)}</a></li>`).join('')}</ul><p>Read ${esc(guide.read)}.</p>`,
      ].join('\n')
    : '';
  const faq = guide ? faqLd(faqsIn(guide.sections)) : null;
  const body = [
    `<p>${esc(p.category === 'stay' ? 'Place to stay' : isEat(p) ? 'Place to eat and drink' : 'Place to see')} · ${esc(town)}</p>`,
    `<h1>${esc(guide?.name ?? p.name)}</h1>`,
    p.photo_url ? `<img src="${esc(p.photo_url)}" alt="${esc(`${p.name}, ${town}`)}" width="960">` : '',
    guide ? `<p>${rich(guide.blurb)}</p>` : `<p>${esc(description)}</p>`,
    guideHtml,
    nearby.length ? `<h2>More ${p.category === 'stay' ? 'places to stay' : 'places'} in ${esc(town)}</h2><ul>${nearby.map((n) => `<li><a href="${placeHref(n)}">${esc(n.name)}</a></li>`).join('')}</ul>` : '',
    `<h2>Plan your trip</h2>`,
    list([`[${titleCase(key)} travel guide](/places/${citySlug})`, `[Things to see and do in ${titleCase(key)}](/places/${citySlug}/see-and-do)`, `[Where to stay in ${titleCase(key)}](/places/${citySlug}/stays)`]),
  ].join('\n');
  return {
    title: `${guide?.name ?? p.name}, ${town}`,
    description,
    crumbs: [
      { name: 'Home', path: '/' },
      { name: 'Cities', path: '/world/cities' },
      { name: titleCase(key), path: `/places/${citySlug}` },
      { name: p.name, path: placeHref(p) },
    ],
    image: p.photo_url ?? undefined,
    ld: [
      ...(faq ? [faq] : []),
      {
        '@context': 'https://schema.org',
        '@type': ldType(p),
        name: p.name,
        ...(p.description ? { description: p.description } : {}),
        ...(p.photo_url ? { image: p.photo_url } : {}),
        address: { '@type': 'PostalAddress', addressLocality: town },
        ...(p.lat != null && p.lng != null ? { geo: { '@type': 'GeoCoordinates', latitude: p.lat, longitude: p.lng } } : {}),
      },
    ],
    body,
  };
}

type ListRow = { id: string; city_key: string; title: string; intro: string | null; ranked: boolean; cover_url: string | null; updated_at: string; list_items: { name: string; note: string | null; position: number; place_key: string | null; location: string | null }[] };

async function listPage(id: string): Promise<Page | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const rows = await rest<ListRow[]>(`lists?select=id,city_key,title,intro,ranked,cover_url,updated_at,list_items(name,note,position,place_key,location)&id=eq.${id}&visibility=eq.public&limit=1`);
  const l = rows?.[0];
  if (!l) return null;
  const items = [...l.list_items].sort((a, b) => a.position - b.position);
  const city = titleCase(l.city_key);
  const href = (k: string | null) => (k && k.includes('/') ? `/places/${slug(k.split('/')[0])}/${k.split('/')[1]}` : null);
  const description = l.intro ?? `${l.title}: ${items.length} places in ${city}, picked by a traveller.`;
  const body = [
    `<p>A list from a traveller · ${esc(city)}</p>`,
    `<h1>${esc(l.title)}</h1>`,
    l.intro ? `<p>${esc(l.intro)}</p>` : '',
    `<${l.ranked ? 'ol' : 'ul'}>${items.map((it) => `<li><h2>${href(it.place_key) ? `<a href="${href(it.place_key)}">${esc(it.name)}</a>` : esc(it.name)}</h2>${it.note ? `<p>${esc(it.note)}</p>` : ''}</li>`).join('')}</${l.ranked ? 'ol' : 'ul'}>`,
    `<h2>More in ${esc(city)}</h2>`,
    list([`[${city} travel guide](/places/${slug(l.city_key)})`, `[More lists for ${city}](/places/${slug(l.city_key)}/lists)`]),
  ].join('\n');
  return {
    title: l.title,
    description,
    image: l.cover_url ?? undefined,
    ld: [{ '@context': 'https://schema.org', '@type': 'ItemList', name: l.title, numberOfItems: items.length, itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.name, ...(href(it.place_key) ? { url: href(it.place_key) } : {}) })) }],
    body,
  };
}

/** City sub-pages the app draws itself: no server copy (yet), so they get the plain shell. */
const CITY_SUBPAGES = new Set(['guide', 'areas', 'events', 'see-and-do', 'eat-and-drink', 'stays', 'trips', 'things-to-do', 'days', 'lists', 'experiences', 'people', 'day-trips']);

async function pageFor(path: string): Promise<Page | null> {
  const p = path.replace(/\/+$/, '').split('/').filter(Boolean).map((s) => decodeURIComponent(s));
  linking = { claims: new Map(), self: path.replace(/\/+$/, '') };
  if (p[0] === 'how-to' && p.length === 2) return howtoPage(p[1]);
  if (p[0] === 'rewards' && p[1] === 'learn' && p.length === 3) return learnPage(p[2]);
  if (p[0] === 'airports' && p.length === 2) return airportPage(p[1]);
  if (p[0] === 'airlines' && p.length === 2) return airlinePage(p[1]);
  if (p[0] === 'news' && p.length === 2) return newsPage(p[1]);
  if (p[0] === 'places' && p[2] === 'guide' && p.length === 3) return cityGuidePage(p[1].toLowerCase());
  if (p[0] === 'countries' && p[2] === 'guide' && p.length === 3) return countryGuidePage(p[1].toLowerCase());
  if (p[0] === 'places' && p.length === 2) return cityPage(p[1].toLowerCase());
  if (p[0] === 'places' && p.length === 3 && !CITY_SUBPAGES.has(p[2])) return placePage(p[1].toLowerCase(), p[2]);
  if (p[0] === 'lists' && p.length === 2) return listPage(p[1]);
  return null;
}

let shell: { html: string; at: number } | null = null;

/** The app's index.html from this same deployment (kept for a minute while the function is warm). */
async function appShell(origin: string): Promise<string | null> {
  if (shell && Date.now() - shell.at < 60_000) return shell.html;
  try {
    const res = await fetch(`${origin}/index.html`);
    if (!res.ok) return null;
    shell = { html: await res.text(), at: Date.now() };
    return shell.html;
  } catch {
    return null;
  }
}

/** The <head> tags and the hidden article for a page. Exported for the local check script. */
export async function renderPage(html: string, origin: string, path: string): Promise<string> {
  const page = await pageFor(path);
  if (!page) return html;
  const clean = path.replace(/\/+$/, '');
  const url = `${origin}${clean}`;
  const description = metaDescription(page.description) ?? '';
  const crumbs = page.crumbs ?? crumbsFor(clean, page.title);
  const ld = [siteLd(origin), ...page.ld, breadcrumbLd(crumbs, origin)].map((d) => JSON.stringify(d).replace(/</g, '\\u003c'));
  const head = [
    `<title>${esc(page.title)} · ${SITE}</title>`,
    `<meta name="description" content="${esc(description)}">`,
    `<link rel="canonical" href="${esc(url)}">`,
    `<meta property="og:type" content="${page.type ?? 'article'}">`,
    `<meta property="og:title" content="${esc(page.title)}">`,
    `<meta property="og:description" content="${esc(description)}">`,
    `<meta property="og:url" content="${esc(url)}">`,
    page.image ? `<meta property="og:image" content="${esc(page.image)}">` : '',
    `<meta name="twitter:card" content="${page.image ? 'summary_large_image' : 'summary'}">`,
    ...ld.map((j) => `<script type="application/ld+json" data-page-ld>${j}</script>`),
  ]
    .filter(Boolean)
    .join('\n    ');
  const nav = `<nav aria-label="Breadcrumb"><ol>${crumbs.map((c) => `<li><a href="${esc(c.path)}">${esc(c.name)}</a></li>`).join('')}</ol></nav>`;
  const article = `<div id="ssr">${nav}<main><article>\n${page.body}\n</article></main></div>`;
  return html
    .replace(/<title>[\s\S]*?<\/title>/i, '')
    .replace(/\s*<meta [^>]*data-default[^>]*>/gi, '')
    .replace(/<\/head>/i, `    ${head}\n  </head>`)
    .replace(/<div id="root"><\/div>/i, `${article}\n    <div id="root"></div>`);
}

export async function GET(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const origin = `${url.protocol}//${url.host}`;
  const html = await appShell(origin);
  if (!html) return Response.redirect(`${origin}/`, 302);
  const path = url.searchParams.get('p') ?? '/';
  return new Response(await renderPage(html, origin, path), {
    headers: {
      'content-type': 'text/html; charset=utf-8',
      // The data ships with each deploy; cache at the edge for an hour.
      'cache-control': 'public, s-maxage=3600, stale-while-revalidate=86400',
    },
  });
}
