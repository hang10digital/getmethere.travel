/**
 * Carry-on suitcases and luggage warranties, read on LUGGAGE_READ: bag sizes, weights and prices from each brand's
 * own product page, warranties from each brand's own warranty page (Samsonite's from Luggage Pros, a Samsonite
 * dealer, as samsonite.com blocks readers). Behind "Carry-on luggage compared" (/how-to/carry-on-luggage-compared).
 * No React here, so server code can import it.
 */
import { bagFits, CARRY_ON_LIMITS, CM_PER_IN } from './carry-on';

export const LUGGAGE_READ = '2026-12-18';

export type CarryOnBag = {
  brand: string;
  name: string;
  /** Outside size in inches as the brand lists it (tallest side first). */
  inches: [number, number, number];
  /** Expanded depth in inches, when the bag expands. */
  expanded?: number;
  /** Whether the brand says wheels and handles are included in the size. */
  wheelsIn: boolean;
  lb: number;
  litres: string;
  /** List price in US dollars on LUGGAGE_READ. */
  price: number;
  shell: 'Hard' | 'Soft';
  wheels: string;
  url: string;
};

export const CARRY_ON_BAGS: CarryOnBag[] = [
  { brand: 'Monos', name: 'Carry-On', inches: [22, 14, 9], wheelsIn: true, lb: 6.6, litres: '39.9', price: 275, shell: 'Hard', wheels: 'Four spinner wheels', url: 'https://monos.com/products/carry-on' },
  { brand: 'Away', name: 'The Carry-On', inches: [22, 14.4, 9.1], wheelsIn: true, lb: 7.5, litres: '41', price: 275, shell: 'Hard', wheels: 'Four spinner wheels', url: 'https://www.awaytravel.com/suitcases/carry-on' },
  { brand: 'Travelpro', name: 'Platinum Elite 21" Expandable Carry-On Spinner', inches: [23.5, 14.5, 9], expanded: 11, wheelsIn: true, lb: 7.8, litres: '46', price: 390, shell: 'Soft', wheels: 'Eight spinner wheels', url: 'https://travelpro.com/products/platinum-elite-21-expandable-carry-on-spinner' },
  { brand: 'Briggs & Riley', name: 'Baseline Essential 22" Carry-On Expandable Spinner', inches: [22, 14, 9], expanded: 11.5, wheelsIn: false, lb: 10, litres: '37–48', price: 729, shell: 'Soft', wheels: 'Four spinner wheels', url: 'https://briggs-riley.com/products/essential-carry-on-spinner' },
];

export const kgFromLb = (lb: number) => Math.round((lb / 2.2046) * 10) / 10;
export const cmFromIn = (d: number[]) => d.map((v) => Math.round(v * CM_PER_IN * 10) / 10);

/** US airlines (from carry-on.ts) whose carry-on limit this bag meets on the brand's listed size. */
export function usAirlinesFor(bag: number[]): string[] {
  return CARRY_ON_LIMITS.filter((a) => bagFits(bag, a.carryOn)).map((a) => a.name);
}

export type Warranty = {
  brand: string;
  length: string;
  covers: string;
  airline: string;
  excludes: string;
  shipping: string;
  url: string;
  source: string;
};

export const WARRANTIES: Warranty[] = [
  {
    brand: 'Briggs & Riley',
    length: 'Life of the bag',
    covers: 'Any repair that keeps the bag working',
    airline: 'Yes: not excluded (file with the airline first if you like)',
    excludes: 'Cosmetic wear, cleaning, loss or theft, sun and water damage',
    shipping: 'You pay to send it; return is free',
    url: 'https://www.briggs-riley.com/pages/lifetime-guarantee',
    source: 'Briggs & Riley: lifetime guarantee',
  },
  {
    brand: 'Travelpro',
    length: 'Lifetime for defects',
    covers: 'Defects in wheels, zippers, handles and more',
    airline: 'Yes, under the Trusted Companion Promise; how long depends on the collection',
    excludes: 'Normal wear and tear',
    shipping: 'Covered for airline damage repairs',
    url: 'https://www.travelpro.com/pages/travelpro-built-for-a-lifetime-limited-warranty',
    source: 'Travelpro: Built for a Lifetime warranty',
  },
  {
    brand: 'Away',
    length: '5 years free, then repairs for a fee',
    covers: 'Defects and damage from rough travel; up to one replacement',
    airline: 'Yes, for 5 years (bags bought from April 14, 2026)',
    excludes: 'Cosmetic damage; bags and accessories get 1 year',
    shipping: 'Free',
    url: 'https://www.awaytravel.com/warranty',
    source: 'Away: LifetimeCare',
  },
  {
    brand: 'Monos',
    length: 'Lifetime on wheels, locks and handles',
    covers: 'Defects in wheels, locks and handles',
    airline: 'Only with a paid plan ($35 or $115), added within 30 days',
    excludes: 'Cosmetic damage',
    shipping: 'Not stated',
    url: 'https://monos.com/pages/lifetime-warranty',
    source: 'Monos: lifetime warranty',
  },
  {
    brand: 'Samsonite',
    length: 'Lifetime, 10 or 3 years, by collection',
    covers: 'Defects in materials and workmanship',
    airline: 'No: airline damage is excluded',
    excludes: 'Airline handling, wear and tear, misuse',
    shipping: 'Not stated',
    url: 'https://www.luggagepros.com/pages/samsonite-warranty',
    source: 'Luggage Pros: Samsonite warranty',
  },
];
