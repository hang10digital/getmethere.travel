/**
 * Every country (plus a few territories people count as their own trip), by ISO 3166-1 alpha-2 code.
 * Profiles store "countries visited" as these codes; the flag emoji comes from the code.
 */
import type { Continent } from './places';

type Country = { code: string; name: string; continent: Continent };

const RAW: Record<Continent, string> = {
  Africa:
    'DZ Algeria,AO Angola,BJ Benin,BW Botswana,BF Burkina Faso,BI Burundi,CV Cape Verde,CM Cameroon,CF Central African Republic,TD Chad,KM Comoros,CG Congo,CD DR Congo,CI Côte d’Ivoire,DJ Djibouti,EG Egypt,GQ Equatorial Guinea,ER Eritrea,SZ Eswatini,ET Ethiopia,GA Gabon,GM Gambia,GH Ghana,GN Guinea,GW Guinea-Bissau,KE Kenya,LS Lesotho,LR Liberia,LY Libya,MG Madagascar,MW Malawi,ML Mali,MR Mauritania,MU Mauritius,MA Morocco,MZ Mozambique,NA Namibia,NE Niger,NG Nigeria,RE Réunion,RW Rwanda,ST São Tomé and Príncipe,SN Senegal,SC Seychelles,SL Sierra Leone,SO Somalia,ZA South Africa,SS South Sudan,SD Sudan,TZ Tanzania,TG Togo,TN Tunisia,UG Uganda,ZM Zambia,ZW Zimbabwe',
  Asia:
    'AF Afghanistan,AM Armenia,AZ Azerbaijan,BH Bahrain,BD Bangladesh,BT Bhutan,BN Brunei,KH Cambodia,CN China,HK Hong Kong,IN India,ID Indonesia,IR Iran,IQ Iraq,IL Israel,JP Japan,JO Jordan,KZ Kazakhstan,KW Kuwait,KG Kyrgyzstan,LA Laos,LB Lebanon,MO Macau,MY Malaysia,MV Maldives,MN Mongolia,MM Myanmar,NP Nepal,KP North Korea,OM Oman,PK Pakistan,PS Palestine,PH Philippines,QA Qatar,SA Saudi Arabia,SG Singapore,KR South Korea,LK Sri Lanka,SY Syria,TW Taiwan,TJ Tajikistan,TH Thailand,TL Timor-Leste,TM Turkmenistan,AE United Arab Emirates,UZ Uzbekistan,VN Vietnam,YE Yemen',
  Europe:
    'AL Albania,AD Andorra,AT Austria,BY Belarus,BE Belgium,BA Bosnia and Herzegovina,BG Bulgaria,HR Croatia,CY Cyprus,CZ Czechia,DK Denmark,EE Estonia,FO Faroe Islands,FI Finland,FR France,GE Georgia,DE Germany,GI Gibraltar,GR Greece,GL Greenland,HU Hungary,IS Iceland,IE Ireland,IT Italy,XK Kosovo,LV Latvia,LI Liechtenstein,LT Lithuania,LU Luxembourg,MT Malta,MD Moldova,MC Monaco,ME Montenegro,NL Netherlands,MK North Macedonia,NO Norway,PL Poland,PT Portugal,RO Romania,RU Russia,SM San Marino,RS Serbia,SK Slovakia,SI Slovenia,ES Spain,SE Sweden,CH Switzerland,TR Turkey,UA Ukraine,GB United Kingdom,VA Vatican City',
  'North America':
    'AG Antigua and Barbuda,AW Aruba,BS Bahamas,BB Barbados,BZ Belize,BM Bermuda,CA Canada,KY Cayman Islands,CR Costa Rica,CU Cuba,CW Curaçao,DM Dominica,DO Dominican Republic,SV El Salvador,GD Grenada,GP Guadeloupe,GT Guatemala,HT Haiti,HN Honduras,JM Jamaica,MQ Martinique,MX Mexico,NI Nicaragua,PA Panama,PR Puerto Rico,KN Saint Kitts and Nevis,LC Saint Lucia,VC Saint Vincent and the Grenadines,TT Trinidad and Tobago,TC Turks and Caicos,US United States,VI US Virgin Islands,VG British Virgin Islands',
  'South America':
    'AR Argentina,BO Bolivia,BR Brazil,CL Chile,CO Colombia,EC Ecuador,GF French Guiana,GY Guyana,PY Paraguay,PE Peru,SR Suriname,UY Uruguay,VE Venezuela',
  Oceania:
    'AU Australia,CK Cook Islands,FJ Fiji,PF French Polynesia,GU Guam,KI Kiribati,MH Marshall Islands,FM Micronesia,NR Nauru,NC New Caledonia,NZ New Zealand,PW Palau,PG Papua New Guinea,WS Samoa,SB Solomon Islands,TO Tonga,TV Tuvalu,VU Vanuatu',
  Antarctica: 'AQ Antarctica',
};

export const COUNTRIES: Country[] = Object.entries(RAW)
  .flatMap(([continent, list]) =>
    list.split(',').map((entry) => ({ code: entry.slice(0, 2), name: entry.slice(3), continent: continent as Continent })),
  )
  .sort((a, b) => a.name.localeCompare(b.name));

const BY_CODE = new Map(COUNTRIES.map((c) => [c.code, c]));
const BY_NAME = new Map(COUNTRIES.map((c) => [c.name.toLowerCase(), c]));
// Names the explorer's gazetteer (places.ts) uses that differ from the list above.
BY_NAME.set('usa', BY_CODE.get('US')!);
BY_NAME.set('uk', BY_CODE.get('GB')!);

export const countryByCode = (code: string) => BY_CODE.get(code.toUpperCase());
// Straight apostrophes ("Côte d'Ivoire", as the city index has it) find the curly-quoted name.
export const countryByName = (name: string) => BY_NAME.get(name.trim().toLowerCase().replace(/'/g, '’'));

/** "JP" → 🇯🇵 */
export function flag(code: string): string {
  if (!/^[A-Za-z]{2}$/.test(code) || code.toUpperCase() === 'XK') return '🏳️';
  return String.fromCodePoint(...[...code.toUpperCase()].map((c) => 0x1f1a5 + c.charCodeAt(0)));
}

/** Countries whose name starts with (or contains) the query, best matches first. */
export function searchCountries(query: string, limit = 8): Country[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const starts = COUNTRIES.filter((c) => c.name.toLowerCase().startsWith(q) || c.code.toLowerCase() === q);
  const contains = COUNTRIES.filter((c) => !starts.includes(c) && c.name.toLowerCase().includes(q));
  return [...starts, ...contains].slice(0, limit);
}
