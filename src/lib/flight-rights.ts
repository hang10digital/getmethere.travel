/**
 * What a traveller may be owed when a flight is delayed or cancelled: EU261, the UK's copy of it, and the US DOT
 * refund rule, worked out from the route, airline and delay. A plain guide, not legal advice: airlines can refuse
 * for "extraordinary circumstances" (weather, air traffic control strikes, security), and the person checks the
 * official page. Rules checked December 2026 (RULES_CHECKED). The EU agreed changes to EU261 in 2026 that aren't in
 * force yet; revisit this file when they are.
 */
import { airlineInfo } from './airline-guide';
import { AIRLINE_FULL } from './airline-guide-full';
import { airportByCode } from './flight-times';
import { kmBetweenAirports } from './travel-stats';

export const RULES_CHECKED = 'December 2026';

/** EU member states plus Iceland, Norway, Liechtenstein and Switzerland, where EU261 applies. Outermost regions use their own codes (RE, GP, MQ, GF, YT, MF) too. */
const EU = new Set(
  'AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE IS NO LI CH RE GP MQ GF YT MF'.split(' '),
);
/** Airlines licensed in the EU/EEA/Switzerland (the main ones, by IATA code). */
const EU_AIRLINES = new Set(
  'LH AF KL IB AZ SK AY EI TP LX OS SN LO A3 FR W6 VY UX DY D8 FI HV TO EW DE BT OK RO OU LG EN V7 I2 YW NT X3 4U WK EC 2L QS SX HG XQ JU'.split(' '),
);
/** UK-licensed airlines. */
const UK_AIRLINES = new Set('BA VS U2 LS BY T3 LM'.split(' '));

export type RightsRule = {
  key: 'eu261' | 'uk261' | 'us';
  title: string;
  /** One or two sentences: does it apply and what it means for this flight. */
  summary: string;
  /** Cash compensation per person, when the rule gives one and the delay/cancellation qualifies. */
  amount?: string;
  /** Whether this flight's delay or cancellation looks like it qualifies right now. */
  qualifies: boolean;
  points: string[];
  link: { label: string; url: string };
};

export type RightsInput = {
  from?: string;
  to?: string;
  airlineCode?: string | null;
  /** Arrival delay in minutes, if known (falls back to the departure delay). */
  arrivalDelay?: number;
  cancelled?: boolean;
};

const country = (code?: string) => airportByCode(code)?.country ?? null;

/** EU261 band by distance. */
function euBand(km: number | null, intraEu: boolean): { eur: number; band: string } {
  if (km !== null && km <= 1500) return { eur: 250, band: 'up to 1,500 km' };
  if (intraEu || (km !== null && km <= 3500)) return { eur: 400, band: intraEu && (km ?? 0) > 3500 ? 'within the EU over 1,500 km' : '1,500 to 3,500 km' };
  return { eur: 600, band: 'over 3,500 km' };
}
function ukBand(km: number | null): { gbp: number; band: string } {
  if (km !== null && km <= 1500) return { gbp: 220, band: 'up to 1,500 km' };
  if (km !== null && km <= 3500) return { gbp: 350, band: '1,500 to 3,500 km' };
  return { gbp: 520, band: 'over 3,500 km' };
}

export function flightRights(f: RightsInput): RightsRule[] {
  const a = country(f.from);
  const b = country(f.to);
  const al = (f.airlineCode ?? '').toUpperCase();
  const km = kmBetweenAirports(f.from, f.to);
  const late = f.arrivalDelay ?? 0;
  const out: RightsRule[] = [];
  const kmText = km !== null ? `${Math.round(km).toLocaleString('en-US')} km` : 'this distance';

  // EU261: leaving the EU on any airline, or arriving in the EU on an EU airline.
  const euDeparts = !!a && EU.has(a);
  const euArrivesOnEu = !!b && EU.has(b) && EU_AIRLINES.has(al);
  if (euDeparts || euArrivesOnEu) {
    const { eur, band } = euBand(km, euDeparts && !!b && EU.has(b));
    const qualifies = !!f.cancelled || late >= 180;
    out.push({
      key: 'eu261',
      title: 'EU flight rules (EU261)',
      summary: f.cancelled
        ? `This flight is covered. For a cancellation with less than 14 days' notice you can pick a refund or a new flight, and may also be owed €${eur} each.`
        : late >= 180
          ? `This flight is covered and landed ${Math.floor(late / 60)}h+ late, so you may be owed €${eur} each (${kmText}, ${band}).`
          : `This flight is covered. If you land 3 hours or more late you may be owed €${eur} each (${kmText}, ${band}).`,
      amount: `€${eur}`,
      qualifies,
      points: [
        'Counts by when the doors open at your final destination, 3 hours or more late.',
        'From 2 hours late (by distance) the airline must give meals, drinks and a way to call, and a hotel if you’re stuck overnight.',
        '5 hours or more late: you can drop the trip and get a refund.',
        'Not owed for "extraordinary circumstances" like storms, air traffic control strikes or security alerts. Technical faults and crew shortages usually do count.',
        eur === 600 ? 'Can be halved if they rebook you and you land within 4 hours of the original time.' : 'Can be halved if they rebook you and you land within 2 or 3 hours of the original time.',
      ],
      link: { label: 'EU air passenger rights', url: 'https://europa.eu/youreurope/citizens/travel/passenger-rights/air/index_en.htm' },
    });
  }

  // UK261: leaving the UK on any airline, or arriving in the UK on a UK or EU airline.
  const ukDeparts = a === 'GB';
  const ukArrives = b === 'GB' && (UK_AIRLINES.has(al) || EU_AIRLINES.has(al));
  if (ukDeparts || ukArrives) {
    const { gbp, band } = ukBand(km);
    out.push({
      key: 'uk261',
      title: 'UK flight rules (UK261)',
      summary: f.cancelled
        ? `This flight is covered. For a late cancellation you can pick a refund or a new flight, and may also be owed £${gbp} each.`
        : late >= 180
          ? `This flight is covered and landed 3h+ late, so you may be owed £${gbp} each (${kmText}, ${band}).`
          : `This flight is covered. If you land 3 hours or more late you may be owed £${gbp} each (${kmText}, ${band}).`,
      amount: `£${gbp}`,
      qualifies: !!f.cancelled || late >= 180,
      points: [
        'Works like the EU rules: 3 hours late at your final destination, care (meals, hotel) from 2 hours.',
        'Not owed for "extraordinary circumstances" like bad weather or air traffic control.',
      ],
      link: { label: 'UK CAA: delays and cancellations', url: 'https://www.caa.co.uk/Passengers/Resolving-Travel-Problems/Delays-and-cancellations/' },
    });
  }

  // US DOT: any flight to, from or within the US.
  const usTouch = a === 'US' || b === 'US';
  if (usTouch) {
    const domestic = a === 'US' && b === 'US';
    const hours = domestic ? 3 : 6;
    const significant = !!f.cancelled || late >= hours * 60;
    out.push({
      key: 'us',
      title: 'US refund rule (DOT)',
      summary: f.cancelled
        ? 'Cancelled: if you choose not to fly on what they offer instead, the airline must refund you in cash (or your card), not just a voucher.'
        : significant
          ? `That’s a "significant delay" (${hours}h+ ${domestic ? 'within the US' : 'on an international flight'}): if you choose not to fly, you’re owed a full cash refund.`
          : `If it ends up ${hours}h+ late (${domestic ? 'within the US' : 'international'}) and you choose not to fly, you’re owed a cash refund.`,
      qualifies: significant,
      points: [
        'The US has no cash payout for delays by law. Refunds are for when you don’t travel.',
        'Taking the rebooked flight or a voucher means no refund for that flight.',
        'Refunds are due within 7 business days to a card, 20 days otherwise.',
        'Many US airlines promise meal vouchers and hotels for delays they cause. The DOT dashboard lists who promises what.',
      ],
      link: { label: 'DOT delay and cancellation dashboard', url: 'https://www.transportation.gov/airconsumer/airline-cancellation-delay-dashboard' },
    });
  }
  return out;
}

/** Where to claim: the airline's own site when we know it, else its page here. */
export function claimLink(airlineCode?: string | null): { label: string; url: string } | null {
  const code = (airlineCode ?? '').toUpperCase();
  if (!code) return null;
  const full = AIRLINE_FULL[code];
  const name = airlineInfo(code)?.name ?? code;
  if (full?.site) return { label: `Claim on ${name}’s website`, url: full.site };
  return airlineInfo(code) ? { label: `${name}: contacts and guide`, url: `/airlines/${code}` } : null;
}

/** The how-to, the same for every rule. */
export const CLAIM_STEPS = [
  'Keep your boarding pass, booking email and receipts for food, hotels and taxis.',
  'Ask the airline staff for the reason for the delay, and write down what they say.',
  'Claim directly on the airline’s website or by email. It’s free; a claims company does it for you but keeps 30 to 35% of what you’re paid.',
  'If they say no or don’t answer within about 8 weeks, go to the national body for that country (or file a DOT complaint for US flights).',
];
