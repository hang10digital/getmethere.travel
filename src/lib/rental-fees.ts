/**
 * Rental car fees in the US, read on RENTAL_READ: toll programs, young renter and extra driver fees and loyalty
 * programs from each company's own pages (Enterprise, Hertz, Avis, National, PlatePass), with NerdWallet
 * (Oct 2026) where a company doesn't print its young renter fee. Who owns which brand: Wikipedia. Behind
 * "Rental car companies compared" (/how-to/rental-car-companies) and its extras check. No React here.
 */

export const RENTAL_READ = '2026-12-18';

export type TollPlan = {
  company: string;
  program: string;
  /** Fee for each day you drive through a toll (plus the tolls). */
  perUseDay: number;
  /** Highest fee per rental, when the company sets one. */
  maxFee?: number;
  /** Flat daily price for unlimited tolls, when offered: [low, high] by pick-up place. */
  unlimited?: [number, number];
  note: string;
};

export const TOLL_PLANS: TollPlan[] = [
  { company: 'Enterprise', program: 'TollPass', perUseDay: 4.95, maxFee: 34.65, note: '$4.95 a day you use a toll road, up to $34.65 a rental, plus the tolls.' },
  { company: 'Avis and Budget', program: 'e-Toll', perUseDay: 6.95, maxFee: 34.95, unlimited: [10.99, 25.99], note: '$6.95 a day you use a toll road, up to $34.95 a rental (Delaware, Illinois and Indiana rates), plus tolls at the cash rate. e-Toll Unlimited: $10.99–25.99 every rental day.' },
  { company: 'Hertz, Dollar and Thrifty', program: 'PlatePass', perUseDay: 9.99, unlimited: [9.99, 33.99], note: '$9.99–13.99 a day with tolls by pick-up state, plus tolls at the highest rate; no cap given. All-inclusive: $9.99 (Arizona) to $33.99 (New York) every rental day.' },
];

export type RentalCompany = {
  name: string;
  owner: string;
  minAge: string;
  /** Young renter fee a day for 21–24 (or 20–24), as printed or as the best dated estimate. */
  young: string;
  /** Rough number for the check, US dollars a day. */
  youngDay?: number;
  extraDriver: string;
  /** US dollars a day for a driver who isn't a spouse or partner, when printed. */
  driverDay?: number;
  spouseFree?: boolean;
  program: string;
  url: string;
};

export const RENTAL_COMPANIES: RentalCompany[] = [
  {
    name: 'Enterprise',
    owner: 'Enterprise Mobility (with National and Alamo)',
    minAge: '21 (18 in Michigan and New York)',
    young: 'About $25 a day, by location; New York $33.25, Michigan $15.50',
    youngDay: 25,
    extraDriver: '$15 a day ($5 in New York); spouse or domestic partner free',
    driverDay: 15,
    spouseFree: true,
    program: '',
    url: 'https://www.enterprise.com/en/help/faqs/car-rental-under-25.html',
  },
  {
    name: 'National',
    owner: 'Enterprise Mobility',
    minAge: '—',
    young: '—',
    extraDriver: 'Free for family and business associates of Emerald Club members',
    spouseFree: true,
    program: 'Emerald Club: pick any car on the Emerald Aisle and pay the midsize rate',
    url: 'https://www.nationalcar.com/en/emerald-club/benefits.html',
  },
  {
    name: 'Alamo',
    owner: 'Enterprise Mobility',
    minAge: '—',
    young: 'About $20 a day, by location (NerdWallet)',
    youngDay: 20,
    extraDriver: '—',
    program: '',
    url: 'https://www.nerdwallet.com/article/travel/avoided-paying-rental-car-underage-driver-fee',
  },
  {
    name: 'Hertz',
    owner: 'Hertz (with Dollar, Thrifty and Firefly)',
    minAge: '20 (18 in Michigan and New York, 19 in Alabama and Nebraska)',
    young: 'Set by location, up to $52 a day (NerdWallet); waived for AAA and USAA members aged 20–24',
    youngDay: 30,
    extraDriver: 'Free for Gold+ Rewards members',
    spouseFree: true,
    program: 'Gold+ Rewards: free, skip the counter at select locations',
    url: 'https://www.hertz.com/us/en/products-and-services/value-added-services/united-states/young-renters',
  },
  {
    name: 'Avis',
    owner: 'Avis Budget Group (with Budget, Payless and Zipcar)',
    minAge: '—',
    young: 'About $27 a day (NerdWallet)',
    youngDay: 27,
    extraDriver: '—',
    program: 'Avis Preferred: free, skip the counter',
    url: 'https://www.nerdwallet.com/travel/learn/the-guide-to-the-avis-preferred-loyalty-program',
  },
  {
    name: 'Budget',
    owner: 'Avis Budget Group',
    minAge: '—',
    young: '$27 a day (NerdWallet)',
    youngDay: 27,
    extraDriver: '—',
    program: '',
    url: 'https://www.nerdwallet.com/article/travel/avoided-paying-rental-car-underage-driver-fee',
  },
];

/** Loyalty program tiers, from each program's own page (Avis from NerdWallet, Oct 2026). */
export const RENTAL_PROGRAMS: { program: string; perk: string; next: string }[] = [
  { program: 'National Emerald Club', perk: 'Choose any midsize-or-above car on the Emerald Aisle for the midsize rate; no second driver fees for family', next: 'Executive: 12 rentals or 40 days a year; Executive Elite: 25 rentals or 85 days' },
  { program: 'Hertz Gold+ Rewards', perk: 'Free to join; skip the counter at select locations; free additional driver; 1 point a dollar', next: 'Five Star: 10 rentals or $2,000; President’s Circle: 15 rentals or $3,000' },
  { program: 'Avis Preferred', perk: 'Free to join; skip the counter; 1 point a dollar', next: 'Preferred Plus: 10 rentals or $4,000; President’s Club: 20 rentals or $6,000' },
];

/** What a toll program costs for this many toll days. */
export function tollFee(p: TollPlan, tollDays: number): number {
  const fee = p.perUseDay * tollDays;
  return Math.round((p.maxFee !== undefined ? Math.min(fee, p.maxFee) : fee) * 100) / 100;
}
