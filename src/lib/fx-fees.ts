/**
 * What paying abroad costs on each kind of card, read on FX_READ: issuer fees from NerdWallet (Dec 2026), Capital One
 * and Chase's own pages; paying in dollars (dynamic currency conversion) from The Points Guy. Behind "Cards with no
 * foreign transaction fee" and its trip-cost check (components/fx-fee-check.tsx).
 */

export const FX_READ = '2026-12-18';

export const FX_ROWS: { id: string; label: string; low: number; high: number; note: string }[] = [
  { id: 'none', label: 'A card with no foreign fee', low: 0, high: 0, note: 'Every Capital One and Discover card, Chase Sapphire, Amex Platinum and Gold, Citi Strata Premier and more.' },
  { id: 'amex', label: 'An Amex card that charges one', low: 2.7, high: 2.7, note: 'American Express’s usual fee is 2.7%.' },
  { id: 'bank', label: 'Other banks’ cards that charge one', low: 3, high: 3, note: 'Bank of America, Barclays, Chase, Citi, U.S. Bank and Wells Fargo charge 3%.' },
  { id: 'dcc', label: 'Saying yes to paying in dollars', low: 3, high: 5, note: 'Dynamic currency conversion usually loses 3% to 5%, on top of any card fee.' },
];
