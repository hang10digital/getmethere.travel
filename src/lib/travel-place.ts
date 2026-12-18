/**
 * Whether a place shows up for other travellers: an admin's choice first, then the rules in
 * travel-rules.ts (Google types, then the name). See travel-rules.ts for why.
 */
import { contentEdits } from './content-edits';
import { checkTravelPlace } from './travel-rules';

export { checkTravelPlace, everydayFromTypes, type TravelCheck } from './travel-rules';

/** An admin's choice for a place key ("san diego/fade-barbershop"): true hidden, false shown anyway, undefined none. */
export function adminHidden(placeKey: string): boolean | undefined {
  const h = contentEdits('place')[placeKey]?.hidden;
  // The closed-place check (place_candidate_add_dedupe.sql) saves the text "true".
  if (h === 'true' || h === 'false') return h === 'true';
  return typeof h === 'boolean' ? h : undefined;
}

/** Why an admin hid a place. Saved as data.why next to data.hidden. */
export type HiddenWhy = 'closed' | 'changed' | 'everyday' | 'duplicate' | 'other';
export const HIDDEN_WHY: { id: HiddenWhy; label: string; hint: string }[] = [
  { id: 'closed', label: 'Closed for good', hint: 'Shut down, demolished or no longer trading.' },
  { id: 'changed', label: 'No longer a hotel or place to visit', hint: 'Now flats, condos, offices or private.' },
  { id: 'everyday', label: 'Not a travel place', hint: 'A barber, gym, home or other everyday stop.' },
  { id: 'duplicate', label: 'Duplicate page', hint: 'The same place is listed under another name.' },
  { id: 'other', label: 'Something else', hint: 'Say why in the note.' },
];

/** The reason and note an admin gave for hiding a place, if any. */
export function hiddenReason(placeKey: string): { why: HiddenWhy | null; note: string } {
  const d = contentEdits('place')[placeKey] ?? {};
  const why = HIDDEN_WHY.some((w) => w.id === d.why) ? (d.why as HiddenWhy) : null;
  return { why, note: typeof d.note === 'string' ? d.note : '' };
}

/** Whether a place may show up for other travellers. `placeKey` is its places-table key. */
export function isListedPlace(placeKey: string | null, name: string, everyday?: boolean): boolean {
  const admin = placeKey ? adminHidden(placeKey) : undefined;
  if (admin !== undefined) return !admin;
  if (everyday !== undefined) return !everyday;
  return checkTravelPlace(name).travel;
}
