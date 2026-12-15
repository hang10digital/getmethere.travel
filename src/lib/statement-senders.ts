/**
 * Where loyalty statements come from, for Wallet balances read from email (api/email-in.ts, /wallet/statements).
 *
 * Each program's sending domains. An email counts as that program's when its From address is on one of
 * these domains or a subdomain (news.united.com counts as united.com). The webhook only reads mail to a
 * Wallet address that comes from one of these domains (or from the traveller's own email, for a manual
 * forward), and only when the sender's domain authenticated it (DMARC).
 *
 * No imports: the API bundles this file too. Ids match src/lib/wallet.ts (PROGRAMS and BANK_CURRENCIES).
 * Domains checked December 2026 against programs' own sites and FlyerTalk threads; brands add new
 * mailing domains now and then, so the help page asks people to tell us when one is missing.
 */
export type StatementSender = { id: string; name: string; domains: string[] };

export const STATEMENT_SENDERS: StatementSender[] = [
  { id: 'united', name: 'United MileagePlus', domains: ['united.com'] },
  { id: 'delta', name: 'Delta SkyMiles', domains: ['delta.com'] },
  { id: 'american', name: 'American AAdvantage', domains: ['aa.com', 'americanairlines.com'] },
  { id: 'alaska', name: 'Alaska Atmos Rewards', domains: ['alaskaair.com', 'hawaiianairlines.com'] },
  { id: 'southwest', name: 'Southwest Rapid Rewards', domains: ['southwest.com'] },
  { id: 'jetblue', name: 'JetBlue TrueBlue', domains: ['jetblue.com'] },
  { id: 'british-airways', name: 'British Airways Club', domains: ['ba.com', 'britishairways.com'] },
  { id: 'qantas', name: 'Qantas Frequent Flyer', domains: ['qantas.com', 'qantas.com.au'] },
  { id: 'jal', name: 'JAL Mileage Bank', domains: ['jal.com', 'jal.co.jp'] },
  { id: 'ana', name: 'ANA Mileage Club', domains: ['ana.co.jp'] },
  { id: 'lufthansa', name: 'Miles & More', domains: ['miles-and-more.com', 'lufthansa.com'] },
  { id: 'tap', name: 'TAP Miles&Go', domains: ['flytap.com'] },
  { id: 'aeroplan', name: 'Air Canada Aeroplan', domains: ['aircanada.ca', 'aircanada.com', 'aeroplan.com'] },
  { id: 'flying-blue', name: 'Air France KLM Flying Blue', domains: ['flyingblue.com', 'airfrance.com', 'airfrance.fr', 'klm.com'] },
  { id: 'virgin-atlantic', name: 'Virgin Atlantic Flying Club', domains: ['virginatlantic.com', 'fly.virgin.com'] },
  { id: 'marriott', name: 'Marriott Bonvoy', domains: ['marriott.com', 'email-marriott.com', 'marriottbonvoy.com'] },
  { id: 'hilton', name: 'Hilton Honors', domains: ['hilton.com'] },
  { id: 'hyatt', name: 'World of Hyatt', domains: ['hyatt.com'] },
  { id: 'ihg', name: 'IHG One Rewards', domains: ['ihg.com'] },
  { id: 'accor', name: 'ALL Accor', domains: ['accor.com'] },
  { id: 'amex-mr', name: 'Amex Membership Rewards', domains: ['americanexpress.com', 'aexp.com'] },
  { id: 'chase-ur', name: 'Chase Ultimate Rewards', domains: ['chase.com'] },
  { id: 'capital-one-miles', name: 'Capital One Miles', domains: ['capitalone.com'] },
  { id: 'citi-ty', name: 'Citi ThankYou Points', domains: ['citi.com', 'citibank.com'] },
  { id: 'bilt-points', name: 'Bilt Points', domains: ['biltrewards.com', 'bilt.com'] },
];

/** The program whose mailing domain this address is on, if any. */
export function senderProgram(address: string): StatementSender | undefined {
  const domain = (address.match(/<([^>]+)>/)?.[1] ?? address).trim().toLowerCase().split('@')[1] ?? '';
  if (!domain) return undefined;
  return STATEMENT_SENDERS.find((s) => s.domains.some((d) => domain === d || domain.endsWith(`.${d}`)));
}

/**
 * Subject words statements use. United's and Delta's monthly emails say "statement" ("Your November SkyMiles
 * Statement Is Here"), Marriott's is a "Member Account Update"; the rest cover summaries and expiry
 * warnings. Used in the mail filter so a program's ads and bookings aren't forwarded.
 */
export const STATEMENT_SUBJECTS = ['statement', 'account summary', 'account update', 'points summary', 'miles summary', 'balance', 'expiring', 'expire'];

const orList = (xs: string[]) => xs.map((x) => (x.includes(' ') ? `"${x}"` : x)).join(' OR ');

/** A Gmail search (and filter) for just the statements: from these programs, with a statement word in the subject. */
export const gmailStatementQuery = (ids?: string[]) => `from:(${orList(allStatementDomains(ids))}) subject:(${orList(STATEMENT_SUBJECTS)})`;

/**
 * A free check before any AI read: does this email look like it shows a balance? It needs a statement word
 * and a number of 3+ digits near "points", "miles" or "balance". Ads and bookings that slip through a filter
 * are skipped without using credits. (Plenty of program emails show the balance in their header, and
 * those count: the balance is real.)
 */
export function looksLikeStatement(subject: string, body: string): boolean {
  const text = `${subject}\n${body}`.slice(0, 60_000);
  if (!/statement|account (summary|update|activity)|summary|balance|available (points|miles)|total (points|miles)|expir/i.test(text)) return false;
  const num = String.raw`\d{1,3}(?:[,.\s]\d{3})+|\d{3,}`;
  const unit = String.raw`points?|pts|miles|avios|balance|punkte|meilen`;
  return new RegExp(String.raw`(?:${num})[^\n]{0,40}?\b(?:${unit})\b|\b(?:${unit})\b[^\n]{0,60}?(?:${num})`, 'i').test(text);
}

/** Every domain, for a mail filter: "united.com OR delta.com OR …". */
export const allStatementDomains = (ids?: string[]) =>
  [...new Set(STATEMENT_SENDERS.filter((s) => !ids || ids.includes(s.id)).flatMap((s) => s.domains))];

/** Gmail's own forwarding check: it mails a code to the new address before a filter can forward to it. */
export const GMAIL_CONFIRM_SENDER = 'forwarding-noreply@google.com';

/** How far below zero Travel credits may go for reading forwarded emails (bookings and statements). Paid back from the next credits. */
export const EMAIL_OVERDRAFT = 100;
