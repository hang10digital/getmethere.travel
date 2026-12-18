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
    name: 'EPICKA TA-105 Max universal travel adapter (75W)',
    why: 'Slide-out plugs for Type A, C, G and I (150+ countries) and five USB ports (3 USB-C, 2 USB-A) sharing 75W, so one socket charges a laptop and phones. Not for India or South Africa (D/M).',
    icon: 'plug',
    asin: 'B0C9SP5XB1',
    reviews: { label: 'T3 review', url: 'https://www.t3.com/home-living/travel/epicka-ta-105-max-world-travel-adapter-review-the-perfect-solution-for-globetrotters' },
  },
  powerBank: {
    name: 'Anker Nano power bank (10,000 mAh, built-in USB-C cable)',
    why: '10,000 mAh (about 37 Wh, far under the 100 Wh carry-on limit), 215 g, with a USB-C cable built in so you can’t forget it.',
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
    name: 'Apple AirTag, 2nd generation (4 pack)',
    why: 'One in each checked bag shows you where it is on your iPhone, and you can share its location with 50+ airlines if the bag goes missing.',
    icon: 'pin',
    asin: 'B0GJTXVN9Z',
    reviews: { label: 'Apple', url: 'https://www.apple.com/airtag/' },
  },
  carryOn: {
    name: 'Travelpro Platinum Elite 21" carry-on spinner',
    why: 'Wirecutter’s and OutdoorGearLab’s top carry-on: tough fabric, steady magnetic wheels, and a warranty that covers airline damage once you register it.',
    icon: 'luggage',
    search: 'Travelpro Platinum Elite 21 inch expandable carry-on spinner',
    reviews: { label: 'OutdoorGearLab review', url: 'https://www.outdoorgearlab.com/reviews/travel/carry-on-luggage/travelpro-platinum-elite-carry-on' },
  },
  carryOnLight: {
    name: 'Travelpro Maxlite 5 21" carry-on spinner',
    why: 'At 5.4 lb one of the lightest wheeled carry-ons, for about $160. Small wheels, and it can tip over when packed full.',
    icon: 'luggage',
    search: 'Travelpro Maxlite 5 21 inch carry-on spinner',
    reviews: { label: 'OutdoorGearLab', url: 'https://outdoorgearlab.com/topics/travel/best-carry-on-luggage' },
  },
  freeform: {
    name: 'Samsonite Freeform 21" hardside spinner',
    why: 'OutdoorGearLab’s best-value hard case: 6.6 lb and roomy (41 L), but at 23 × 15 × 10 in it’s over strict 22 × 14 × 9 in limits.',
    icon: 'luggage',
    search: 'Samsonite Freeform 21 inch carry-on spinner',
    reviews: { label: 'OutdoorGearLab', url: 'https://outdoorgearlab.com/topics/travel/best-carry-on-luggage' },
  },
  bigBank: {
    name: 'Anker 20K power bank (87W, built-in USB-C cable)',
    why: '20,000 mAh (about 74 Wh, still under 100 Wh) and up to 65W from one port, enough to charge many laptops. Heavy at 439 g.',
    icon: 'phone',
    asin: 'B0CXDXP8VR',
    reviews: { label: 'TechRadar review', url: 'https://www.techradar.com/phones/phone-accessories/anker-20-000mah-87w-power-bank-review' },
  },
  magBank: {
    name: 'Anker MagGo 10K slim (Qi2, MagSafe)',
    why: 'Snaps on the back of an iPhone 12 or newer and charges at 15W with no cable; about 1.8 charges of an iPhone 15 Pro in TechRadar’s test.',
    icon: 'phone',
    asin: 'B0D7DKJ75M',
    reviews: { label: 'TechRadar review', url: 'https://techradar.com/phones/phone-accessories/anker-maggo-power-bank-10k-slim-review' },
  },
  cubesEagle: {
    name: 'Eagle Creek Pack-It Reveal compression cubes (S/M)',
    why: 'Light recycled ripstop with a mesh window and a lid that opens on three sides, so you see everything at a glance. Pricier than Gonex.',
    icon: 'luggage',
    asin: 'B0D5F6SPV3',
    reviews: { label: 'Pack Hacker review', url: 'https://packhacker.com/travel-gear/eagle-creek/pack-it-reveal-packing-cubes/' },
  },
  earplugs: {
    name: 'Loop Quiet 2 earplugs',
    why: 'Soft reusable silicone that sits flush for side sleepers, cuts about 14 dB (NRR), with four tip sizes and a case.',
    icon: 'moon',
    asin: 'B0D3V61JC8',
    reviews: { label: 'Tom’s Guide review', url: 'https://www.tomsguide.com/wellness/sleep-tech/loop-quiet-2-earplugs-review' },
  },
  smartTag: {
    name: 'Samsung Galaxy SmartTag2',
    why: 'The Android pick if you have a Samsung Galaxy phone: IP67, a replaceable battery Samsung rates at up to 500 days, and Ultra Wideband finding.',
    icon: 'pin',
    asin: 'B0CCBXRYRC',
    reviews: { label: 'Tom’s Guide review', url: 'https://tomsguide.com/tech/samsung-galaxy-smarttag-2-review' },
  },
  chipolo: {
    name: 'Chipolo POP',
    why: 'Works with Apple Find My or Google’s Find Hub, so it suits any phone (and mixed families). Very loud (120 dB), replaceable battery, no Ultra Wideband.',
    icon: 'pin',
    asin: 'B0DZXXB7KF',
    reviews: { label: 'Tom’s Guide review', url: 'https://www.tomsguide.com/tech/chipolo-pop-review' },
  },
  pillow: {
    name: 'Trtl travel pillow',
    why: 'A fleece wrap with a curved support inside that holds your head up, instead of a bulky ring. 4.5 oz, packs flat, machine-washable.',
    icon: 'moon',
    asin: 'B00LB7REBE',
    reviews: { label: 'CNN Underscored review', url: 'https://amp.cnn.com/cnn/cnn-underscored/reviews/trtl-travel-pillow' },
  },
  mask: {
    name: 'Manta sleep mask',
    why: 'Hollow eye cups block light around the nose and sides with no pressure on your eyes, so you can sleep on a day flight or in a bright room.',
    icon: 'moon',
    asin: 'B07PRG2CQY',
    reviews: { label: 'SmarterTravel review', url: 'https://www.smartertravel.com/manta-sleep-mask-review-a-100-percent-blackout-mask-for-light-sleepers/' },
  },
  headphones: {
    name: 'Sony WH-1000XM5 noise-cancelling headphones',
    why: 'Class-leading noise cancelling for engine drone and about 30 hours of battery with it on. They don’t fold flat, so the case is bulky.',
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

/** Every product we pick, by id. Gear guides (gear-guides.ts) list them by these ids in a `gear` block. */
export const GEAR = P;
export type GearId = keyof typeof P;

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
