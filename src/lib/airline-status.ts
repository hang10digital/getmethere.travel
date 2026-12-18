/**
 * Elite status on the five biggest US airlines for the 2027 status year, read on STATUS_READ. Delta from its own
 * Medallion qualify, benefits and bag pages; Southwest from its own tiers guide; United, American and Alaska from
 * dated NerdWallet and The Points Guy guides (their own pages need JavaScript and wouldn't load). Behind "Airline
 * elite status compared" and its status checker (components/status-check.tsx).
 */

export const STATUS_READ = '2026-12-18';

export type StatusTier = {
  name: string;
  /** What it takes, in the program's own currency. */
  needs: string;
  /** The number for the checker, in `unit`. */
  at: number;
  /** Free checked bags on domestic flights. */
  bags: number;
  upgrades: string;
  alliance: string;
  lounges: string;
};

export type StatusProgram = { id: string; airline: string; code: string; unit: string; earn: string; year: string; tiers: StatusTier[]; note: string };

export const STATUS_PROGRAMS: StatusProgram[] = [
  {
    id: 'delta',
    airline: 'Delta',
    code: 'DL',
    unit: 'MQDs',
    earn: '1 MQD per $1 of Delta ticket price (Basic earns none), plus $2,500 a year and more from spending with Platinum and Reserve Amex cards.',
    year: 'January–December',
    tiers: [
      { name: 'Silver Medallion', needs: '$5,000 MQDs', at: 5000, bags: 1, upgrades: 'Unlimited upgrades, clearing 24 hours out', alliance: 'SkyTeam Elite', lounges: 'None' },
      { name: 'Gold Medallion', needs: '$10,000 MQDs', at: 10000, bags: 2, upgrades: 'Unlimited upgrades, clearing 72 hours out', alliance: 'SkyTeam Elite Plus', lounges: 'SkyTeam lounges on international trips' },
      { name: 'Platinum Medallion', needs: '$15,000 MQDs', at: 15000, bags: 3, upgrades: 'Unlimited upgrades, clearing 120 hours out', alliance: 'SkyTeam Elite Plus', lounges: 'SkyTeam lounges on international trips' },
      { name: 'Diamond Medallion', needs: '$28,000 MQDs', at: 28000, bags: 3, upgrades: 'Unlimited upgrades, 120 hours out, first in line', alliance: 'SkyTeam Elite Plus', lounges: 'SkyTeam lounges; Sky Club membership as a Choice Benefit' },
    ],
    note: 'Platinum picks 1 Choice Benefit and Diamond 3 (bonus miles, travel vouchers or upgrade certificates). International trips add one more free bag at every tier.',
  },
  {
    id: 'united',
    airline: 'United',
    code: 'UA',
    unit: 'PQPs',
    earn: '1 PQP per $1 spent on United flights, plus PQPs from United cards; at least 4 United flights a year.',
    year: 'January–December',
    tiers: [
      { name: 'Premier Silver', needs: '6,000 PQPs', at: 6000, bags: 1, upgrades: 'Upgrades on the day you fly', alliance: 'Star Alliance Silver', lounges: 'None' },
      { name: 'Premier Gold', needs: '12,000 PQPs', at: 12000, bags: 2, upgrades: 'Upgrades 48 hours out', alliance: 'Star Alliance Gold', lounges: 'Star Alliance lounges on international trips' },
      { name: 'Premier Platinum', needs: '18,000 PQPs', at: 18000, bags: 3, upgrades: 'Upgrades 72 hours out; 40 PlusPoints', alliance: 'Star Alliance Gold', lounges: 'Star Alliance lounges on international trips' },
      { name: 'Premier 1K', needs: '32,000 PQPs', at: 32000, bags: 3, upgrades: 'Upgrades 96 hours out; 280 more PlusPoints', alliance: 'Star Alliance Gold', lounges: 'Star Alliance lounges on international trips' },
    ],
    note: 'From 2027 status is by PQPs only (flight counts no longer help), and 1K rises from 28,000 to 32,000 PQPs.',
  },
  {
    id: 'american',
    airline: 'American',
    code: 'AA',
    unit: 'Loyalty Points',
    earn: '1 Loyalty Point per AAdvantage mile earned: on flights, with AAdvantage cards and with partners.',
    year: 'March–February',
    tiers: [
      { name: 'Gold', needs: '40,000 Loyalty Points', at: 40000, bags: 1, upgrades: 'Upgrades 24 hours out', alliance: 'oneworld Ruby', lounges: 'None' },
      { name: 'Platinum', needs: '80,000 Loyalty Points', at: 80000, bags: 2, upgrades: 'Upgrades 48 hours out', alliance: 'oneworld Sapphire', lounges: 'Partner lounges on international trips' },
      { name: 'Platinum Pro', needs: '140,000 Loyalty Points', at: 140000, bags: 3, upgrades: 'Upgrades 72 hours out', alliance: 'oneworld Emerald', lounges: 'More lounges on international trips' },
      { name: 'Executive Platinum', needs: '225,000 Loyalty Points', at: 225000, bags: 3, upgrades: 'Upgrades 100 hours out', alliance: 'oneworld Emerald', lounges: 'More lounges on international trips' },
    ],
    note: 'New thresholds from March 1, 2027 (they were 75,000, 125,000 and 200,000). A new Silverbird tier (10,000, and automatic for main AAdvantage cardholders) starts May 4, 2027.',
  },
  {
    id: 'alaska',
    airline: 'Alaska',
    code: 'AS',
    unit: 'status points',
    earn: 'Status points from Alaska and Hawaiian flights, partners and Atmos cards.',
    year: 'January–December',
    tiers: [
      { name: 'Silver', needs: '20,000 status points', at: 20000, bags: 1, upgrades: 'Upgrades to first on some fares, at booking', alliance: 'oneworld Ruby', lounges: 'None' },
      { name: 'Gold', needs: '40,000 status points', at: 40000, bags: 2, upgrades: 'Upgrades to first on more fares, at booking', alliance: 'oneworld Sapphire', lounges: 'Business lounges on international trips' },
      { name: 'Platinum', needs: '80,000 status points', at: 80000, bags: 3, upgrades: 'Upgrades to first on most fares, at booking', alliance: 'oneworld Emerald', lounges: 'First and business lounges on international trips' },
      { name: 'Titanium', needs: '135,000 status points', at: 135000, bags: 3, upgrades: 'Upgrades to first on most fares, plus global flights', alliance: 'oneworld Emerald', lounges: 'First and business lounges on international trips' },
    ],
    note: 'Free bags cover you and your companions on the booking. Alaska Lounge passes and Lounge+ come as milestone rewards, not tier perks.',
  },
  {
    id: 'southwest',
    airline: 'Southwest',
    code: 'WN',
    unit: 'tier points',
    earn: 'Tier qualifying points (TQPs) from Southwest fares, and from 2027 1 TQP per $1 on Southwest cards.',
    year: 'January–December',
    tiers: [
      { name: 'Silver', needs: '35,000 TQPs or 25 flights', at: 35000, bags: 1, upgrades: 'Standard or Preferred seat at booking', alliance: 'None', lounges: 'None' },
      { name: 'Gold', needs: '65,000 TQPs or 50 flights', at: 65000, bags: 2, upgrades: 'Extra Legroom seat at booking', alliance: 'None', lounges: 'None' },
      { name: 'Platinum', needs: '140,000 TQPs or 100 flights', at: 140000, bags: 3, upgrades: 'Extra Legroom seat; unlimited Companion Pass', alliance: 'None', lounges: 'None' },
    ],
    note: 'New tiers from January 1, 2027, replacing A-List and A-List Preferred. 95,000 TQPs or 75 flights adds three Companion Pass trips. Southwest’s first lounges are due late 2027, through a new Chase card.',
  },
];

export const statusProgram = (id: string) => STATUS_PROGRAMS.find((p) => p.id === id) ?? STATUS_PROGRAMS[0];

/** The tier reached at a number, and the next one up with how far off it is. */
export function statusAt(p: StatusProgram, n: number) {
  const reached = [...p.tiers].reverse().find((t) => n >= t.at) ?? null;
  const next = p.tiers.find((t) => n < t.at) ?? null;
  return { reached, next, short: next ? next.at - n : 0 };
}
