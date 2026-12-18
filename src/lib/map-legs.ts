/**
 * Shared bits for the Leaflet route maps (route builder / route pages in route-map.web.tsx, the trip map in
 * trip-map.web.tsx): flight arcs, which legs follow roads, and the quiet "leg from home" style.
 *
 * Mark (2026-12-18): a road trip from San Diego that starts its route at LA looked wrong with no link back to
 * San Diego. So the leg from home (and home again) always shows, but quieter than the trip: a small house pin
 * and a dotted line. A drive follows the road, a flight is a thin dotted arc. Legs between trip stops stay
 * as they were (solid, or dashed arcs for flights).
 */
import type * as Leaflet from 'leaflet';

import { metresBetween, type LatLng } from './geocode';

/** Points along a gentle arc, so flights read as flights. Takes the short way round the date line. */
export function arc(a: LatLng, b: LatLng, steps = 28): [number, number][] {
  let lng2 = b.lng;
  if (lng2 - a.lng > 180) lng2 -= 360;
  if (a.lng - lng2 > 180) lng2 += 360;
  const dx = lng2 - a.lng;
  const dy = b.lat - a.lat;
  const len = Math.hypot(dx, dy) || 1;
  const bend = Math.min(0.18, 4 / Math.max(1, len)) * len;
  const mx = (a.lng + lng2) / 2 - (dy / len) * bend;
  const my = (a.lat + b.lat) / 2 + (dx / len) * bend;
  const pts: [number, number][] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    pts.push([(1 - t) ** 2 * a.lat + 2 * (1 - t) * t * my + t ** 2 * b.lat, (1 - t) ** 2 * a.lng + 2 * (1 - t) * t * mx + t ** 2 * lng2]);
  }
  return pts;
}

/** Travel modes that go by road, so their line follows the road once OpenStreetMap answers. */
export const isRoadMode = (mode: string | undefined) => mode === 'car' || mode === 'bus' || mode === 'drive' || mode === 'rental';

/** How a leg is drawn: a flight arc, a road (straight until the road arrives), or a straight line. */
export type LegShape = 'flight' | 'road' | 'line';

/** Drives under this are how most people would get there when we don't know (San Diego → LA is ~180 km). */
const DRIVE_GUESS_KM = 600;

/** The shape of the leg from home: what they said, else a drive when it's close and a flight when it's far. */
export function homeLegShape(mode: string | undefined, a: LatLng, b: LatLng): LegShape {
  if (mode === 'flight') return 'flight';
  if (isRoadMode(mode)) return 'road';
  if (mode && mode !== 'other') return 'line';
  return metresBetween(a, b) / 1000 < DRIVE_GUESS_KM ? 'road' : 'flight';
}

export function legShape(mode: string | undefined): LegShape {
  return mode === 'flight' ? 'flight' : isRoadMode(mode) ? 'road' : 'line';
}

/** Whether the home end should be in the map's view: yes when close, no for a long flight (it would take over). */
export const homeInView = (a: LatLng, b: LatLng) => metresBetween(a, b) / 1000 < 1500;

/** The quiet leg from home: thinner, fainter and dotted (round dots), so the trip's own legs lead. */
export const HOME_LEG = { weight: 3.5, opacity: 0.75, dashArray: '0.1 7', lineCap: 'round' as const };

/** Keep a's longitude within 180° of b's, so a line between them goes the short way. */
export function nearLng(a: LatLng, b: LatLng): LatLng {
  let lng = a.lng;
  while (lng - b.lng > 180) lng -= 360;
  while (b.lng - lng > 180) lng += 360;
  return { ...a, lng };
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

/** A small house pin with the place's name, quieter than the numbered stops. Centred on the point. */
export function homePinHtml(accent: string, name: string, nudge: [number, number] = [0, 0]): string {
  const label = name ? `<div style="background:rgba(255,255,255,.85);color:#10302b;border-radius:8px;padding:0 5px;font:500 11px system-ui;white-space:nowrap;box-shadow:0 1px 2px rgba(0,0,0,.15)">${esc(name)}</div>` : '';
  return `<div style="display:flex;width:max-content;align-items:center;gap:5px;transform:translate(${nudge[0] - 11}px,${nudge[1] - 11}px)"><div style="background:#fff;border:2px solid ${accent};border-radius:999px;width:22px;height:22px;flex-shrink:0;display:flex;align-items:center;justify-content:center;box-shadow:0 1px 4px rgba(0,0,0,.25)"><svg width="12" height="12" viewBox="0 0 24 24" fill="${accent}" aria-hidden="true"><path d="M12 3 2 11.5h3V21h5.5v-6h3v6H19v-9.5h3z"/></svg></div>${label}</div>`;
}

/**
 * Put the house pin on the map. When a stop pin sits on top of it at the current zoom (San Diego under LA on a
 * coast-long phone map), the house is nudged just clear of it, the way it lies, so home always shows. Its name
 * shows only when no stop pin is right next to it, so labels never pile up.
 */
export function addHomePin(L: typeof Leaflet, map: Leaflet.Map, at: LatLng, name: string, accent: string, others: LatLng[]): Leaflet.Marker {
  const marker = L.marker([at.lat, at.lng], {
    icon: L.divIcon({ className: '', html: homePinHtml(accent, name), iconSize: [0, 0] }),
    title: `Home: ${name}`,
    interactive: false,
    keyboard: false,
  }).addTo(map);
  let last = '';
  const fit = () => {
    const me = map.latLngToContainerPoint([at.lat, at.lng]);
    const pins = others.map((o) => map.latLngToContainerPoint([o.lat, o.lng]));
    // The nearest stop pin, and how far the house must move to clear it (pins are ~26px, the house 22px).
    let near: Leaflet.Point | null = null;
    for (const p of pins) if (!near || p.distanceTo(me) < near.distanceTo(me)) near = p;
    const CLEAR = 30;
    let nudge: [number, number] = [0, 0];
    if (near && near.distanceTo(me) < CLEAR) {
      const dx = me.x - near.x;
      const dy = me.y - near.y;
      const len = Math.hypot(dx, dy);
      const [ux, uy] = len < 1 ? [0, 1] : [dx / len, dy / len];
      nudge = [Math.round(near.x + ux * CLEAR - me.x), Math.round(near.y + uy * CLEAR - me.y)];
    }
    const x = me.x + nudge[0];
    const y = me.y + nudge[1];
    const crowded = pins.some((p) => Math.abs(p.y - y) < 26 && Math.abs(p.x - x) < 140);
    const key = `${nudge.join(',')}:${crowded}`;
    if (key === last) return;
    last = key;
    marker.setIcon(L.divIcon({ className: '', html: homePinHtml(accent, crowded ? '' : name, nudge), iconSize: [0, 0] }));
    marker.setZIndexOffset(nudge[0] || nudge[1] ? 500 : -100);
  };
  map.on('zoomend', fit);
  map.whenReady(fit);
  return marker;
}
