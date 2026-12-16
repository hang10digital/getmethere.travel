import { geocode, type LatLng } from './geocode';
import { itemTime } from './item-types';
import { tripStops } from './trip-route';
import type { ItineraryItem, Trip } from './types';

/**
 * A trip as a KML file for Google My Maps / Google Earth: a pin for every plan (grouped by day) and the route
 * between the towns. KML needs coordinates, so each place is looked up first: towns with the same free geocoder
 * the trip map uses, and plans with OpenStreetMap's free search (about one a second, so only the first
 * MAX_VENUES, and any it can't find sit at their town).
 */
export const MAX_VENUES = 30;

const memory = new Map<string, LatLng | null>();

async function venue(query: string): Promise<LatLng | null> {
  if (memory.has(query)) return memory.get(query) ?? null;
  let at: LatLng | null = null;
  try {
    const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(query)}`);
    if (res.ok) {
      const hit = ((await res.json()) as { lat: string; lon: string }[])[0];
      if (hit) at = { lat: Number(hit.lat), lng: Number(hit.lon) };
    }
  } catch {
    // offline or blocked: the plan falls back to its town
  }
  memory.set(query, at);
  await new Promise((r) => setTimeout(r, 1100));
  return at;
}

const xml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const point = (p: LatLng) => `${p.lng.toFixed(6)},${p.lat.toFixed(6)},0`;

/** What to search for to find a plan on the map. Flights and other journeys are drawn as the route instead. */
function queryFor(item: ItineraryItem): string | null {
  if (item.category === 'travel') return null;
  const d = item.details;
  if (d.address) return d.address;
  const name = d.placeName || item.title;
  return d.location && !name.toLowerCase().includes(d.location.toLowerCase()) ? `${name}, ${d.location}` : name;
}

/** The file's text. `progress` is called as places are found (done, total). */
export async function tripKml(trip: Pick<Trip, 'title' | 'destination'>, items: ItineraryItem[], progress?: (done: number, total: number) => void): Promise<string> {
  const stops = tripStops(items);
  const towns = new Map<string, LatLng>();
  const route: LatLng[] = [];
  for (const s of stops) {
    const at = towns.get(s.name.toLowerCase()) ?? (await geocode(s.name));
    if (at) {
      towns.set(s.name.toLowerCase(), at);
      route.push(at);
    }
  }
  const dated = items.filter((i) => i.day).sort((a, b) => `${a.day}${itemTime(a)}`.localeCompare(`${b.day}${itemTime(b)}`));
  const wanted = dated.filter((i) => queryFor(i));
  const total = Math.min(MAX_VENUES, wanted.length);
  const where = new Map<string, LatLng>();
  let done = 0;
  progress?.(0, total);
  for (const item of wanted.slice(0, MAX_VENUES)) {
    const at = await venue(queryFor(item)!);
    if (at) where.set(item.id, at);
    progress?.(++done, total);
  }

  const days = [...new Set(dated.map((i) => i.day!))];
  const folders = days.map((day, n) => {
    const marks = dated
      .filter((i) => i.day === day && i.category !== 'travel')
      .map((i) => {
        const at = where.get(i.id) ?? towns.get((i.details.location ?? '').toLowerCase());
        if (!at) return '';
        const lines = [i.time ? `${i.time}` : '', i.details.location ?? '', i.details.address ?? ''].filter(Boolean).join('\n');
        return `<Placemark><name>${xml(i.title)}</name><description>${xml(lines)}</description><Point><coordinates>${point(at)}</coordinates></Point></Placemark>`;
      })
      .filter(Boolean);
    return marks.length ? `<Folder><name>Day ${n + 1} · ${day}</name>${marks.join('')}</Folder>` : '';
  });
  const line =
    route.length > 1
      ? `<Placemark><name>Route</name><Style><LineStyle><color>ff8b9f0e</color><width>3</width></LineStyle></Style><LineString><tessellate>1</tessellate><coordinates>${route.map(point).join(' ')}</coordinates></LineString></Placemark>`
      : '';
  return `<?xml version="1.0" encoding="UTF-8"?>\n<kml xmlns="http://www.opengis.net/kml/2.2"><Document><name>${xml(trip.title)}</name><description>${xml(trip.destination ?? '')}</description>${folders.join('')}${line}</Document></kml>\n`;
}

export const kmlFileName = (trip: Pick<Trip, 'title'>) =>
  `${trip.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'trip'}.kml`;
