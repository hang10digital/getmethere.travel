/**
 * The guide half of a brand page inside a hotel group (W Hotels in Marriott, Hampton in Hilton…): a
 * photo of one of its hotels where we have a good one, and the plain facts a guest asks first: is
 * breakfast free, are there kitchens, is it all-inclusive, are pets welcome.
 *
 * Photos are hand-picked from Wikimedia Commons (each one looked at), credited to the photographer with
 * its licence; some reuse the group hero when that hotel is of this brand. Facts checked December 2026
 * against the brands' own pages; "Most" where a franchised brand leaves it to each hotel.
 */
import { GROUP_GUIDES, type GroupHero } from './hotel-group-guide';

const H = (file: string, path: string, width: number, artist: string, license: string, caption: string): GroupHero => ({ file, path, width, artist, license, caption });

/** Brand name → photo. Group heroes of this brand are added below. */
const OWN_PHOTOS: Record<string, GroupHero> = {
  'W Hotels': H('Hotel W Barcelona (2).jpg', '0/07', 2323, 'Victoriano Javier Tornel García', 'CC BY-SA 2.0', 'W Barcelona'),
  'JW Marriott': H('JW Marriott MOA.jpg', 'f/fe', 3888, 'Tyler Vigen', 'CC BY 4.0', 'JW Marriott Minneapolis Mall of America'),
  'The Luxury Collection': H('Athens-Grande1.jpg', 'c/c3', 800, 'Salonica84', 'Public domain', 'Hotel Grande Bretagne, Athens'),
  'La Quinta': H('La Quinta hotel Lake George NY 2026-05-07 08-56-55.jpg', '0/05', 7453, 'G. Edward Johnson', 'CC BY 4.0', 'La Quinta, Lake George, New York'),
  'Days Inn': H('Days Inn in Gillette, Wyoming.jpg', '2/28', 5184, 'Mr. Satterly', 'CC0', 'Days Inn, Gillette, Wyoming'),
  Microtel: H('MicrotelJacksonville.JPG', 'c/c7', 2816, 'TPOLMike', 'CC BY-SA 3.0', 'Microtel Inn & Suites, Jacksonville'),
  'Venice Simplon-Orient-Express': H('Orient Express.jpg', 'f/f1', 4121, 'Epistola8', 'CC BY-SA 4.0', 'The Venice Simplon-Orient-Express'),
  'Copacabana Palace': H('Copacabana Palace - Rio de Janeiro - 20240709110621.jpg', '7/7a', 2992, 'Joalpe', 'CC BY-SA 4.0', 'Copacabana Palace, Rio de Janeiro'),
};

/** Group id → the brand its hero hotel belongs to. */
const HERO_BRAND: Record<string, string> = {
  marriott: 'St. Regis',
  hilton: 'Hilton',
  hyatt: 'Park Hyatt',
  ihg: 'Regent',
  accor: 'Raffles',
  minor: 'Anantara',
  melia: 'Paradisus',
  radisson: 'Radisson Collection',
  wyndham: 'Wyndham Grand',
  choice: 'Cambria',
  'best-western': 'Best Western Premier',
  rosewood: 'Rosewood',
  'shangri-la': 'Shangri-La',
  belmond: 'Cipriani',
  jumeirah: 'Jumeirah',
  aman: 'Aman',
};

export function brandPhoto(group: string, brand: string): GroupHero | undefined {
  if (OWN_PHOTOS[brand]) return OWN_PHOTOS[brand];
  return HERO_BRAND[group] === brand ? GROUP_GUIDES[group]?.hero : undefined;
}

export type BrandFacts = {
  /** 'yes' free at every hotel, 'most' at most hotels. */
  breakfast?: 'yes' | 'most';
  kitchens?: true;
  allInclusive?: true;
  adultsOnly?: true;
  pets?: string;
  /** One extra line a guest should know. */
  note?: string;
};

export const BRAND_FACTS: Record<string, BrandFacts> = {
  // Marriott
  Fairfield: { breakfast: 'yes' },
  'SpringHill Suites': { breakfast: 'yes', note: 'Rooms are studio-style suites with a separate sitting area.' },
  'Residence Inn': { breakfast: 'yes', kitchens: true },
  'TownePlace Suites': { breakfast: 'yes', kitchens: true },
  Element: { breakfast: 'yes', kitchens: true, pets: 'Pets welcome at most hotels.' },
  Aloft: { pets: 'Pets welcome at most hotels.' },
  'Design Hotels': { note: 'You earn and use Bonvoy points, but status perks don’t apply.' },
  // Hilton
  Hampton: { breakfast: 'yes' },
  Tru: { breakfast: 'yes' },
  Spark: { breakfast: 'yes' },
  'Homewood Suites': { breakfast: 'yes', kitchens: true },
  'Home2 Suites': { breakfast: 'yes', kitchens: true, pets: 'Pet-friendly.' },
  'Embassy Suites': { breakfast: 'yes', note: 'Every room is a two-room suite, breakfast is cooked to order, and there’s a free evening reception.' },
  // Hyatt
  'Hyatt Place': { breakfast: 'yes' },
  'Hyatt House': { breakfast: 'yes', kitchens: true },
  Secrets: { allInclusive: true, adultsOnly: true },
  Dreams: { allInclusive: true },
  // IHG
  'Holiday Inn Express': { breakfast: 'yes' },
  'Holiday Inn': { note: 'At many hotels kids 12 and under eat free from the kids’ menu with a paying adult.' },
  'Staybridge Suites': { breakfast: 'yes', kitchens: true },
  'Candlewood Suites': { kitchens: true },
  Kimpton: { pets: 'Pets welcome, with no pet fee.', note: 'A free evening social hour with wine at most hotels.' },
  // Accor
  Novotel: { note: 'Two children under 16 stay free in their parents’ room, with free breakfast.' },
  'Mövenpick': { note: 'Free chocolate every afternoon.' },
  Raffles: { note: 'Butler service at every hotel.' },
  Rixos: { allInclusive: true },
  // Minor
  Oaks: { kitchens: true },
  // Meliá
  Paradisus: { allInclusive: true },
  // Rosewood
  KHOS: { kitchens: true },
  // Wyndham
  'La Quinta': { breakfast: 'most' },
  'Days Inn': { breakfast: 'most' },
  'Super 8': { breakfast: 'most' },
  Microtel: { breakfast: 'most' },
  // Choice
  Comfort: { breakfast: 'yes' },
  'Quality Inn': { breakfast: 'yes' },
  'Sleep Inn': { breakfast: 'yes' },
  'Country Inn & Suites': { breakfast: 'yes' },
  // Best Western
  'Best Western': { breakfast: 'most' },
  'Best Western Plus': { breakfast: 'most' },
  'Sure Hotels': { breakfast: 'most' },
};

export const brandFacts = (name: string): BrandFacts => BRAND_FACTS[name] ?? {};
