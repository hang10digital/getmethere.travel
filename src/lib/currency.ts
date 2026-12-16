import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';

import { apiBase } from './affiliate';
import { COUNTRIES, countryByCode } from './countries';

/**
 * The currency converter: today's rates from our cached /api/rates route (ECB reference rates, with
 * ExchangeRate-API filling in the rest, see api/_rates.ts), which currency each country uses, and the
 * maths and formatting. Used by the converter page (/how-to/currency), the money card on trips abroad
 * (components/currency-ui.tsx) and Ask AI (api/ask.ts, convert_currency).
 *
 * The last good rates are kept on the device, so the converter still works with no signal abroad, and
 * the page says which day they're from.
 */

export type Rates = {
  base: 'EUR';
  /** YYYY-MM-DD */
  date: string;
  /** Units of each currency per 1 euro. */
  rates: Record<string, number>;
  ecb: string[];
  sources: ('ecb' | 'exchangerate-api')[];
};

/** The currency each country (ISO code) pays in day to day. Places that mostly use US dollars say USD. */
const BY_COUNTRY_RAW =
  // Africa
  'DZ DZD,AO AOA,BJ XOF,BW BWP,BF XOF,BI BIF,CV CVE,CM XAF,CF XAF,TD XAF,KM KMF,CG XAF,CD CDF,CI XOF,DJ DJF,EG EGP,GQ XAF,ER ERN,SZ SZL,ET ETB,' +
  'GA XAF,GM GMD,GH GHS,GN GNF,GW XOF,KE KES,LS LSL,LR LRD,LY LYD,MG MGA,MW MWK,ML XOF,MR MRU,MU MUR,MA MAD,MZ MZN,NA NAD,NE XOF,NG NGN,RE EUR,' +
  'RW RWF,ST STN,SN XOF,SC SCR,SL SLE,SO SOS,ZA ZAR,SS SSP,SD SDG,TZ TZS,TG XOF,TN TND,UG UGX,ZM ZMW,ZW USD,' +
  // Asia
  'AF AFN,AM AMD,AZ AZN,BH BHD,BD BDT,BT BTN,BN BND,KH KHR,CN CNY,HK HKD,IN INR,ID IDR,IR IRR,IQ IQD,IL ILS,JP JPY,JO JOD,KZ KZT,KW KWD,KG KGS,' +
  'LA LAK,LB LBP,MO MOP,MY MYR,MV MVR,MN MNT,MM MMK,NP NPR,KP KPW,OM OMR,PK PKR,PS ILS,PH PHP,QA QAR,SA SAR,SG SGD,KR KRW,LK LKR,SY SYP,TW TWD,' +
  'TJ TJS,TH THB,TL USD,TM TMT,AE AED,UZ UZS,VN VND,YE YER,' +
  // Europe
  'AL ALL,AD EUR,AT EUR,BY BYN,BE EUR,BA BAM,BG EUR,HR EUR,CY EUR,CZ CZK,DK DKK,EE EUR,FO DKK,FI EUR,FR EUR,GE GEL,DE EUR,GI GBP,GR EUR,GL DKK,' +
  'HU HUF,IS ISK,IE EUR,IT EUR,XK EUR,LV EUR,LI CHF,LT EUR,LU EUR,MT EUR,MD MDL,MC EUR,ME EUR,NL EUR,MK MKD,NO NOK,PL PLN,PT EUR,RO RON,RU RUB,' +
  'SM EUR,RS RSD,SK EUR,SI EUR,ES EUR,SE SEK,CH CHF,TR TRY,UA UAH,GB GBP,VA EUR,' +
  // North America and the Caribbean
  'AG XCD,AW AWG,BS BSD,BB BBD,BZ BZD,BM BMD,CA CAD,KY KYD,CR CRC,CU CUP,CW ANG,DM XCD,DO DOP,SV USD,GD XCD,GP EUR,GT GTQ,HT HTG,HN HNL,JM JMD,' +
  'MQ EUR,MX MXN,NI NIO,PA USD,PR USD,KN XCD,LC XCD,VC XCD,TT TTD,TC USD,US USD,VI USD,VG USD,' +
  // South America
  'AR ARS,BO BOB,BR BRL,CL CLP,CO COP,EC USD,GF EUR,GY GYD,PY PYG,PE PEN,SR SRD,UY UYU,VE VES,' +
  // Oceania
  'AU AUD,CK NZD,FJ FJD,PF XPF,GU USD,KI AUD,MH USD,FM USD,NR AUD,NC XPF,NZ NZD,PW USD,PG PGK,WS WST,SB SBD,TO TOP,TV AUD,VU VUV';

const BY_COUNTRY = new Map(BY_COUNTRY_RAW.split(',').map((e) => [e.slice(0, 2), e.slice(3)] as const));

/** "JP" → "JPY". Undefined for places we don't know (or Antarctica). */
export const currencyOfCountry = (code: string): string | undefined => BY_COUNTRY.get(code.toUpperCase());

/** Plain-English names, so phones without Intl.DisplayNames still say "Japanese yen". */
const NAMES: Record<string, string> = {
  USD: 'US dollar', EUR: 'Euro', GBP: 'British pound', JPY: 'Japanese yen', CAD: 'Canadian dollar', AUD: 'Australian dollar',
  NZD: 'New Zealand dollar', MXN: 'Mexican peso', CHF: 'Swiss franc', CNY: 'Chinese yuan', HKD: 'Hong Kong dollar', SGD: 'Singapore dollar',
  KRW: 'South Korean won', TWD: 'Taiwan dollar', THB: 'Thai baht', VND: 'Vietnamese dong', IDR: 'Indonesian rupiah', MYR: 'Malaysian ringgit',
  PHP: 'Philippine peso', INR: 'Indian rupee', LKR: 'Sri Lankan rupee', NPR: 'Nepalese rupee', PKR: 'Pakistani rupee', BDT: 'Bangladeshi taka',
  AED: 'UAE dirham', SAR: 'Saudi riyal', QAR: 'Qatari riyal', OMR: 'Omani rial', BHD: 'Bahraini dinar', KWD: 'Kuwaiti dinar', JOD: 'Jordanian dinar',
  ILS: 'Israeli shekel', EGP: 'Egyptian pound', MAD: 'Moroccan dirham', TND: 'Tunisian dinar', ZAR: 'South African rand', KES: 'Kenyan shilling',
  TZS: 'Tanzanian shilling', UGX: 'Ugandan shilling', NGN: 'Nigerian naira', GHS: 'Ghanaian cedi', XOF: 'West African CFA franc',
  XAF: 'Central African CFA franc', MUR: 'Mauritian rupee', SCR: 'Seychellois rupee', NAD: 'Namibian dollar', BWP: 'Botswana pula',
  SEK: 'Swedish krona', NOK: 'Norwegian krone', DKK: 'Danish krone', ISK: 'Icelandic króna', PLN: 'Polish złoty', CZK: 'Czech koruna',
  HUF: 'Hungarian forint', RON: 'Romanian leu', RSD: 'Serbian dinar', BAM: 'Bosnian mark', MKD: 'Macedonian denar', ALL: 'Albanian lek',
  MDL: 'Moldovan leu', UAH: 'Ukrainian hryvnia', GEL: 'Georgian lari', AMD: 'Armenian dram', AZN: 'Azerbaijani manat', TRY: 'Turkish lira',
  RUB: 'Russian ruble', BYN: 'Belarusian ruble', KZT: 'Kazakh tenge', UZS: 'Uzbek som', BRL: 'Brazilian real', ARS: 'Argentine peso',
  CLP: 'Chilean peso', COP: 'Colombian peso', PEN: 'Peruvian sol', UYU: 'Uruguayan peso', PYG: 'Paraguayan guaraní', BOB: 'Bolivian boliviano',
  VES: 'Venezuelan bolívar', CRC: 'Costa Rican colón', GTQ: 'Guatemalan quetzal', HNL: 'Honduran lempira', NIO: 'Nicaraguan córdoba',
  DOP: 'Dominican peso', JMD: 'Jamaican dollar', TTD: 'Trinidad and Tobago dollar', BSD: 'Bahamian dollar', BBD: 'Barbadian dollar',
  BZD: 'Belize dollar', BMD: 'Bermudian dollar', KYD: 'Cayman Islands dollar', AWG: 'Aruban florin', ANG: 'Netherlands Antillean guilder',
  XCD: 'East Caribbean dollar', CUP: 'Cuban peso', HTG: 'Haitian gourde', FJD: 'Fijian dollar', XPF: 'CFP franc', PGK: 'Papua New Guinean kina',
  WST: 'Samoan tālā', TOP: 'Tongan paʻanga', VUV: 'Vanuatu vatu', SBD: 'Solomon Islands dollar', KHR: 'Cambodian riel', LAK: 'Lao kip',
  MMK: 'Myanmar kyat', MNT: 'Mongolian tögrög', MOP: 'Macanese pataca', BND: 'Brunei dollar', MVR: 'Maldivian rufiyaa', BTN: 'Bhutanese ngultrum',
  ETB: 'Ethiopian birr', RWF: 'Rwandan franc', ZMW: 'Zambian kwacha', MWK: 'Malawian kwacha', MZN: 'Mozambican metical', AOA: 'Angolan kwanza',
  MGA: 'Malagasy ariary', CVE: 'Cape Verdean escudo', GMD: 'Gambian dalasi', DZD: 'Algerian dinar', LBP: 'Lebanese pound', IQD: 'Iraqi dinar',
  IRR: 'Iranian rial', KGS: 'Kyrgyz som', TJS: 'Tajik somoni', TMT: 'Turkmen manat', AFN: 'Afghan afghani', SYP: 'Syrian pound', YER: 'Yemeni rial',
  LYD: 'Libyan dinar', SDG: 'Sudanese pound', SOS: 'Somali shilling', DJF: 'Djiboutian franc', ERN: 'Eritrean nakfa', SZL: 'Swazi lilangeni',
  LSL: 'Lesotho loti', LRD: 'Liberian dollar', SLE: 'Sierra Leonean leone', GNF: 'Guinean franc', BIF: 'Burundian franc', KMF: 'Comorian franc',
  CDF: 'Congolese franc', MRU: 'Mauritanian ouguiya', STN: 'São Tomé dobra', SSP: 'South Sudanese pound', GYD: 'Guyanese dollar',
  SRD: 'Surinamese dollar', KPW: 'North Korean won',
};

let displayNames: Intl.DisplayNames | null | undefined;
/** "JPY" → "Japanese yen". */
export function currencyName(code: string): string {
  const c = code.toUpperCase();
  if (NAMES[c]) return NAMES[c];
  if (displayNames === undefined) {
    try {
      displayNames = new Intl.DisplayNames(['en'], { type: 'currency' });
    } catch {
      displayNames = null;
    }
  }
  try {
    const n = displayNames?.of(c);
    if (n && n !== c) return n.charAt(0).toUpperCase() + n.slice(1);
  } catch {}
  return c;
}

/** Countries that use a currency, for search ("Japan" finds JPY) and "Used in" lines. */
export function countriesUsing(code: string): string[] {
  const c = code.toUpperCase();
  return COUNTRIES.filter((x) => BY_COUNTRY.get(x.code) === c).map((x) => x.name);
}

/** Offered first in pickers, before the rest A to Z. */
export const POPULAR_CURRENCIES = ['USD', 'EUR', 'GBP', 'JPY', 'CAD', 'AUD', 'MXN', 'CHF', 'THB', 'NZD', 'SGD', 'HKD', 'KRW', 'INR', 'CNY', 'AED'];

/** Currencies matching a search, by code, name or a country that uses it. Popular ones first when empty. */
export function searchCurrencies(query: string, available: string[]): string[] {
  const q = query.trim().toLowerCase();
  const all = [...new Set([...POPULAR_CURRENCIES.filter((c) => available.includes(c)), ...[...available].sort()])];
  if (!q) return all;
  const score = (c: string) => {
    if (c.toLowerCase() === q) return 0;
    if (c.toLowerCase().startsWith(q)) return 1;
    const name = currencyName(c).toLowerCase();
    if (name.startsWith(q) || name.includes(` ${q}`)) return 2;
    if (countriesUsing(c).some((n) => n.toLowerCase().startsWith(q))) return 3;
    if (name.includes(q) || countriesUsing(c).some((n) => n.toLowerCase().includes(q))) return 4;
    return 9;
  };
  return all
    .map((c) => ({ c, s: score(c) }))
    .filter((x) => x.s < 9)
    .sort((a, b) => a.s - b.s)
    .map((x) => x.c);
}

// ---------- Maths and formatting ----------

/** `amount` of `from` in `to`, or null when we have no rate for either. */
export function convert(rates: Rates, amount: number, from: string, to: string): number | null {
  const a = rates.rates[from];
  const b = rates.rates[to];
  return a && b ? (amount / a) * b : null;
}

/** Digits after the point a currency normally shows (yen and won have none). */
function minorDigits(code: string): number {
  try {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: code }).resolvedOptions().maximumFractionDigits ?? 2;
  } catch {
    return 2;
  }
}

/** "$21.60", "€20", "¥3,240", "฿850". Whole amounts drop the cents; big ones always do. */
export function formatCurrency(amount: number, code: string, opts: { exact?: boolean } = {}): string {
  const digits = minorDigits(code);
  const whole = Math.abs(amount - Math.round(amount)) < 0.005 || (!opts.exact && Math.abs(amount) >= 1000);
  const max = whole ? 0 : digits;
  try {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: code, currencyDisplay: 'narrowSymbol', minimumFractionDigits: max, maximumFractionDigits: max }).format(amount);
  } catch {
    return `${code} ${amount.toLocaleString('en-US', { maximumFractionDigits: max })}`;
  }
}

/** A rate with enough digits to be useful: 0.9214, 157.32, 0.0063, 25,410. */
export function formatRate(n: number): string {
  const digits = n >= 1000 ? 0 : n >= 100 ? 2 : n >= 1 ? 4 : Math.min(8, 2 - Math.floor(Math.log10(n)) + 2);
  return n.toLocaleString('en-US', { maximumFractionDigits: digits, minimumFractionDigits: Math.min(digits, 2) });
}

/** "1 EUR = 1.0853 USD" */
export function rateLine(rates: Rates, from: string, to: string): string | null {
  const r = convert(rates, 1, from, to);
  return r === null ? null : `1 ${from} = ${formatRate(r)} ${to}`;
}

/** Round amounts worth knowing in a currency: 1, 5, 10, 20, 50, 100… scaled so they're everyday sums. */
export function everydayAmounts(rates: Rates, code: string): number[] {
  // About what $1 buys in this currency, rounded to a nice step (1, 2, 5 × 10ⁿ).
  const perDollar = convert(rates, 1, 'USD', code) ?? 1;
  const p = Math.pow(10, Math.max(0, Math.floor(Math.log10(perDollar))));
  const base = perDollar / p >= 5 ? 5 * p : perDollar / p >= 2 ? 2 * p : p;
  return [1, 5, 10, 20, 50, 100, 200, 500].map((m) => m * base);
}

/** "¥100 = $0.66": a sum big enough to mean something in `from` (1 for euros, 100 for yen), in `to`. */
export function unitLine(rates: Rates, from: string, to: string): string | null {
  const unit = everydayAmounts(rates, from)[0];
  const r = convert(rates, unit, from, to);
  return r === null ? null : `${formatCurrency(unit, from)} = ${formatCurrency(r, to, { exact: true })}`;
}

/** "Mon, Dec 15" from YYYY-MM-DD, in the rate's own day (no time zone shift). */
export function ratesDayLabel(date: string): string {
  const [y, m, d] = date.split('-').map(Number);
  if (!y || !m || !d) return date;
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' });
}

/** The trip's local currencies that differ from `home`, in trip order. */
export function tripCurrencies(countries: string[], home: string): string[] {
  const out: string[] = [];
  for (const c of countries) {
    const cur = currencyOfCountry(c);
    if (cur && cur !== home && !out.includes(cur)) out.push(cur);
  }
  return out;
}

/** "Japan" for JPY on a trip that goes there, else the currency's name. */
export function currencyPlace(code: string, countries: string[]): string {
  const c = countries.find((x) => currencyOfCountry(x) === code);
  return (c && countryByCode(c)?.name) || currencyName(code);
}

// ---------- Loading ----------

const KEY = 'getmethere-rates';
let memo: Promise<Rates | null> | null = null;
let last: Rates | null = null;

const isRates = (r: unknown): r is Rates =>
  !!r && typeof r === 'object' && typeof (r as Rates).date === 'string' && !!(r as Rates).rates && typeof (r as Rates).rates === 'object';

/** Today's rates: from our route, else the last ones this device saw. Null when we have none at all. */
export function loadRates(): Promise<Rates | null> {
  memo ??= (async () => {
    const saved = await AsyncStorage.getItem(KEY)
      .then((s) => (s ? (JSON.parse(s) as unknown) : null))
      .catch(() => null);
    if (isRates(saved)) last = saved;
    try {
      const r = await fetch(`${apiBase()}/api/rates`);
      const got = (await r.json().catch(() => null)) as unknown;
      if (r.ok && isRates(got)) {
        last = got;
        void AsyncStorage.setItem(KEY, JSON.stringify(got)).catch(() => undefined);
        return got;
      }
    } catch {}
    memo = null; // try again next time
    return last;
  })();
  return memo;
}

/** Rates for a screen: `loading` until we know; `rates` null if none could be loaded. */
export function useRates(): { loading: boolean; rates: Rates | null } {
  const [state, setState] = useState<{ loading: boolean; rates: Rates | null }>(() => ({ loading: !last, rates: last }));
  useEffect(() => {
    let live = true;
    void loadRates().then((r) => live && setState({ loading: false, rates: r }));
    return () => {
      live = false;
    };
  }, []);
  return state;
}

/** The currencies we can convert today, as codes. */
export const availableCurrencies = (rates: Rates) => Object.keys(rates.rates).filter((c) => /^[A-Z]{3}$/.test(c));

/** How the rates were sourced, for the small print. */
export function ratesSourceLine(rates: Rates, codes: string[]): string {
  const ecb = codes.every((c) => c === 'EUR' || rates.ecb.includes(c));
  return ecb ? 'European Central Bank reference rates' : 'ExchangeRate-API and European Central Bank';
}
