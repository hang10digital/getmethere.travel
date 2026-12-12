/**
 * A sample day's stops as the pages show them: the real place (Petco Park, not "Padres game in
 * Downtown"), what they did there, its kind ("Bars & cocktails"), or that it's a loose idea with no
 * place picked. Photos are looked up by the place's own name, so "Tacos in Mission Hills" doesn't get a
 * photo of the neighbourhood sign, and ideas get no photo at all.
 */
import { placeId } from './discover';
import { planKind } from './plan-kind';
import { kindLine, kindOf } from './thing-kinds';
import type { ItineraryItem } from './types';

export type DayStop = {
  item: ItineraryItem;
  /** The place's name, or the idea as written ("Dinner in Pacific Beach"). */
  name: string;
  /** What they did there, when it isn't the name ("Padres game"). */
  doing?: string;
  area?: string;
  idea: boolean;
  /** "Bars & cocktails · Mexican", or "Loose plan" for an idea. */
  label: string;
  kind: string;
  /** For photos and links: the place with its real name. Null for an idea. */
  place: { title: string; location?: string; category: ItineraryItem['category']; subtype: string; photoUrl?: string } | null;
  /** Its place page key, for a link ("petco-park"). */
  placeKey?: string;
};

export function dayStop(item: ItineraryItem, cityName: string): DayStop {
  const k = planKind(item, cityName);
  if (k.kind === 'idea') {
    return { item, name: item.title, area: k.area, idea: true, label: 'Loose plan, no place picked', kind: 'idea', place: null };
  }
  const shape = { title: k.name, doing: k.doing ? [k.doing] : undefined, tips: item.details.notes ? [{ text: item.details.notes }] : [], subtype: item.subtype };
  return {
    item,
    name: k.name,
    doing: k.doing,
    area: k.area,
    idea: false,
    label: item.category === 'activity' ? kindLine(shape) : item.category === 'stay' ? 'Where they stayed' : '',
    kind: item.category === 'activity' ? kindOf(shape).value : item.category,
    place: { title: k.name, location: item.details.location, category: item.category, subtype: item.subtype, photoUrl: item.details.photoUrl },
    placeKey: placeId(k.name),
  };
}

/** How long between two stops, from straight-line distance: a walk under 1.5 km, otherwise a drive. */
export function legText(km: number): string {
  if (km < 0.25) return 'Next door';
  if (km < 1.5) return `${Math.max(2, Math.round((km * 1.3) / 0.08))} min walk`;
  // City driving: about 30 km/h door to door with parking, a bit faster on longer hops.
  const mins = Math.round(((km * 1.25) / (km > 15 ? 55 : 30)) * 60 + 5);
  return mins >= 60 ? `${Math.floor(mins / 60)} h ${mins % 60 ? `${mins % 60} min ` : ''}drive` : `${mins} min drive`;
}
