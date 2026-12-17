/**
 * Countries people visit most, most popular first (Mark, 2026-12-16): long country lists in filter sheets
 * start with these rather than Albania and Antarctica. Codes and the names our data uses (plus common
 * variants). Anything not listed follows, in the list's own order.
 */
const TOP: [string, ...string[]][] = [
  ['US', 'United States', 'USA', 'United States of America'],
  ['IT', 'Italy'],
  ['FR', 'France'],
  ['JP', 'Japan'],
  ['ES', 'Spain'],
  ['GB', 'United Kingdom', 'UK', 'England'],
  ['MX', 'Mexico'],
  ['GR', 'Greece'],
  ['PT', 'Portugal'],
  ['TH', 'Thailand'],
  ['DE', 'Germany'],
  ['CA', 'Canada'],
  ['AU', 'Australia'],
  ['TR', 'Turkey', 'Türkiye'],
  ['NL', 'Netherlands'],
  ['AE', 'United Arab Emirates', 'UAE'],
  ['IE', 'Ireland'],
  ['CH', 'Switzerland'],
  ['AT', 'Austria'],
  ['HR', 'Croatia'],
  ['ID', 'Indonesia'],
  ['VN', 'Vietnam'],
  ['KR', 'South Korea', 'Korea'],
  ['SG', 'Singapore'],
  ['NZ', 'New Zealand'],
  ['IS', 'Iceland'],
  ['CN', 'China'],
  ['MA', 'Morocco'],
  ['CZ', 'Czech Republic', 'Czechia'],
  ['PE', 'Peru'],
  ['CR', 'Costa Rica'],
  ['BR', 'Brazil'],
  ['ZA', 'South Africa'],
  ['EG', 'Egypt'],
  ['IN', 'India'],
  ['AR', 'Argentina'],
  ['CO', 'Colombia'],
  ['HU', 'Hungary'],
  ['DK', 'Denmark'],
  ['NO', 'Norway'],
  ['SE', 'Sweden'],
  ['BE', 'Belgium'],
  ['PL', 'Poland'],
  ['HK', 'Hong Kong'],
  ['PH', 'Philippines'],
  ['MY', 'Malaysia'],
  ['DO', 'Dominican Republic'],
  ['PR', 'Puerto Rico'],
  ['JM', 'Jamaica'],
  ['BS', 'Bahamas'],
  ['CL', 'Chile'],
  ['FI', 'Finland'],
  ['MT', 'Malta'],
  ['CY', 'Cyprus'],
  ['IL', 'Israel'],
  ['JO', 'Jordan'],
  ['TW', 'Taiwan'],
  ['KH', 'Cambodia'],
  ['LK', 'Sri Lanka'],
  ['MV', 'Maldives'],
  ['TZ', 'Tanzania'],
  ['KE', 'Kenya'],
];

const RANK = new Map<string, number>();
TOP.forEach((names, i) => names.forEach((n) => RANK.set(n.toLowerCase(), i)));

/** Where a country (code or name, flag emoji allowed in front) sits in the popular list; undefined if not in it. */
export function popularCountryRank(v: string): number | undefined {
  const key = v
    .replace(/^[\u{1F1E6}-\u{1F1FF}]{2}\s*/u, '')
    .trim()
    .toLowerCase();
  return RANK.get(key);
}
