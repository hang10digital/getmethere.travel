import { COUNTRIES, countryByCode } from './countries';
import { essentialsFor } from './country-essentials';
import { entryText } from './entry-check';
import { ENTRY_KINDS, entryFor } from './entry-rules';

/** Countries shown in the Resources country table and pages: everywhere except home (US) and Antarctica. */
export const GUIDE_COUNTRIES = COUNTRIES.filter((c) => c.code !== 'US' && c.code !== 'AQ');

/** A country's page (/countries/<slug>), where its advisory, entry rules and essentials live. */
export { countryHref as countryPath } from './country-links';

export const LEVEL_DOT: Record<number, string> = { 1: '🟢', 2: '🟡', 3: '🟠', 4: '🔴' };

/** One line on entry for a US passport, for tables and Ask AI. */
export function entryLine(code: string): string | null {
  const e = entryFor(code);
  if (!e) return null;
  return `${ENTRY_KINDS[e.kind].short}${e.stay ? ` · ${e.stay}` : ''}`;
}

/**
 * Plain-text summary of a country for Ask AI: entry (for `passports`, else a US passport), plugs, tipping, side of
 * the road, emergency.
 */
export function countryText(code: string, passports?: string[]): string | null {
  const c = countryByCode(code);
  if (!c) return null;
  const e = entryFor(code);
  const ess = essentialsFor(code);
  const parts = [`${c.name}.`];
  if (passports?.length) parts.push(entryText(passports, code));
  else if (e) parts.push(`Entry with a US passport: ${ENTRY_KINDS[e.kind].label}${e.stay ? `, stay ${e.stay}` : ''}.${e.note ? ` ${e.note}` : ''}${e.link ? ` Official: ${e.link.url}` : ''}`);
  else parts.push('Entry rules: not in our checked list; check travel.state.gov or the IATA Travel Centre.');
  if (ess?.plugs) parts.push(`Plugs type ${ess.plugs}, ${ess.power}.`);
  if (ess?.tipping) parts.push(`Tipping: ${ess.tipping}`);
  if (ess?.left) parts.push('Drives on the left.');
  if (ess?.emergency) parts.push(`Emergency: ${ess.emergency}.`);
  return parts.join(' ');
}
