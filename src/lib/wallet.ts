/**
 * A traveller's "wallet": the travel cards, loyalty programs (with status) and memberships they hold.
 * People only pick products from these lists, so the app never stores card or account numbers.
 * The wallet is private to its owner. It powers lounge access on flights and status on hotel deals.
 *
 * Perks and status mappings change often: they are a starter set, checked December 2026, and the UI
 * always says to check the lounge's own rules before going.
 */

export type Alliance = 'star' | 'oneworld' | 'skyteam';

/** Lounge networks and clubs a card or membership can open. */
export type Network =
  | 'priority-pass'
  | 'centurion'
  | 'chase-sapphire'
  | 'capital-one'
  | 'united-club'
  | 'sky-club'
  | 'admirals-club'
  | 'alaska-lounge';

export const NETWORK_NAMES: Record<Network, string> = {
  'priority-pass': 'Priority Pass',
  centurion: 'Amex Centurion',
  'chase-sapphire': 'Chase Sapphire Lounge',
  'capital-one': 'Capital One Lounge',
  'united-club': 'United Club',
  'sky-club': 'Delta Sky Club',
  'admirals-club': 'Admirals Club',
  'alaska-lounge': 'Alaska Lounge',
};

/** A perk: a lounge network, sometimes only when flying one airline (IATA code). */
type Perk = { network: Network; onlyAirline?: string };

export type CardProduct = { id: string; name: string; issuer: string; perks: Perk[] };

export const CARDS: CardProduct[] = [
  {
    id: 'amex-platinum',
    name: 'Platinum Card',
    issuer: 'American Express',
    perks: [{ network: 'centurion' }, { network: 'priority-pass' }, { network: 'sky-club', onlyAirline: 'DL' }],
  },
  { id: 'amex-gold', name: 'Gold Card', issuer: 'American Express', perks: [] },
  { id: 'chase-sapphire-reserve', name: 'Sapphire Reserve', issuer: 'Chase', perks: [{ network: 'chase-sapphire' }, { network: 'priority-pass' }] },
  { id: 'chase-sapphire-preferred', name: 'Sapphire Preferred', issuer: 'Chase', perks: [] },
  { id: 'capital-one-venture-x', name: 'Venture X', issuer: 'Capital One', perks: [{ network: 'capital-one' }, { network: 'priority-pass' }] },
  { id: 'capital-one-venture', name: 'Venture', issuer: 'Capital One', perks: [] },
  { id: 'citi-strata-elite', name: 'Strata Elite', issuer: 'Citi', perks: [{ network: 'priority-pass' }] },
  { id: 'citi-aadvantage-executive', name: 'AAdvantage Executive', issuer: 'Citi', perks: [{ network: 'admirals-club' }] },
  { id: 'united-club-infinite', name: 'United Club Card', issuer: 'Chase', perks: [{ network: 'united-club' }] },
  { id: 'united-explorer', name: 'United Explorer', issuer: 'Chase', perks: [] },
  {
    id: 'delta-reserve',
    name: 'Delta SkyMiles Reserve',
    issuer: 'American Express',
    perks: [
      { network: 'sky-club', onlyAirline: 'DL' },
      { network: 'centurion', onlyAirline: 'DL' },
    ],
  },
  { id: 'delta-platinum', name: 'Delta SkyMiles Platinum', issuer: 'American Express', perks: [] },
  { id: 'alaska-atmos-summit', name: 'Atmos Rewards Summit', issuer: 'Bank of America', perks: [] },
  { id: 'bilt', name: 'Bilt Mastercard', issuer: 'Bilt', perks: [] },
  { id: 'marriott-brilliant', name: 'Marriott Bonvoy Brilliant', issuer: 'American Express', perks: [{ network: 'priority-pass' }] },
  { id: 'hilton-aspire', name: 'Hilton Honors Aspire', issuer: 'American Express', perks: [] },
  { id: 'world-of-hyatt', name: 'World of Hyatt Card', issuer: 'Chase', perks: [] },
  { id: 'citi-strata-premier', name: 'Strata Premier', issuer: 'Citi', perks: [] },
  { id: 'chase-freedom-unlimited', name: 'Freedom Unlimited', issuer: 'Chase', perks: [] },
  { id: 'citi-double-cash', name: 'Double Cash', issuer: 'Citi', perks: [] },
  { id: 'amex-blue-business-plus', name: 'Blue Business Plus', issuer: 'American Express', perks: [] },
  { id: 'southwest-priority', name: 'Southwest Rapid Rewards Priority', issuer: 'Chase', perks: [] },
  { id: 'hilton-honors', name: 'Hilton Honors Card', issuer: 'American Express', perks: [] },
  { id: 'hilton-surpass', name: 'Hilton Honors Surpass', issuer: 'American Express', perks: [] },
  { id: 'marriott-boundless', name: 'Marriott Bonvoy Boundless', issuer: 'Chase', perks: [] },
  { id: 'ihg-premier', name: 'IHG One Rewards Premier', issuer: 'Chase', perks: [] },
  { id: 'ink-business-preferred', name: 'Ink Business Preferred', issuer: 'Chase', perks: [] },
  { id: 'ink-business-unlimited', name: 'Ink Business Unlimited', issuer: 'Chase', perks: [] },
  { id: 'ink-business-cash', name: 'Ink Business Cash', issuer: 'Chase', perks: [] },
  { id: 'chase-freedom-flex', name: 'Freedom Flex', issuer: 'Chase', perks: [] },
  { id: 'amex-business-gold', name: 'Business Gold Card', issuer: 'American Express', perks: [] },
  { id: 'amex-business-platinum', name: 'Business Platinum Card', issuer: 'American Express', perks: [{ network: 'centurion' }, { network: 'priority-pass' }, { network: 'sky-club', onlyAirline: 'DL' }] },
  { id: 'venture-x-business', name: 'Venture X Business', issuer: 'Capital One', perks: [{ network: 'capital-one' }, { network: 'priority-pass' }] },
  { id: 'capital-one-ventureone', name: 'VentureOne', issuer: 'Capital One', perks: [] },
  { id: 'delta-gold', name: 'Delta SkyMiles Gold', issuer: 'American Express', perks: [] },
  { id: 'united-quest', name: 'United Quest Card', issuer: 'Chase', perks: [] },
  { id: 'southwest-plus', name: 'Southwest Rapid Rewards Plus', issuer: 'Chase', perks: [] },
  { id: 'southwest-premier', name: 'Southwest Rapid Rewards Premier', issuer: 'Chase', perks: [] },
  { id: 'citi-aadvantage-platinum', name: 'AAdvantage Platinum Select', issuer: 'Citi', perks: [] },
  { id: 'hilton-business', name: 'Hilton Honors Business Card', issuer: 'American Express', perks: [] },
  { id: 'marriott-bevy', name: 'Marriott Bonvoy Bevy', issuer: 'American Express', perks: [] },
];

export type ProgramKind = 'airline' | 'hotel';
/** A loyalty program and its status tiers, lowest first. `levels` maps a tier to its alliance status. */
export type Program = {
  id: string;
  name: string;
  kind: ProgramKind;
  /** IATA code for airlines; brand words for hotels (to spot "Park Hyatt Tokyo" as Hyatt). */
  airline?: string;
  brands?: string[];
  alliance?: Alliance;
  tiers: string[];
  levels?: Record<string, AllianceLevel>;
};

export type AllianceLevel = 'Star Alliance Silver' | 'Star Alliance Gold' | 'oneworld Ruby' | 'oneworld Sapphire' | 'oneworld Emerald' | 'SkyTeam Elite' | 'SkyTeam Elite Plus';

const RANK: Record<AllianceLevel, number> = {
  'Star Alliance Silver': 1,
  'Star Alliance Gold': 2,
  'oneworld Ruby': 1,
  'oneworld Sapphire': 2,
  'oneworld Emerald': 3,
  'SkyTeam Elite': 1,
  'SkyTeam Elite Plus': 2,
};

export const PROGRAMS: Program[] = [
  {
    id: 'united',
    name: 'United MileagePlus',
    kind: 'airline',
    airline: 'UA',
    alliance: 'star',
    tiers: ['Premier Silver', 'Premier Gold', 'Premier Platinum', 'Premier 1K'],
    levels: { 'Premier Silver': 'Star Alliance Silver', 'Premier Gold': 'Star Alliance Gold', 'Premier Platinum': 'Star Alliance Gold', 'Premier 1K': 'Star Alliance Gold' },
  },
  {
    id: 'delta',
    name: 'Delta SkyMiles',
    kind: 'airline',
    airline: 'DL',
    alliance: 'skyteam',
    tiers: ['Silver Medallion', 'Gold Medallion', 'Platinum Medallion', 'Diamond Medallion'],
    levels: { 'Silver Medallion': 'SkyTeam Elite', 'Gold Medallion': 'SkyTeam Elite Plus', 'Platinum Medallion': 'SkyTeam Elite Plus', 'Diamond Medallion': 'SkyTeam Elite Plus' },
  },
  {
    id: 'american',
    name: 'American AAdvantage',
    kind: 'airline',
    airline: 'AA',
    alliance: 'oneworld',
    tiers: ['Gold', 'Platinum', 'Platinum Pro', 'Executive Platinum'],
    levels: { Gold: 'oneworld Ruby', Platinum: 'oneworld Sapphire', 'Platinum Pro': 'oneworld Sapphire', 'Executive Platinum': 'oneworld Emerald' },
  },
  {
    id: 'alaska',
    name: 'Alaska Atmos Rewards',
    kind: 'airline',
    airline: 'AS',
    alliance: 'oneworld',
    tiers: ['Silver', 'Gold', 'Platinum', 'Titanium'],
    levels: { Silver: 'oneworld Ruby', Gold: 'oneworld Sapphire', Platinum: 'oneworld Emerald', Titanium: 'oneworld Emerald' },
  },
  { id: 'southwest', name: 'Southwest Rapid Rewards', kind: 'airline', airline: 'WN', tiers: ['A-List', 'A-List Preferred'] },
  { id: 'jetblue', name: 'JetBlue TrueBlue', kind: 'airline', airline: 'B6', tiers: ['Mosaic 1', 'Mosaic 2', 'Mosaic 3', 'Mosaic 4'] },
  {
    id: 'british-airways',
    name: 'British Airways Club',
    kind: 'airline',
    airline: 'BA',
    alliance: 'oneworld',
    tiers: ['Bronze', 'Silver', 'Gold'],
    levels: { Bronze: 'oneworld Ruby', Silver: 'oneworld Sapphire', Gold: 'oneworld Emerald' },
  },
  {
    id: 'qantas',
    name: 'Qantas Frequent Flyer',
    kind: 'airline',
    airline: 'QF',
    alliance: 'oneworld',
    tiers: ['Silver', 'Gold', 'Platinum', 'Platinum One'],
    levels: { Silver: 'oneworld Ruby', Gold: 'oneworld Sapphire', Platinum: 'oneworld Emerald', 'Platinum One': 'oneworld Emerald' },
  },
  {
    id: 'jal',
    name: 'JAL Mileage Bank',
    kind: 'airline',
    airline: 'JL',
    alliance: 'oneworld',
    tiers: ['Crystal', 'Sapphire', 'JGC Premier', 'Diamond'],
    levels: { Crystal: 'oneworld Ruby', Sapphire: 'oneworld Sapphire', 'JGC Premier': 'oneworld Emerald', Diamond: 'oneworld Emerald' },
  },
  {
    id: 'ana',
    name: 'ANA Mileage Club',
    kind: 'airline',
    airline: 'NH',
    alliance: 'star',
    tiers: ['Bronze', 'Platinum', 'Diamond'],
    levels: { Bronze: 'Star Alliance Silver', Platinum: 'Star Alliance Gold', Diamond: 'Star Alliance Gold' },
  },
  {
    id: 'lufthansa',
    name: 'Miles & More',
    kind: 'airline',
    airline: 'LH',
    alliance: 'star',
    tiers: ['Frequent Traveller', 'Senator', 'HON Circle'],
    levels: { 'Frequent Traveller': 'Star Alliance Silver', Senator: 'Star Alliance Gold', 'HON Circle': 'Star Alliance Gold' },
  },
  {
    id: 'tap',
    name: 'TAP Miles&Go',
    kind: 'airline',
    airline: 'TP',
    alliance: 'star',
    tiers: ['Silver', 'Gold'],
    levels: { Silver: 'Star Alliance Silver', Gold: 'Star Alliance Gold' },
  },
  { id: 'emirates', name: 'Emirates Skywards', kind: 'airline', airline: 'EK', tiers: ['Silver', 'Gold', 'Platinum'] },
  {
    id: 'qatar',
    name: 'Qatar Privilege Club',
    kind: 'airline',
    airline: 'QR',
    alliance: 'oneworld',
    tiers: ['Silver', 'Gold', 'Platinum'],
    levels: { Silver: 'oneworld Ruby', Gold: 'oneworld Sapphire', Platinum: 'oneworld Emerald' },
  },
  {
    id: 'singapore',
    name: 'Singapore KrisFlyer',
    kind: 'airline',
    airline: 'SQ',
    alliance: 'star',
    tiers: ['Elite Silver', 'Elite Gold', 'PPS Club'],
    levels: { 'Elite Silver': 'Star Alliance Silver', 'Elite Gold': 'Star Alliance Gold', 'PPS Club': 'Star Alliance Gold' },
  },
  {
    id: 'cathay',
    name: 'Cathay Asia Miles',
    kind: 'airline',
    airline: 'CX',
    alliance: 'oneworld',
    tiers: ['Silver', 'Gold', 'Diamond'],
    levels: { Silver: 'oneworld Ruby', Gold: 'oneworld Sapphire', Diamond: 'oneworld Emerald' },
  },
  {
    id: 'lifemiles',
    name: 'Avianca LifeMiles',
    kind: 'airline',
    airline: 'AV',
    alliance: 'star',
    tiers: ['Silver', 'Gold', 'Diamond'],
    levels: { Silver: 'Star Alliance Silver', Gold: 'Star Alliance Gold', Diamond: 'Star Alliance Gold' },
  },
  {
    id: 'turkish',
    name: 'Turkish Miles&Smiles',
    kind: 'airline',
    airline: 'TK',
    alliance: 'star',
    tiers: ['Classic Plus', 'Elite', 'Elite Plus'],
    levels: { 'Classic Plus': 'Star Alliance Silver', Elite: 'Star Alliance Gold', 'Elite Plus': 'Star Alliance Gold' },
  },
  {
    id: 'iberia',
    name: 'Iberia Club',
    kind: 'airline',
    airline: 'IB',
    alliance: 'oneworld',
    tiers: ['Silver', 'Gold', 'Platinum'],
    levels: { Silver: 'oneworld Ruby', Gold: 'oneworld Sapphire', Platinum: 'oneworld Emerald' },
  },
  {
    id: 'aeroplan',
    name: 'Air Canada Aeroplan',
    kind: 'airline',
    airline: 'AC',
    alliance: 'star',
    tiers: ['25K', '35K', '50K', '75K', 'Super Elite'],
    levels: { '25K': 'Star Alliance Silver', '35K': 'Star Alliance Gold', '50K': 'Star Alliance Gold', '75K': 'Star Alliance Gold', 'Super Elite': 'Star Alliance Gold' },
  },
  {
    id: 'flying-blue',
    name: 'Air France KLM Flying Blue',
    kind: 'airline',
    airline: 'AF',
    alliance: 'skyteam',
    tiers: ['Silver', 'Gold', 'Platinum', 'Ultimate'],
    levels: { Silver: 'SkyTeam Elite', Gold: 'SkyTeam Elite Plus', Platinum: 'SkyTeam Elite Plus', Ultimate: 'SkyTeam Elite Plus' },
  },
  {
    id: 'virgin-atlantic',
    name: 'Virgin Atlantic Flying Club',
    kind: 'airline',
    airline: 'VS',
    alliance: 'skyteam',
    tiers: ['Silver', 'Gold'],
    levels: { Silver: 'SkyTeam Elite', Gold: 'SkyTeam Elite Plus' },
  },
  {
    id: 'marriott',
    name: 'Marriott Bonvoy',
    kind: 'hotel',
    brands: ['marriott', 'sheraton', 'westin', 'w hotel', 'ritz-carlton', 'ritz carlton', 'st. regis', 'st regis', 'courtyard', 'le méridien', 'le meridien', 'edition', 'autograph', 'aloft', 'moxy', 'renaissance', 'luxury collection', 'jw marriott'],
    tiers: ['Silver Elite', 'Gold Elite', 'Platinum Elite', 'Titanium Elite', 'Ambassador Elite'],
  },
  {
    id: 'hilton',
    name: 'Hilton Honors',
    kind: 'hotel',
    brands: ['hilton', 'conrad', 'waldorf', 'doubletree', 'hampton', 'curio', 'canopy', 'tapestry', 'lxr', 'embassy suites'],
    tiers: ['Silver', 'Gold', 'Diamond', 'Diamond Reserve'],
  },
  {
    id: 'hyatt',
    name: 'World of Hyatt',
    kind: 'hotel',
    brands: ['hyatt', 'andaz', 'alila', 'thompson', 'caption by', 'destination by hyatt'],
    tiers: ['Discoverist', 'Explorist', 'Globalist'],
  },
  {
    id: 'ihg',
    name: 'IHG One Rewards',
    kind: 'hotel',
    brands: ['intercontinental', 'holiday inn', 'kimpton', 'crowne plaza', 'six senses', 'hotel indigo', 'regent'],
    tiers: ['Silver Elite', 'Gold Elite', 'Platinum Elite', 'Diamond Elite'],
  },
  { id: 'wyndham', name: 'Wyndham Rewards', kind: 'hotel', brands: ['wyndham', 'ramada', 'la quinta', 'days inn', 'super 8', 'wingate', 'microtel', 'baymont', 'travelodge'], tiers: ['Gold', 'Platinum', 'Diamond'] },
  { id: 'choice', name: 'Choice Privileges', kind: 'hotel', brands: ['comfort inn', 'comfort suites', 'quality inn', 'cambria', 'sleep inn', 'clarion', 'econo lodge'], tiers: ['Gold', 'Platinum', 'Diamond'] },
  { id: 'accor', name: 'ALL Accor', kind: 'hotel', brands: ['sofitel', 'fairmont', 'novotel', 'pullman', 'mgallery', 'raffles', 'swissôtel', 'ibis', 'mercure'], tiers: ['Silver', 'Gold', 'Platinum', 'Diamond'] },
];

export type Membership = { id: string; name: string; perks: Perk[] };

export const MEMBERSHIPS: Membership[] = [
  { id: 'priority-pass', name: 'Priority Pass', perks: [{ network: 'priority-pass' }] },
  { id: 'united-club', name: 'United Club membership', perks: [{ network: 'united-club' }] },
  { id: 'sky-club', name: 'Delta Sky Club membership', perks: [{ network: 'sky-club', onlyAirline: 'DL' }] },
  { id: 'admirals-club', name: 'Admirals Club membership', perks: [{ network: 'admirals-club' }] },
  { id: 'alaska-lounge', name: 'Alaska Lounge membership', perks: [{ network: 'alaska-lounge' }] },
  { id: 'tsa-precheck', name: 'TSA PreCheck', perks: [] },
  { id: 'global-entry', name: 'Global Entry', perks: [] },
  { id: 'clear', name: 'CLEAR Plus', perks: [] },
];

/** Alliance members by IATA code (checked December 2026: ITA joined Star in 2026, Hawaiian oneworld in 2026, SAS SkyTeam in 2024, Asiana left Star on 16 Dec 2026; Iberia Express flies as Iberia's oneworld affiliate), for "you're Star Alliance Gold on this TAP flight". */
export const ALLIANCE_OF: Record<string, Alliance> = {
  ...Object.fromEntries('UA NH TP LH LX OS SN AC NZ SQ TK ET TG CA BR SA LO A3 MS AV CM ZH AI AZ OU'.split(' ').map((c) => [c, 'star'])),
  ...Object.fromEntries('AA BA QF JL CX AS HA IB I2 AY QR MH RJ UL AT FJ WY'.split(' ').map((c) => [c, 'oneworld'])),
  ...Object.fromEntries('DL AF KL KE AM VS CI MU SV UX RO KQ ME GA VN AR SK'.split(' ').map((c) => [c, 'skyteam'])),
} as Record<string, Alliance>;

export const ALLIANCE_NAMES: Record<Alliance, string> = { star: 'Star Alliance', oneworld: 'oneworld', skyteam: 'SkyTeam' };

export type WalletProgram = { id: string; tier?: string };

/** A bank's transferable points, earned by some of the cards above. */
export type BankCurrency = { id: string; name: string; cards: string[] };

export const BANK_CURRENCIES: BankCurrency[] = [
  { id: 'amex-mr', name: 'Amex Membership Rewards', cards: ['amex-platinum', 'amex-gold', 'amex-blue-business-plus', 'amex-business-gold', 'amex-business-platinum'] },
  { id: 'chase-ur', name: 'Chase Ultimate Rewards', cards: ['chase-sapphire-reserve', 'chase-sapphire-preferred', 'ink-business-preferred'] },
  { id: 'capital-one-miles', name: 'Capital One Miles', cards: ['capital-one-venture-x', 'capital-one-venture', 'venture-x-business', 'capital-one-ventureone'] },
  { id: 'citi-ty', name: 'Citi ThankYou Points', cards: ['citi-strata-elite', 'citi-strata-premier'] },
  { id: 'bilt-points', name: 'Bilt Points', cards: ['bilt'] },
];

/**
 * A balance: a program's or bank currency's id, the number, and when it expires. Typed in by the traveller, or
 * read from a statement email (from 'email', asOf = the statement's date; api/email-in.ts). Typing over it
 * makes it a typed-in balance again.
 */
export type PointsBalance = { id: string; balance: number; expires?: string; from?: 'email'; asOf?: string };

/** What someone holds. Only ids from the lists above, plus balances they typed in. */
export type Wallet = { cards: string[]; programs: WalletProgram[]; memberships: string[]; points: PointsBalance[] };

export const EMPTY_WALLET: Wallet = { cards: [], programs: [], memberships: [], points: [] };

/** Airline programs that count in points rather than miles (Avios, Atmos points and so on). */
const POINTS_AIRLINES = new Set(['southwest', 'jetblue', 'british-airways', 'qantas', 'aeroplan', 'virgin-atlantic', 'alaska']);

/** "miles" or "points", for a program or bank currency id. */
export const unitOf = (id: string) => (id === 'capital-one-miles' || (programById(id)?.kind === 'airline' && !POINTS_AIRLINES.has(id)) ? 'miles' : 'points');

/** The bank currencies the wallet's cards earn. */
export const currenciesOf = (w: Wallet) => BANK_CURRENCIES.filter((c) => c.cards.some((id) => w.cards.includes(id)));

/** Bank currencies to show: the ones the wallet's cards earn, plus any a statement email brought in. */
export const shownCurrencies = (w: Wallet) =>
  BANK_CURRENCIES.filter((c) => c.cards.some((id) => w.cards.includes(id)) || w.points.some((b) => b.id === c.id && b.from === 'email'));

/** Balances that still belong to something in the wallet, biggest first. */
export function balancesOf(w: Wallet): PointsBalance[] {
  const live = new Set([...w.programs.map((p) => p.id), ...shownCurrencies(w).map((c) => c.id)]);
  return w.points.filter((b) => live.has(b.id) && b.balance > 0).sort((a, b) => b.balance - a.balance);
}

export const pointsName = (id: string) => programById(id)?.name ?? BANK_CURRENCIES.find((c) => c.id === id)?.name ?? id;

export const cardById = (id: string) => CARDS.find((c) => c.id === id);
export const programById = (id: string) => PROGRAMS.find((p) => p.id === id);
export const membershipById = (id: string) => MEMBERSHIPS.find((m) => m.id === id);

export const cardLabel = (c: CardProduct) => `${c.issuer} ${c.name}`;

/** Drops anything that isn't in the lists, so stored wallets can't hold free text. */
export function cleanWallet(raw: Partial<Wallet> | null | undefined): Wallet {
  const w = raw ?? {};
  const uniq = <T,>(xs: T[]) => [...new Set(xs)];
  return {
    cards: uniq((w.cards ?? []).filter((id) => !!cardById(id))),
    programs: (w.programs ?? [])
      .filter((p, i, all) => !!programById(p.id) && all.findIndex((q) => q.id === p.id) === i)
      .map((p) => ({ id: p.id, tier: p.tier && programById(p.id)!.tiers.includes(p.tier) ? p.tier : undefined })),
    memberships: uniq((w.memberships ?? []).filter((id) => !!membershipById(id))),
    points: (w.points ?? [])
      .filter(
        (b, i, all) =>
          (!!programById(b.id) || BANK_CURRENCIES.some((c) => c.id === b.id)) &&
          Number.isFinite(b.balance) &&
          b.balance >= 0 &&
          all.findIndex((x) => x.id === b.id) === i,
      )
      .map((b) => ({
        id: b.id,
        balance: Math.min(Math.round(b.balance), 99_999_999),
        expires: b.expires && /^\d{4}-\d{2}$/.test(b.expires) ? b.expires : undefined,
        ...(b.from === 'email' && b.asOf && /^\d{4}-\d{2}-\d{2}$/.test(b.asOf) ? { from: 'email' as const, asOf: b.asOf } : {}),
      })),
  };
}

export const walletSize = (w: Wallet) => w.cards.length + w.programs.length + w.memberships.length;

/** A way in: which network, where it comes from ("Chase Sapphire Reserve"), and any airline it's tied to. */
export type Pass = { network: Network; via: string; onlyAirline?: string };

/** Every lounge network the wallet opens, with the card or membership that opens it. */
export function passesOf(w: Wallet): Pass[] {
  const out: Pass[] = [];
  for (const id of w.cards) {
    const c = cardById(id);
    c?.perks.forEach((p) => out.push({ ...p, via: cardLabel(c) }));
  }
  for (const id of w.memberships) {
    const m = membershipById(id);
    m?.perks.forEach((p) => out.push({ ...p, via: m.name }));
  }
  return out;
}

/** The best alliance status the wallet's airline programs give, per alliance. */
export function allianceStatus(w: Wallet): Partial<Record<Alliance, { level: AllianceLevel; via: string }>> {
  const best: Partial<Record<Alliance, { level: AllianceLevel; via: string }>> = {};
  for (const wp of w.programs) {
    const p = programById(wp.id);
    if (!p?.alliance || !wp.tier) continue;
    const level = p.levels?.[wp.tier];
    if (!level) continue;
    const cur = best[p.alliance];
    if (!cur || RANK[level] > RANK[cur.level]) best[p.alliance] = { level, via: `${p.name} ${wp.tier}` };
  }
  return best;
}

export const levelRank = (l: AllianceLevel) => RANK[l];

/** The hotel program a hotel name belongs to ("Park Hyatt Tokyo" → World of Hyatt), if any. */
export function hotelProgramOf(name: string): Program | undefined {
  const n = name.toLowerCase();
  // "W Barcelona": W Hotels go by a single letter, so match it only at the start.
  if (/^w /.test(n)) return PROGRAMS.find((p) => p.id === 'marriott');
  return PROGRAMS.find((p) => p.kind === 'hotel' && p.brands?.some((b) => n.includes(b)));
}

/** "Gold" if the wallet has that program with a tier, "member" without one, undefined if not held. */
export function statusIn(w: Wallet, programId: string): string | undefined {
  const wp = w.programs.find((p) => p.id === programId);
  if (!wp) return undefined;
  return wp.tier ?? 'member';
}
