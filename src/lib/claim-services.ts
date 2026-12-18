/**
 * Flight-delay claims companies we're partners with (Travelpayouts: AirHelp, Compensair). Shown under "How to claim"
 * on the Your rights sheet, the Delay compensation checker and the delays how-to, always after "claim yourself, it's
 * free", with each company's own fee. Links go through /api/go (hosts in api/go.ts BRANDS).
 *
 * Fees read on each company's own fee page on CLAIMS_READ. Recheck in the weekly slot.
 */

export const CLAIMS_READ = '2026-12-18';

export type ClaimService = {
  id: string;
  name: string;
  /** Where the link opens: the company's claim start page. */
  url: string;
  /** Their cut of what you're paid, only if they win. */
  fee: string;
  /** Extra, only when it goes to court. */
  legal: string;
  source: { label: string; url: string };
};

export const CLAIM_SERVICES: ClaimService[] = [
  {
    id: 'airhelp',
    name: 'AirHelp',
    url: 'https://www.airhelp.com/en/',
    fee: '35% incl. VAT',
    legal: '15% more if it goes to court',
    source: { label: 'AirHelp: our fees', url: 'https://www.airhelp.com/en-int/our-fees' },
  },
  {
    id: 'compensair',
    name: 'Compensair',
    url: 'https://www.compensair.com/en/',
    fee: '30%',
    legal: 'up to 10% more if it needs lawyers or court',
    source: { label: 'Compensair: payment policy', url: 'https://www.compensair.com/documents/Compensair/en/PaymentPolicy_Compensair_en.pdf' },
  },
];

/** One line for text-only places (alerts, Ask AI). */
export const claimServicesLine = () =>
  `Rather not chase it yourself? ${CLAIM_SERVICES.map((s) => `${s.name} keeps ${s.fee}`).join(', ')} of what you’re paid, and nothing if they lose.`;
