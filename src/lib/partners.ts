/**
 * Booking partners we can switch on without touching any screen.
 *
 * Every booking link goes through /api/go, which turns a brand's own URL into our Travelpayouts partner link.
 * So adding a program is: join it in Travelpayouts, make sure its host is in BRANDS (api/go.ts), and add its id
 * to EXPO_PUBLIC_PARTNERS in Vercel (comma separated, e.g. "getyourguide,viator"). Plans, place pages and AI
 * drafts then show its link where nothing better exists: a matched ticket page always comes first.
 *
 * Partners that are always on (Aviasales, Stay22, Tiqets, EconomyBookings) live in affiliate.ts / rental-cars.ts.
 */
export type PartnerKind = 'tours';

export type Partner = {
  id: string;
  kind: PartnerKind;
  /** The quiet link's words, e.g. "Find tours". */
  label: string;
  /** Where the link opens, for a thing to do and its town. */
  url: (what: string, where?: string) => string;
};

const q = (what: string, where?: string) => encodeURIComponent([what, where].filter(Boolean).join(' ').replace(/,/g, ' ').replace(/\s+/g, ' ').trim());

/** Programs ready to switch on, best first within a kind. Hosts must be in api/go.ts BRANDS. */
export const PARTNERS: Partner[] = [
  { id: 'getyourguide', kind: 'tours', label: 'Find tours', url: (w, c) => `https://www.getyourguide.com/s/?q=${q(w, c)}` },
  { id: 'viator', kind: 'tours', label: 'Find tours', url: (w, c) => `https://www.viator.com/searchResults/all?text=${q(w, c)}` },
];

const JOINED = new Set(
  (process.env.EXPO_PUBLIC_PARTNERS ?? '')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean),
);

/** The first joined partner of a kind, if any. */
export const partnerFor = (kind: PartnerKind): Partner | undefined => PARTNERS.find((p) => p.kind === kind && JOINED.has(p.id));
