/**
 * How much we trust a source, by its web address. One list per tier, so adding a domain is one line.
 *
 * - Tier 1, official: the airline, airport, hotel group, card issuer, lounge network, a government, or the
 *   venue's own site. A fact confirmed on a tier 1 page, with the link saved, is "verified".
 * - Tier 2, reference: encyclopaedias and open data (Wikipedia, Wikidata, OpenStreetMap), established travel
 *   and points publications, and dated trackers. A fact from one of these is "sourced".
 * - Tier 3, hint: blogs, forums, Reddit, review sites and AI answers. Never enough on their own: they only move
 *   a record up the re-check queue. Any address not on the lists below counts as tier 3.
 *
 * When two sources disagree, the higher tier wins, then the newer date (pickSource). Links that travellers
 * send with a correction go through the same tiers.
 */

export type Tier = 1 | 2 | 3;
export type Confidence = 'verified' | 'sourced' | 'unverified';

export const CONFIDENCE_LABEL: Record<Confidence, string> = {
  verified: 'Verified',
  sourced: 'Sourced',
  unverified: 'Unverified',
};

/** Official sites. A domain here also covers its subdomains (news.delta.com counts as delta.com). */
export const TIER_1: string[] = [
  // Governments and official travel bodies (any .gov / .gov.xx / .gouv.xx / .europa.eu also counts, see below)
  'travel.state.gov', 'cbp.gov', 'tsa.gov', 'transportation.gov', 'faa.gov', 'gov.uk', 'canada.ca', 'smartraveller.gov.au', 'europa.eu', 'iata.org', 'icao.int',
  // US airlines
  'aa.com', 'united.mediaroom.com', 'delta.com', 'united.com', 'southwest.com', 'alaskaair.com', 'jetblue.com', 'hawaiianairlines.com',
  'flyfrontier.com', 'spirit.com', 'suncountry.com', 'allegiantair.com',
  // Other airlines
  'aircanada.com', 'westjet.com', 'aeromexico.com', 'volaris.com', 'copaair.com', 'avianca.com', 'latamairlines.com',
  'britishairways.com', 'virginatlantic.com', 'iberia.com', 'aerlingus.com', 'airfrance.com', 'airfrance.us', 'klm.com',
  'lufthansa.com', 'lufthansagroup.com', 'boeing.com', 'airbus.com', 'embraer.com', 'swiss.com', 'austrian.com', 'brusselsairlines.com', 'flysas.com', 'finnair.com', 'tap.pt', 'flytap.com',
  'turkishairlines.com', 'emirates.com', 'qatarairways.com', 'etihad.com', 'singaporeair.com', 'cathaypacific.com',
  'jal.co.jp', 'ana.co.jp', 'koreanair.com', 'evaair.com', 'china-airlines.com', 'qantas.com', 'airnewzealand.com',
  'airindia.com', 'thaiairways.com', 'malaysiaairlines.com', 'ryanair.com', 'easyjet.com', 'wizzair.com', 'vueling.com',
  'norwegian.com', 'icelandair.com', 'condor.com', 'saudia.com', 'ethiopianairlines.com', 'flysaa.com',
  'oneworld.com', 'staralliance.com', 'skyteam.com',
  // Airports
  'san.org', 'atl.com', 'dfwairport.com', 'flydenver.com', 'flychicago.com', 'flylax.com', 'jfkairport.com',
  'laguardiaairport.com', 'newarkairport.com', 'panynj.gov', 'flysfo.com', 'portseattle.org', 'mccarran.com',
  'harryreidairport.com', 'orlandoairports.net', 'miami-airport.com', 'fly2houston.com', 'massport.com', 'mspairport.com',
  'metroairport.com', 'phl.org', 'skyharbor.com', 'cltairport.com', 'slcairport.com', 'flypdx.com', 'flyreagan.com',
  'flydulles.com', 'rdu.com', 'heathrow.com', 'gatwickairport.com', 'dublinairport.com', 'schiphol.nl', 'aena.es',
  'adr.it', 'flughafen-zuerich.ch', 'frankfurt-airport.com', 'munich-airport.de', 'parisaeroport.fr', 'istairport.com',
  'dubaiairports.ae', 'dohahamadairport.com', 'changiairport.com', 'hongkongairport.com', 'airport.kr', 'taoyuan-airport.com',
  'narita-airport.jp', 'tokyo-haneda.com', 'sydneyairport.com.au', 'torontopearson.com', 'yvr.ca', 'admtl.com',
  'yyc.com', 'flyeia.com', 'yow.ca', 'malaysiaairports.com.my', 'newdelhiairport.in', 'airports.co.za', 'aicm.com.mx',
  // Lounge networks and card issuers
  'prioritypass.com', 'loungekey.com', 'americanexpress.com', 'chase.com', 'capitalone.com', 'citi.com', 'bilt.com',
  'bankofamerica.com', 'wellsfargo.com', 'usbank.com', 'barclaycardus.com', 'discover.com', 'schwab.com',
  // Phone carriers and eSIM sellers (own prices and plan rules)
  'verizon.com', 'att.com', 't-mobile.com', 'fi.google.com', 'airalo.com', 'holafly.com', 'saily.com', 'nomadesim.com', 'ubigi.com', 'apple.com',
  // Hotel groups and programs
  'marriott.com', 'hilton.com', 'hyatt.com', 'ihg.com', 'accor.com', 'all.accor.com', 'wyndhamhotels.com', 'choicehotels.com',
  'bestwestern.com', 'radissonhotels.com', 'fourseasons.com', 'mandarinoriental.com', 'shangri-la.com', 'peninsula.com',
  'aman.com', 'sonesta.com', 'omnihotels.com', 'melia.com', 'minorhotels.com', 'preferredhotels.com', 'iprefer.com',
  // Rail and transit operators, and the official sites of the passes they sell
  'heathrowexpress.com', 'iledefrance-mobilites.fr', 'trenitalia.com', 'keisei.co.jp', 'tokyo-monorail.co.jp', 'keikyu.co.jp',
  'mtr.com.hk', 'transportnsw.info', 'rta.ae', 'japanrailpass.net', 'jr-central.co.jp', 'smart-ex.jp', 'sbb.ch', 'eurail.com', 'amtrak.com',
  // Rental car companies and their toll programs
  'enterprise.com', 'nationalcar.com', 'alamo.com', 'hertz.com', 'avis.com', 'budget.com', 'sixt.com', 'europcar.com', 'platepass.com',
  // Luggage brands (own sizes, prices and warranties)
  'monos.com', 'awaytravel.com', 'travelpro.com', 'briggs-riley.com', 'samsonite.com',
  // Tourism boards and venues (a venue's own site is tier 1 for its own facts; add it here when used)
  'japan.travel', 'myswitzerland.com', 'parisjetaime.com',
  'visitcalifornia.com', 'sandiego.org', 'tatnews.org', 'nps.gov', 'si.edu', 'unesco.org', 'whc.unesco.org',
  // Product makers, for their own specs (gear guides)
  'anker.com', 'apple.com', 'travelpro.com', 'humangear.com', 'eaglecreek.com', 'loopearplugs.com', 'sony.co.uk', 'sony.com',
];

/** Reference works, open data and established publications. */
export const TIER_2: string[] = [
  'wikipedia.org', 'wikidata.org', 'wikimedia.org', 'wikivoyage.org', 'openstreetmap.org', 'britannica.com',
  'thepointsguy.com', 'onemileatatime.com', 'frequentmiler.com', 'nerdwallet.com', 'awardwallet.com', 'upgradedpoints.com',
  'thriftytraveler.com', 'bankrate.com', 'cnbc.com', 'forbes.com', 'insideflyer.com', 'pointhound.com', 'roame.travel',
  'awardhack.com', 'going.com', '10xtravel.com', 'uscreditcardguide.com', 'thepointsparty.com', 'viewfromthewing.com',
  'afar.com', 'lonelyplanet.com', 'cntraveler.com', 'travelandleisure.com', 'timeout.com', 'nytimes.com', 'theguardian.com',
  'bbc.com', 'bbc.co.uk', 'reuters.com', 'apnews.com', 'simpleflying.com', 'aviationweek.com', 'routesonline.com',
  'passportindex.org', 'github.com/imorte/passport-index-data', 'loungebuddy.com', 'seatguru.com', 'flightradar24.com',
  'aerodatabox.com', 'ourairports.com',
  // Travel and aviation news (travel news posts)
  'travelpulse.com', 'skift.com', 'businesstraveller.com', 'executivetraveller.com', 'milelion.com', 'princeoftravel.com', 'axios.com', 'cnn.com', 'cbsnews.com', 'nbcnews.com', 'abcnews.go.com', 'usatoday.com', 'goodmorningamerica.com', 'euronews.com', 'pbs.org', 'air-journal.fr', 'tiqets.com', 'google.com/maps', 'maps.google.com',
  // Local public media and newspapers (city events)
  'irishtimes.com', 'which.co.uk', 'consumerreports.org', 'law.cornell.edu', 'japan-guide.com', 'ekitan.com', 'kpbs.org', 'sandiegouniontribune.com', 'timesofsandiego.com', 'nbcsandiego.com', 'nbclosangeles.com', 'latimes.com',
  'voiceofsandiego.org', 'sfchronicle.com', 'chicagotribune.com', 'washingtonpost.com', 'npr.org',
  // Product testers (gear guides)
  't3.com', 'trustedreviews.com', 'techradar.com', 'tomsguide.com', 'packhacker.com', 'outdoorgearlab.com', 'rtings.com', 'engadget.com', 'digitalcameraworld.com', 'rollingstone.com', 'smartertravel.com', 'today.com', 'pirg.org', 'khaleejtimes.com',
];

/** Never enough alone. Listed so the form can say so; anything unknown is tier 3 too. */
export const TIER_3_EXAMPLES: string[] = [
  'reddit.com', 'tripadvisor.com', 'yelp.com', 'flyertalk.com', 'quora.com', 'medium.com', 'blogspot.com', 'wordpress.com',
  'tiktok.com', 'instagram.com', 'youtube.com', 'facebook.com', 'chatgpt.com', 'perplexity.ai',
];

/** A known blog, forum, social or review site (tier 3 by name, not just because it's unlisted). */
export function isHintSite(url: string): boolean {
  const h = hostOf(url);
  return !!h && listHas(TIER_3_EXAMPLES, h.host, h.path);
}

/** The host and path of a link, lower case, without "www.". Null when it isn't a web address. */
export function hostOf(url: string | undefined | null): { host: string; path: string } | null {
  if (!url) return null;
  try {
    const u = new URL(/^https?:\/\//i.test(url.trim()) ? url.trim() : `https://${url.trim()}`);
    if (!/^https?:$/.test(u.protocol) || !u.hostname.includes('.')) return null;
    return { host: u.hostname.toLowerCase().replace(/^www\./, ''), path: u.pathname.toLowerCase() };
  } catch {
    return null;
  }
}

const listHas = (list: string[], host: string, path: string) =>
  list.some((d) => {
    const [dh, ...rest] = d.split('/');
    const dp = rest.length ? `/${rest.join('/')}` : '';
    const hostOk = host === dh || host.endsWith(`.${dh}`);
    return hostOk && (!dp || path.startsWith(dp));
  });

/** Government domains anywhere: .gov, .gov.uk, .gob.mx, .gouv.fr, .go.jp, .govt.nz, .mil. */
const GOV = /(^|\.)(gov|mil)(\.[a-z]{2})?$|(^|\.)(gouv|gob|go|govt|gv)\.[a-z]{2}$/;

/** The tier of one link. */
export function tierOf(url: string | undefined | null): Tier {
  const h = hostOf(url);
  if (!h) return 3;
  if (GOV.test(h.host) || listHas(TIER_1, h.host, h.path)) return 1;
  if (listHas(TIER_2, h.host, h.path)) return 2;
  return 3;
}

/** What a source of this tier makes a record worth. */
export const confidenceOfTier = (t: Tier | null | undefined): Confidence => (t === 1 ? 'verified' : t === 2 ? 'sourced' : 'unverified');

export type SourceRef = { url?: string; date?: string };

/** Of several sources, the one to trust: higher tier first, then the newer date. */
export function pickSource<T extends SourceRef>(sources: T[]): T | null {
  const ranked = sources
    .filter((s) => s.url)
    .map((s) => ({ s, tier: tierOf(s.url), date: s.date ?? '' }))
    .sort((a, b) => a.tier - b.tier || b.date.localeCompare(a.date));
  return ranked[0]?.s ?? null;
}

/** Plain words for the correction form: what a link will count as. */
export function tierNote(url: string): string {
  const t = tierOf(url);
  if (t === 1) return 'Official source: we can check your fix against it.';
  if (t === 2) return 'Trusted reference: we’ll check it against the official page.';
  return 'Thanks. Blogs, forums and review sites can’t confirm a fix on their own, so we’ll look for an official page.';
}

export const confidenceRank: Record<Confidence, number> = { unverified: 0, sourced: 1, verified: 2 };
