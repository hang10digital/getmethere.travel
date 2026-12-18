/**
 * Free bags on Europe's low-cost airlines, read on BUDGET_BAGS_READ: Wizz Air and easyJet from their own baggage
 * pages; Ryanair from the Irish Times (Jan 2026); Volotea, Vueling and Eurowings from The Flight Club's comparison
 * (Feb 2026), as their own pages wouldn't load. Behind "Budget airlines in Europe and Asia" and the free bag check
 * (components/budget-bag-check.tsx).
 */

export const BUDGET_BAGS_READ = '2026-12-18';

export type BudgetBag = { code: string; name: string; free: number[]; kg: string; cabin: string };

/** Free under-seat bag (cm, largest side first after sorting) and how to get a full-size cabin bag. */
export const BUDGET_BAGS: BudgetBag[] = [
  { code: 'U2', name: 'easyJet', free: [45, 36, 20], kg: '15 kg', cabin: '56 × 45 × 25 cm with Plus or a bundle; £60 at the airport' },
  { code: 'EW', name: 'Eurowings', free: [40, 30, 25], kg: 'Not set', cabin: '55 × 40 × 23 cm, 8 kg, on SMART fares and up' },
  { code: 'FR', name: 'Ryanair', free: [40, 30, 20], kg: 'Not set', cabin: '10 kg bag with Priority (€9.49–44.99)' },
  { code: 'W6', name: 'Wizz Air', free: [40, 30, 20], kg: '10 kg', cabin: '55 × 40 × 23 cm with WIZZ Priority' },
  { code: 'V7', name: 'Volotea', free: [40, 30, 20], kg: '10 kg', cabin: '55 × 40 × 20 cm with priority boarding (10 kg for both bags)' },
  { code: 'VY', name: 'Vueling', free: [40, 30, 20], kg: 'Not set', cabin: 'Cabin bag with Priority' },
];

/** Litres a bag of these centimetres holds. */
export const litresCm = (d: number[]) => Math.round((d[0] * d[1] * d[2]) / 100) / 10;

export function fitsFree(bag: number[], limit: number[]): boolean {
  const b = [...bag].sort((x, y) => y - x);
  const l = [...limit].sort((x, y) => y - x);
  return b.every((v, i) => v <= l[i] + 0.001);
}

/** Far-out airports low-cost airlines use, from Wikipedia (distance from the city and the coach). */
export const FAR_AIRPORTS: { airport: string; city: string; km: number; coach: string }[] = [
  { airport: 'Paris Beauvais (BVA)', city: 'Paris', km: 69, coach: 'Coach to Porte Maillot, about 75 min' },
  { airport: 'Barcelona Girona (GRO)', city: 'Barcelona', km: 74, coach: 'Bus about 75 min, €19.50' },
  { airport: 'Milan Bergamo (BGY)', city: 'Milan', km: 45, coach: 'Frequent coaches; no train link yet' },
];

/** The EU's planned hand-luggage rule (Which?, September 2026). */
export const EU_BAG_RULE = 'An underseat bag (40 × 30 × 15 cm) and a cabin bag included with a standard ticket on EU airlines and flights from EU airports, from October 2027 at the earliest.';
