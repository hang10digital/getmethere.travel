/**
 * The overview tables on Explore → Rewards → Airlines and Hotels: the three airline alliances (who's
 * in, which miles book them, which bank points reach those miles) and the big hotel programs side by
 * side. Bank links are worked out from the transfer lists in rewards-data.ts, so they stay in step.
 *
 * Alliance members checked December 2026 against each alliance's member list and 2026 news: ITA moved
 * to Star Alliance and Hawaiian joined oneworld in April 2026; SAS is in SkyTeam. Points expiry rules
 * from each program's own terms, checked December 2026.
 */
import { REWARDS } from './rewards-data';

export type AllianceRow = {
  name: string;
  /** The members most travellers fly, not the full list. */
  members: string[];
  /** Programs that book the alliance well: a rewards id when we have a guide, else a name. */
  programs: string[];
  note: string;
};

export const ALLIANCES: AllianceRow[] = [
  {
    name: 'Star Alliance',
    members: ['United', 'Air Canada', 'Lufthansa', 'Swiss', 'Austrian', 'ANA', 'Singapore', 'Turkish', 'TAP', 'EVA Air', 'Avianca', 'Copa', 'Air India', 'ITA'],
    programs: ['united', 'aeroplan', 'lifemiles', 'turkish', 'singapore', 'ana'],
    note: 'The biggest alliance. LifeMiles adds no fuel surcharges and Aeroplan adds few, so they’re the usual way in.',
  },
  {
    name: 'oneworld',
    members: ['American', 'Alaska', 'Hawaiian', 'British Airways', 'Iberia', 'Qatar', 'Cathay Pacific', 'JAL', 'Qantas', 'Finnair', 'Royal Air Maroc', 'Malaysia', 'Fiji Airways'],
    programs: ['american', 'alaska', 'british-airways', 'iberia', 'qatar', 'cathay', 'JAL Mileage Bank'],
    note: 'Strong for US flyers: American and Alaska both book Qatar, JAL and Cathay. Avios are shared by BA, Iberia, Aer Lingus and Qatar.',
  },
  {
    name: 'SkyTeam',
    members: ['Delta', 'Air France', 'KLM', 'Virgin Atlantic', 'Korean Air', 'Aeroméxico', 'SAS', 'China Airlines', 'Vietnam Airlines', 'Saudia', 'Kenya Airways'],
    programs: ['delta', 'flying-blue', 'virgin-atlantic', 'Aeroméxico Rewards'],
    note: 'Flying Blue’s monthly Promo Rewards and Virgin’s partner awards are often cheaper than Delta’s own prices.',
  },
];

const BANKS = ['chase-ur', 'amex-mr', 'capital-one-miles', 'citi-ty', 'bilt-points'] as const;
export const BANK_SHORT: Record<(typeof BANKS)[number], string> = { 'chase-ur': 'Chase', 'amex-mr': 'Amex', 'capital-one-miles': 'Capital One', 'citi-ty': 'Citi', 'bilt-points': 'Bilt' };

/** Banks whose points move into a program (by rewards id or partner name), with the ratio. */
export function banksInto(program: string): { bank: (typeof BANKS)[number]; ratio: string }[] {
  return BANKS.flatMap((b) => {
    const t = REWARDS.find((r) => r.id === b)?.transfers?.find((x) => x.to === program);
    return t ? [{ bank: b, ratio: t.ratio }] : [];
  });
}

/** Every bank that reaches at least one of the alliance's programs. */
export const banksForAlliance = (a: AllianceRow) => BANKS.filter((b) => a.programs.some((p) => banksInto(p).some((x) => x.bank === b)));

export type HotelRow = { id: string; worth: string; expiry: string; free: string };

/** Extra facts for the hotel comparison; tiers come from rewards-data. `free` is a short free-night rule for the table (the long one is in hotel-group-guide). */
export const HOTEL_ROWS: HotelRow[] = [
  { id: 'hyatt', free: 'No 5th night free, but a published chart. The Hyatt card adds a free night', worth: 'High: a published chart and low prices', expiry: 'After 24 months with no activity' },
  { id: 'marriott', free: '5 award nights for the points of 4. Cards add a yearly free night', worth: 'Low per point, prices move with demand', expiry: 'After 24 months with no activity' },
  { id: 'hilton', free: '5th night free on standard awards with status. Cards add free nights', worth: 'Low per point, prices move with demand', expiry: 'After 24 months with no activity' },
  { id: 'ihg', free: '4th night free with an IHG card. Some cards add a yearly free night', worth: 'Low per point, prices move with demand', expiry: 'After 12 months with no activity (not for elites)' },
  { id: 'accor', free: 'No award nights: 2,000 points take €40 off any stay', worth: 'Fixed: 2,000 points take €40 off', expiry: 'After 12 months with no activity' },
];

// ── Transfer chart ────────────────────────────────────────────────────────────────────────────────

export const BANK_IDS = BANKS;

export type ChartRow = { to: string; kind: 'airline' | 'hotel'; ratios: Partial<Record<(typeof BANKS)[number], string>> };

/** Hotel partners named only by text in the transfer lists. */
const HOTEL_NAMES = /hotel|hyatt|marriott|hilton|ihg|accor|wyndham|choice|prefer/i;

/** Every partner any bank transfers to, with each bank's ratio; airlines first, most banks first. */
export function transferChart(): ChartRow[] {
  const rows = new Map<string, ChartRow>();
  for (const b of BANKS) {
    for (const t of REWARDS.find((r) => r.id === b)?.transfers ?? []) {
      const r = REWARDS.find((x) => x.id === t.to);
      const kind: 'airline' | 'hotel' = r ? (r.kind === 'hotel' ? 'hotel' : 'airline') : HOTEL_NAMES.test(t.to) ? 'hotel' : 'airline';
      const row = rows.get(t.to) ?? { to: t.to, kind, ratios: {} };
      row.ratios[b] = t.ratio;
      rows.set(t.to, row);
    }
  }
  const count = (r: ChartRow) => Object.keys(r.ratios).length;
  return [...rows.values()].sort((a, b) => (a.kind === b.kind ? count(b) - count(a) : a.kind === 'airline' ? -1 : 1));
}

// ── Which points book this airline ────────────────────────────────────────────────────────────────

export type BookWay = { program: string; why: 'own' | 'alliance'; banks: { bank: (typeof BANKS)[number]; ratio: string }[] };

const ALLIANCE_ROW: Record<string, string> = { star: 'Star Alliance', oneworld: 'oneworld', skyteam: 'SkyTeam' };

/**
 * Programs that can book an airline: its own (by rewards guide, or its program's name), then its
 * alliance's best booking programs. Partners outside the alliances are left to each program's guide.
 */
export function waysToBook(code: string, alliance: string | undefined, ownName: string | undefined): BookWay[] {
  const ownGuide = REWARDS.find((r) => r.airlines?.includes(code));
  const own = ownGuide?.id ?? ownName;
  const out: BookWay[] = [];
  if (own) out.push({ program: own, why: 'own', banks: banksInto(own) });
  const row = alliance ? ALLIANCES.find((a) => a.name === ALLIANCE_ROW[alliance]) : undefined;
  for (const p of row?.programs ?? []) if (p !== own) out.push({ program: p, why: 'alliance', banks: banksInto(p) });
  return out;
}
