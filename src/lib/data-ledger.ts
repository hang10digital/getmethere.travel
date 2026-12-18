/**
 * The ledger: every hand-written record on the site, with how sure we are of it, its source and when it
 * was checked. Built from the data files themselves, so it can't drift from them.
 *
 * Used by the re-check job (api/data-recheck.ts, which copies it into data_records each run), the
 * Friday weekly-slot script (scripts/data-health/queue.mjs) and Admin → Data health. Pages don't import
 * this file: it pulls in every data file. They use data-trust.ts instead.
 *
 * Backfill rules (December 2026), kept honest:
 *   - A record with its own official (tier 1) link, checked against it: verified.
 *   - A record whose file names the dated sources it was checked against, but with no link of its own:
 *     sourced. So is anything from a tier 2 reference (Wikipedia, Passport Index, points sites).
 *   - Written from memory or "public sources" with nothing named: unverified, hidden where HIDE_UNVERIFIED says.
 * Catalog places and city events live in the database; data-health.sql grades them there.
 */
import { GUIDE_SEEDS } from './guides-data';
import { AIRLINE_FULL } from './airline-guide-full';
import { airlineLight } from './airline-guide-light';
import { airlineConfidence, airlineInfo, airlineListCodes } from './airline-guide';
import { AIRLINE_LIST_CHECKED, wikidataUrl } from './airline-list';
import { AIRPORT_DETAILS } from './airport-details-data';
import { airportConfidence, airportInfo, guideCodes } from './airport-guide';
import { AIRPORT_WORLD as W_AB } from './airport-world-ab';
import { AIRPORT_WORLD as W_CD } from './airport-world-cd';
import { AIRPORT_WORLD as W_EFG } from './airport-world-efg';
import { AIRPORT_WORLD as W_HIJ } from './airport-world-hij';
import { AIRPORT_WORLD as W_KL } from './airport-world-kl';
import { AIRPORT_WORLD as W_MNO } from './airport-world-mno';
import { AIRPORT_WORLD as W_PQR } from './airport-world-pqr';
import { AIRPORT_WORLD as W_ST } from './airport-world-st';
import { AIRPORT_WORLD as W_UVWXYZ } from './airport-world-uvwxyz';
import { cityAirport } from './airport-to-city';
import { CARD_GUIDES } from './card-guides';
import { CARD_OFFERS } from './card-offers';
import { countryByCode } from './countries';
import { COUNTRY_FACTS } from './country-facts';
import { COUNTRY_GUIDE_SEEDS } from './country-guides-data';
import { countryHref } from './country-links';
import type { DataKind } from './data-trust';
import { ENTRY_CHECKED, ENTRY_CODES, entryFor } from './entry-rules';
import { ENTRY_MATRIX, ENTRY_MATRIX_DATE } from './entry-matrix';
import { HOTEL_BRANDS } from './hotel-brand-data';
import { NEWS } from './news-data';
import { brandSlug, hotelBrandConfidence, subBrandConfidence, subBrandSources } from './hotel-brands';
import { SUB_BRANDS, SUB_BRANDS_READ } from './hotel-sub-brand-data';
import { BUILT_IN_LOUNGES } from './lounges';
import { REWARDS } from './rewards-data';
import { REWARDS_READ, REWARDS_READS } from './rewards-reads';
import { confidenceOfTier, pickSource, tierOf, type Confidence } from './source-tiers';
import { SWEET_SPOTS, SWEET_SPOTS_READ } from './sweet-spots';
import { BONUSES_CHECKED, LIVE_BONUSES } from './transfer-bonuses';
import { CARD_TRIP_PERKS } from './trip-cards';
import { CARDS_READ, CARD_READS, cardSources, perkSources } from './card-reads';
import { LEARN } from './rewards-learn';
import { MORE_LEARN } from './rewards-learn-more';
import { ALL_HOWTOS, howtoConfidence, howtoKind } from './travel-howtos';
import { addedSource, loungeConfidence, readConfidence, withAddedSource } from './data-trust';
import { CARDS } from './wallet';

export type LedgerRecord = {
  kind: DataKind;
  key: string;
  label: string;
  /** The page it shows on. */
  path: string;
  confidence: Confidence;
  /** The record's own source link, when it has one. */
  sourceUrl?: string;
  /** Named sources without a link ("checked against Roame, AwardHack"), or why it's unverified. */
  sourceNote?: string;
  /** When it was last checked, as written in the file (ISO date or "December 2026"). */
  checked?: string;
  /** Words the source page should still contain; the re-check looks for them (any one of each group). */
  expect?: string[];
  /** Where to change it. */
  file: string;
};

/** An airport's Wikidata item from the bundled open airport data (airport-world-*.ts). */
let wikidataIds: Map<string, string> | null = null;
function wikidataOf(code: string): string | undefined {
  if (!wikidataIds) {
    wikidataIds = new Map();
    for (const part of [W_AB, W_CD, W_EFG, W_HIJ, W_KL, W_MNO, W_PQR, W_ST, W_UVWXYZ])
      for (const line of part.split('\n')) {
        const f = line.split('|');
        if (f[0] && f[7]) wikidataIds.set(f[0], f[7]);
      }
  }
  return wikidataIds.get(code);
}

const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];

/** "December 2026", "2026-12" or "2026-12-15" as an ISO date (first of the month when only a month is known). */
export function isoChecked(s: string | undefined): string | null {
  if (!s) return null;
  const t = s.trim().toLowerCase();
  let m = /^(\d{4})-(\d{2})(?:-(\d{2}))?/.exec(t);
  if (m) return `${m[1]}-${m[2]}-${m[3] ?? '01'}`;
  m = /^(?:(\d{1,2}) )?([a-z]+) (\d{4})$/.exec(t);
  if (m) {
    const mo = MONTHS.indexOf(m[2]) + 1;
    if (mo > 0) return `${m[3]}-${String(mo).padStart(2, '0')}-${String(m[1] ?? 1).padStart(2, '0')}`;
  }
  return null;
}

const byLink = (url: string | undefined, fallback: Confidence): Confidence => {
  const c = url ? confidenceOfTier(tierOf(url)) : 'unverified';
  return c !== 'unverified' ? c : fallback;
};

/** Every hand-written record. Cheap enough to run per request on the server (a few thousand rows). */
export function ledger(): LedgerRecord[] {
  const out: LedgerRecord[] = [];

  for (const l of BUILT_IN_LOUNGES) {
    out.push({
      kind: 'lounge',
      key: l.id,
      label: `${l.name}, ${l.airport} ${l.terminal}`,
      path: `/lounges/${l.id}`,
      confidence: loungeConfidence(l),
      sourceUrl: l.sourceUrl,
      sourceNote: l.checked ? l.source : 'Starter list written from lounge guides without links (Dec 2026).',
      checked: l.checked,
      expect: [l.name.replace(/^The /, '').split(/[ ,]/)[0], l.terminal.replace(/^Terminal /, '')],
      file: l.checked && !l.sourceUrl ? 'src/lib/lounges-more-data.ts' : 'src/lib/lounges.ts',
    });
  }

  const details = new Map(AIRPORT_DETAILS.map((d) => [d.code, d]));
  const airportCodes = [...new Set([...guideCodes(), ...details.keys()])];
  for (const code of airportCodes) {
    const a = airportInfo(code);
    const d = details.get(code);
    out.push({
      kind: 'airport',
      key: code,
      label: a ? `${a.name} (${code})` : code,
      path: `/airports/${code}`,
      confidence: airportConfidence(code),
      sourceUrl: d?.site.url ?? (wikidataOf(code) ? `https://www.wikidata.org/wiki/${wikidataOf(code)}` : undefined),
      sourceNote: d
        ? 'Airport’s own site, airline pages and Wikipedia airline tables (14 Dec 2026).'
        : `Listed (Level 1): name, codes, map pin, elevation, website and home airlines from OurAirports and Wikidata; intro built from those facts${cityAirport(code) ? '; into-town ways read on operator pages (airport-to-city.ts)' : ''}.`,
      checked: d ? '2026-12-14' : '2026-12-15',
      expect: d ? [code] : undefined,
      file: d ? 'src/lib/airport-details-data.ts' : 'src/lib/airport-guide-data.ts',
    });
  }

  for (const code of [...new Set([...airlineListCodes(), ...Object.keys(AIRLINE_FULL)])]) {
    const a = airlineInfo(code);
    const full = AIRLINE_FULL[code];
    const light = airlineLight(code);
    if (a?.basic && a.wikidata) {
      // Basic list: codes, country, hubs, site and program from Wikidata (tier 2), alliance from the alliances' lists.
      out.push({
        kind: 'airline',
        key: code,
        label: a.name,
        path: `/airlines/${code}`,
        confidence: airlineConfidence(code),
        sourceUrl: wikidataUrl(a.wikidata),
        sourceNote: 'Basic facts from Wikidata; alliance from Star Alliance/oneworld/SkyTeam member lists. No write-up yet.',
        checked: AIRLINE_LIST_CHECKED,
        expect: [a.icao ?? code],
        file: 'src/lib/airline-list-data.ts',
      });
      continue;
    }
    out.push({
      kind: 'airline',
      key: code,
      label: a?.name ?? code,
      path: `/airlines/${code}`,
      confidence: airlineConfidence(code),
      sourceUrl: full?.read ? full.sources?.[0]?.url : (full?.site ?? light?.site),
      sourceNote: full?.read
        ? `Full guide read fact by fact on ${full.sources?.length ?? 0} pages, the airline’s own first.`
        : full ? 'Airline’s own fare, bag and loyalty pages (Dec 2026).' : 'Summary written from general sources; only the website and cabins were checked.',
      checked: full?.read ?? full?.checked,
      expect: a?.loyalty ? [a.loyalty.split(' ')[0]] : undefined,
      file: full ? 'src/lib/airline-guide-full.ts' : 'src/lib/airline-guide-data.ts',
    });
  }

  // City and neighbourhood guides (guides-data.ts): written in Dec 2026 from official and encyclopaedic
  // pages, but no links were saved, so they're unverified until a pass lists their sources.
  for (const [key, g] of Object.entries(GUIDE_SEEDS)) {
    const [city, area] = key.split('|');
    const slug = (x: string) => x.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    out.push({
      kind: 'city-guide',
      key,
      label: g.title ?? `${area ? `${area} (${city})` : city} guide`,
      path: area ? `/places/${slug(city)}/areas/${area}/guide` : `/places/${slug(city)}/guide`,
      confidence: 'unverified',
      sourceNote: 'Written from official and encyclopaedic pages (Dec 2026); sources not saved yet.',
      checked: g.updated,
      file: 'src/lib/guides-data.ts',
    });
  }

  for (const b of HOTEL_BRANDS) {
    const c = hotelBrandConfidence(b.id);
    out.push({
      kind: 'hotel-brand',
      key: b.id,
      label: b.name,
      path: `/hotel-brands/${b.id}`,
      confidence: c,
      sourceNote: c === 'sourced' ? 'Full guide checked against the group’s own pages and fact sheets (Dec 2026); no link saved.' : 'Summary written from general sources without links.',
      checked: c === 'sourced' ? 'December 2026' : undefined,
      file: c === 'sourced' ? 'src/lib/hotel-group-guide-full.ts' : 'src/lib/hotel-brand-data.ts',
    });
    for (const name of b.brands) {
      if (!SUB_BRANDS[name]) continue;
      out.push({
        kind: 'hotel-sub-brand',
        key: name,
        label: `${name} (${b.name})`,
        path: `/hotel-brands/${b.id}/${brandSlug(name)}`,
        confidence: subBrandConfidence(name),
        ...(subBrandSources(name).length
          ? { sourceUrl: subBrandSources(name)[0], sourceNote: `Summary checked against ${subBrandSources(name).length === 1 ? 'one page' : `${subBrandSources(name).length} pages`}, the group’s own brand list first.`, checked: SUB_BRANDS_READ }
          : { sourceNote: 'Summary written from general sources without links.' }),
        file: 'src/lib/hotel-sub-brand-data.ts',
      });
    }
  }

  for (const r of REWARDS) {
    out.push({
      kind: 'rewards',
      key: r.id,
      label: r.name,
      path: `/rewards/${r.id}`,
      // Guides re-read against the pages in rewards-reads.ts carry them; the rest were written from the
      // program's pages without a list of them kept.
      confidence: withAddedSource('rewards', r.id, REWARDS_READS[r.id] ? readConfidence(REWARDS_READS[r.id], REWARDS_READ) : 'sourced'),
      sourceUrl: REWARDS_READS[r.id]?.[0]?.url ?? r.site,
      sourceNote: REWARDS_READS[r.id] ? 'Program’s or bank’s own pages first, then the dated pages listed in rewards-reads.ts.' : 'Program’s own pages and news releases, cross-checked with dated points sites.',
      checked: REWARDS_READS[r.id] ? REWARDS_READ : r.checked,
      expect: [r.name.split(' ')[0]],
      file: 'src/lib/rewards-data.ts',
    });
  }

  const cardLabel = (id: string) => {
    const c = CARDS.find((x) => x.id === id);
    return c ? (c.name.startsWith(c.issuer) ? c.name : `${c.issuer} ${c.name}`) : id;
  };
  for (const g of CARD_GUIDES) {
    out.push({
      kind: 'card',
      key: g.id,
      label: cardLabel(g.id),
      path: `/rewards/cards/${g.id}`,
      // Read on the issuer's card page (and the pages in card-reads.ts) on CARDS_READ.
      confidence: CARD_READS[g.id] ? readConfidence(cardSources(g.id, g.site, ''), CARDS_READ) : 'sourced',
      sourceUrl: g.site,
      sourceNote: CARD_READS[g.id] ? 'Issuer card page first, then the pages listed in card-reads.ts.' : 'Dated write-ups named in the file.',
      checked: CARD_READS[g.id] ? CARDS_READ : g.checked,
      file: 'src/lib/card-guides*.ts',
    });
  }
  for (const [id, o] of Object.entries(CARD_OFFERS)) {
    const site = CARD_GUIDES.find((g) => g.id === id)?.site;
    // Offers read on the issuer's own page that day are verified; the rest come from dated roundups.
    const onIssuerPage = !!site && o.checked === CARDS_READ;
    out.push({
      kind: 'card-offer',
      key: id,
      label: `${cardLabel(id)} welcome offer`,
      path: `/rewards/cards/${id}`,
      confidence: onIssuerPage ? readConfidence([{ url: site }], o.checked) : 'sourced',
      sourceUrl: onIssuerPage ? site : undefined,
      sourceNote: onIssuerPage ? 'Read on the issuer’s own card page.' : 'Dated roundups named in card-offers.ts (the issuer shows each person their own offer).',
      checked: o.checked,
      file: 'src/lib/card-offers.ts',
    });
  }
  for (const id of Object.keys(CARD_TRIP_PERKS)) {
    const site = CARD_GUIDES.find((g) => g.id === id)?.site;
    const pages = site ? perkSources(id, site) : [];
    out.push({
      kind: 'card-perk',
      key: id,
      label: `${cardLabel(id)} trip cover`,
      path: `/rewards/cards/${id}`,
      confidence: pages.length ? readConfidence(pages, CARDS_READ) : 'sourced',
      sourceUrl: pages[pages.length - 1]?.url,
      sourceNote: 'Issuer card page and benefit guides, plus dated write-ups listed in card-reads.ts.',
      checked: pages.length ? CARDS_READ : 'December 2026',
      file: 'src/lib/trip-cards.ts',
    });
  }
  for (const b of LIVE_BONUSES) {
    out.push({
      kind: 'transfer-bonus',
      key: `${b.from}>${b.to}>${b.ends}`,
      label: `${b.bonus}% ${b.from} to ${b.to}, ends ${b.ends}`,
      path: '/rewards/bonuses',
      confidence: b.sources?.length ? readConfidence(b.sources, BONUSES_CHECKED) : 'sourced',
      sourceUrl: b.sources?.[0]?.url,
      sourceNote: 'Banks show bonuses only after sign-in, so two dated trackers that agree are listed.',
      checked: BONUSES_CHECKED,
      file: 'src/lib/transfer-bonuses.ts',
    });
  }
  for (const s of SWEET_SPOTS) {
    out.push({
      kind: 'sweet-spot',
      key: s.id,
      label: s.title,
      path: '/rewards/sweet-spots',
      confidence: withAddedSource('sweet-spot', s.id, readConfidence(s.sources, SWEET_SPOTS_READ)),
      sourceUrl: s.sources[0]?.url,
      checked: SWEET_SPOTS_READ,
      file: 'src/lib/sweet-spots.ts',
    });
  }

  for (const h of ALL_HOWTOS) {
    const compare = howtoKind(h) === 'compare';
    out.push({
      kind: howtoKind(h),
      key: h.id,
      label: h.title,
      path: `/how-to/${h.id}`,
      confidence: howtoConfidence(h),
      sourceUrl: h.read ? h.sources?.[0]?.url : undefined,
      sourceNote: h.read && h.sources?.length
        ? `${h.sources.length} pages read on ${h.read}, listed at the end of the article.`
        : compare ? 'Prices and rules with a checked month but no sources saved.' : 'Advice written by us; no sources saved.',
      checked: h.read ?? h.checked,
      file: 'src/lib/travel-howtos*.ts',
    });
  }

  // Points how-tos (Rewards → How-tos): sourced when they list the pages their facts were read on.
  for (const g of LEARN) {
    const first = g.sources?.[0]?.url;
    out.push({
      kind: 'points-howto',
      key: g.id,
      label: g.title,
      path: `/rewards/learn/${g.id}`,
      confidence: withAddedSource('points-howto', g.id, readConfidence(g.sources, g.checked)),
      sourceUrl: first ?? addedSource('points-howto', g.id)?.url,
      sourceNote: g.sources?.length ? `Checked against ${g.sources.map((s) => s.label).join('; ')}.` : 'Advice written by us; no sources saved.',
      checked: g.checked ?? addedSource('points-howto', g.id)?.checked ?? g.updated,
      file: MORE_LEARN.some((m) => m.id === g.id) ? 'src/lib/rewards-learn-more.ts' : 'src/lib/rewards-learn.ts',
    });
  }

  for (const code of ENTRY_CODES) {
    const r = entryFor(code);
    const name = countryByCode(code)?.name ?? code;
    out.push({
      kind: 'entry-rule',
      key: code,
      label: `${name}: entry for US passports`,
      path: countryHref(code),
      confidence: r?.source && r.read ? readConfidence([r.source, r.link, r.also].filter((x) => !!x), r.read) : byLink(r?.link?.url, 'sourced'),
      sourceUrl: r?.source?.url ?? r?.link?.url,
      sourceNote: 'State Department country pages and the country’s own e-visa sites.',
      checked: r?.read ?? ENTRY_CHECKED,
      file: 'src/lib/entry-rules.ts',
    });
  }
  for (const code of Object.keys(ENTRY_MATRIX)) {
    out.push({
      kind: 'entry-matrix',
      key: code,
      label: `${countryByCode(code)?.name ?? code} passport`,
      path: '/settings/travel',
      confidence: 'sourced',
      sourceUrl: 'https://github.com/imorte/passport-index-data',
      sourceNote: 'Passport Index data (passportindex.org).',
      checked: ENTRY_MATRIX_DATE,
      file: 'src/lib/entry-matrix.ts',
    });
  }
  for (const code of Object.keys(COUNTRY_FACTS)) {
    out.push({
      kind: 'country',
      key: code,
      label: countryByCode(code)?.name ?? code,
      path: countryHref(code),
      confidence: 'sourced',
      sourceNote: 'Encyclopaedic sources (Dec 2026); no links saved.',
      checked: 'December 2026',
      file: 'src/lib/country-facts.ts',
    });
  }
  for (const [key, g] of Object.entries(COUNTRY_GUIDE_SEEDS)) {
    const code = key.replace(/^country:/, '');
    out.push({
      kind: 'country-guide',
      key: code,
      label: g.title ?? `${countryByCode(code)?.name ?? code} travel guide`,
      path: `${countryHref(code)}/guide`,
      confidence: 'sourced',
      sourceNote: 'Official tourism, government and encyclopaedic sources (Dec 2026); no links saved.',
      checked: g.updated,
      file: 'src/lib/country-guides-data.ts',
    });
  }
  for (const n of NEWS) {
    // Graded by its best source (official > trusted publication > other); every source is listed on the post.
    const best = pickSource(n.sources.map((s) => ({ ...s, date: n.date })));
    out.push({
      kind: 'news',
      key: n.id,
      label: n.title,
      path: `/news/${n.id}`,
      confidence: byLink(best?.url, 'unverified'),
      sourceUrl: best?.url,
      sourceNote: n.sources.map((s) => s.label).join('; '),
      checked: n.checked ?? n.date,
      file: 'src/lib/news-data.ts',
    });
  }
  // Sources the weekly re-check added for records whose files have no place for a link (data-sources.ts).
  for (const r of out) {
    const added = addedSource(r.kind, r.key);
    if (!added) continue;
    r.confidence = withAddedSource(r.kind, r.key, r.confidence);
    r.sourceUrl = added.url;
    r.checked = added.checked;
    r.sourceNote = 'Source added by the weekly re-check.';
  }
  return out;
}

/** Counts by kind and level, for Admin → Data health and the PR notes. */
export function ledgerCounts(rows = ledger()) {
  const out: Partial<Record<DataKind, Record<Confidence, number>>> = {};
  for (const r of rows) {
    const c = (out[r.kind] ??= { verified: 0, sourced: 0, unverified: 0 });
    c[r.confidence]++;
  }
  return out;
}
