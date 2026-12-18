/**
 * "What we'd pack": a few well-reviewed products on our gear guides, linked to Amazon with our Associates tag.
 *
 * Links are built here, never pasted: a pick stores its Amazon product ID (ASIN), or a search when the product comes
 * in sizes/colours we can't pin to one ID, and `amazonUrl` adds the tag. Swapping a product = change one line.
 * Rules (Mark, 2026-12-18): only products with strong independent reviews (keep the `reviews` link), no prices
 * (Amazon only allows prices from its own API), and every page that shows picks shows AMAZON_DISCLOSURE.
 */
import type { LineIconName } from '@/components/line-icon';
import { plugVerdict, type Power, voltageVerdict } from '@/lib/power-data';

/** Amazon Associates store/tracking ID. Public by design: it appears in every link. */
export const AMAZON_TAG = 'ec805-20';

/** Required wording (Amazon Associates Operating Agreement). Shown wherever picks are. */
export const AMAZON_DISCLOSURE = 'As an Amazon Associate we earn from qualifying purchases. It costs you nothing extra, and we only pick things with strong independent reviews.';

/** When the picks were last checked (product still sold, reviews still good). Recheck in the weekly slot. */
export const GEAR_CHECKED = 'Dec 2026';

export type GearPick = {
  name: string;
  /** One line on why it's the one we'd pack. */
  why: string;
  icon: LineIconName;
  /** Amazon product ID, e.g. B095BJFBW9. */
  asin?: string;
  /** Amazon search words, for products sold in several sizes under many IDs. */
  search?: string;
  /** An independent review that backs the pick. */
  reviews: { label: string; url: string };
};

/** https://www.amazon.com/dp/<ASIN>?tag=… or https://www.amazon.com/s?k=…&tag=… */
export function amazonUrl(p: Pick<GearPick, 'asin' | 'search'>): string {
  if (p.asin) return `https://www.amazon.com/dp/${encodeURIComponent(p.asin)}?tag=${AMAZON_TAG}`;
  return `https://www.amazon.com/s?k=${encodeURIComponent(p.search ?? '')}&tag=${AMAZON_TAG}`;
}

const P = {
  adapter: {
    name: 'EPICKA universal travel adapter',
    why: 'One block for 150+ countries (US, UK, EU, AU plugs) with USB-C and USB-A ports, so one wall socket charges everything.',
    icon: 'plug',
    asin: 'B095BJFBW9',
    reviews: { label: 'T3 review', url: 'https://www.t3.com/home-living/travel/epicka-ta-105-max-world-travel-adapter-review-the-perfect-solution-for-globetrotters' },
  },
  powerBank: {
    name: 'Anker Nano power bank (10,000 mAh, built-in USB-C cable)',
    why: 'About two phone charges, well under the 100 Wh carry-on limit, and the cable is built in so you can’t forget it.',
    icon: 'phone',
    asin: 'B0C9CJKCH3',
    reviews: { label: 'Trusted Reviews', url: 'https://www.trustedreviews.com/reviews/anker-nano-power-bank-30w' },
  },
  charger: {
    name: 'Anker Nano II 65W USB-C charger (715)',
    why: 'Small enough for a pocket and fast enough for a laptop, so it replaces the phone, tablet and laptop bricks. Works on any voltage.',
    icon: 'plug',
    asin: 'B08T5QN2TR',
    reviews: { label: 'Pack Hacker review', url: 'https://packhacker.com/travel-gear/anker/nano-ii-65w' },
  },
  cubes: {
    name: 'Gonex compression packing cubes',
    why: 'A zip around each cube squeezes clothes down, so a carry-on holds a week and stays tidy when security opens it.',
    icon: 'luggage',
    asin: 'B073B3YHX4',
    reviews: { label: 'Pack Hacker review', url: 'https://packhacker.com/travel-gear/gonex/compression-packing-cubes/' },
  },
  scale: {
    name: 'Etekcity digital luggage scale',
    why: 'Weigh the bag at home and at the hotel before the flight back. It pays for itself the first time it saves an overweight fee.',
    icon: 'luggage',
    asin: 'B00NW62PCA',
    reviews: { label: 'TODAY review', url: 'https://www.today.com/shop/etekcity-digital-luggage-scale-review-t253406' },
  },
  airtag: {
    name: 'Apple AirTag (4 pack)',
    why: 'Drop one in each checked bag and you can see where it is from your phone, which also helps the airline find it.',
    icon: 'pin',
    asin: 'B0GJTXVN9Z',
    reviews: { label: 'Apple', url: 'https://www.apple.com/airtag/' },
  },
  carryOn: {
    name: 'Travelpro Maxlite 5 carry-on spinner',
    why: 'One of the lightest carry-ons that still fits US airline size limits, from the brand flight crews use. Pick the 21" carry-on size.',
    icon: 'luggage',
    search: 'Travelpro Maxlite 5 21 inch carry-on spinner',
    reviews: { label: 'BestReviews', url: 'https://bestreviews.com/best-travelpro-carry-on-luggage' },
  },
  pillow: {
    name: 'Trtl travel pillow',
    why: 'A wrap with a hidden brace that holds your head up instead of a bulky ring. Packs flat.',
    icon: 'moon',
    asin: 'B00LB7REBE',
    reviews: { label: 'CNN Underscored review', url: 'https://amp.cnn.com/cnn/cnn-underscored/reviews/trtl-travel-pillow' },
  },
  mask: {
    name: 'Manta sleep mask',
    why: 'Fully blacks out cabin lights with no pressure on your eyes, so you can sleep on a day flight or in a bright hotel.',
    icon: 'moon',
    asin: 'B07PRG2CQY',
    reviews: { label: 'SmarterTravel review', url: 'https://www.smartertravel.com/manta-sleep-mask-review-a-100-percent-blackout-mask-for-light-sleepers/' },
  },
  headphones: {
    name: 'Sony WH-1000XM5 noise-cancelling headphones',
    why: 'Takes out engine drone so long flights are far less tiring, with about 30 hours of battery.',
    icon: 'sun',
    asin: 'B09XS7JWHH',
    reviews: { label: 'RTINGS review', url: 'https://rtings.com/headphones/reviews/sony/wh-1000xm5-wireless' },
  },
  ukAdapter: {
    name: 'Ceptics Type G adapter (UK, Ireland, Hong Kong), 2 pack',
    why: 'Grounded, takes two US plugs plus two USB ports, so one hotel socket charges a phone, watch and laptop.',
    icon: 'plug',
    asin: 'B07QF18Q6W',
    reviews: { label: 'Digital Camera World on Ceptics', url: 'https://www.digitalcameraworld.com/reviews/ceptics-70w-world-travel-plug-adapter-review' },
  },
  euAdapter: {
    name: 'Ceptics European adapter combo (Type C + E/F)',
    why: 'Both European plug shapes in one set: the slim Type C fits every socket, the round E/F one holds heavier plugs firmly.',
    icon: 'plug',
    asin: 'B07TXRGW5K',
    reviews: { label: 'Digital Camera World on Ceptics', url: 'https://www.digitalcameraworld.com/reviews/ceptics-70w-world-travel-plug-adapter-review' },
  },
  auAdapter: {
    name: 'Ceptics Type I adapter (Australia, NZ, China), 2 pack',
    why: 'The angled Type I pins, with two US sockets and USB on each, small enough to leave in a bag.',
    icon: 'plug',
    asin: 'B07V7XPSXM',
    reviews: { label: 'Digital Camera World on Ceptics', url: 'https://www.digitalcameraworld.com/reviews/ceptics-70w-world-travel-plug-adapter-review' },
  },
  converter: {
    name: 'BESTEK 250W voltage converter',
    why: 'Only for things whose label says 120 V alone, like some shavers and toothbrush chargers. Not for hair dryers: pack a dual-voltage one.',
    icon: 'plug',
    asin: 'B07R2JMHQR',
    reviews: { label: 'Rolling Stone', url: 'https://www.rollingstone.com/product-recommendations/lifestyle/best-voltage-converter-transformer-travel-adapter-1064363/' },
  },
} satisfies Record<string, GearPick>;

/** Picks per page: how-to id (/how-to/<id>) or tool path (/resources/tools/<x>). 2–3 each. */
export const GEAR_PICKS: Record<string, GearPick[]> = {
  'adapters-and-power-banks': [P.adapter, P.powerBank, P.charger],
  '/resources/tools/plugs': [P.adapter, P.charger, P.powerBank],
  'phones-and-esims': [P.powerBank, P.charger, P.adapter],
  'phone-plans-abroad': [P.powerBank, P.charger],
  'esim-providers': [P.powerBank, P.charger],
  '/resources/tools/phone-abroad': [P.powerBank, P.charger],
  'packing-light': [P.cubes, P.carryOn, P.scale],
  'carry-on-sizes': [P.carryOn, P.cubes],
  'carry-on-luggage-compared': [P.carryOn, P.cubes],
  'carry-on-rules': [P.powerBank, P.cubes],
  'checked-bag-fees': [P.scale, P.airtag],
  '/resources/tools/bag-fees': [P.scale, P.airtag],
  'lost-luggage': [P.airtag, P.scale],
  'long-haul-flights': [P.pillow, P.mask, P.headphones],
  'jet-lag': [P.mask, P.pillow],
};

export const gearPicksFor = (key: string): GearPick[] => GEAR_PICKS[key] ?? [];

/** US/Canada-style plugs (A, B): the single-country adapters on Amazon US take these. */
const usStyle = (p: Power) => p.plugs.some((x) => x === 'A' || x === 'B');

/**
 * Plug checker picks for the two countries picked: the right single-country adapter (plus a universal one for
 * multi-country trips), a voltage converter when the voltage jumps up, else a charger that works on any voltage.
 * When the plugs already fit: no adapter, just charging gear.
 */
export function plugPicks(home: Power, dest: Power): { picks: GearPick[]; intro: string } {
  const plug = plugVerdict(home, dest);
  const volts = voltageVerdict(home, dest);
  const second = volts === 'higher' ? P.converter : P.charger;
  if (plug === 'fits') return { picks: [P.charger, P.powerBank], intro: 'Your plugs fit there, so no adapter. These two still earn their place in the bag.' };
  let own: GearPick | null = null;
  if (usStyle(home)) {
    if (dest.plugs.includes('G')) own = P.ukAdapter;
    else if (dest.plugs.includes('I')) own = P.auAdapter;
    else if (dest.plugs.some((x) => x === 'C' || x === 'E' || x === 'F')) own = P.euAdapter;
  }
  const picks = own ? [own, P.adapter, second] : [P.adapter, second, P.powerBank];
  const intro = own
    ? 'The adapter for this trip, a universal one if you’re visiting more countries, and ' + (volts === 'higher' ? 'a converter for 120 V-only things.' : 'a charger that works on any voltage.')
    : 'One adapter that covers this country and most others, plus ' + (volts === 'higher' ? 'a converter for things that only take your home voltage.' : 'charging gear.');
  return { picks, intro };
}
