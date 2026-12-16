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
  return typeof h === 'boolean' ? h : undefined;
}

/** Whether a place may show up for other travellers. `placeKey` is its places-table key. */
export function isListedPlace(placeKey: string | null, name: string, everyday?: boolean): boolean {
  const admin = placeKey ? adminHidden(placeKey) : undefined;
  if (admin !== undefined) return !admin;
  if (everyday !== undefined) return !everyday;
  return checkTravelPlace(name).travel;
}
