import 'leaflet/dist/leaflet.css';

import type * as Leaflet from 'leaflet';
import { createElement, useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Accent } from '@/constants/theme';
import { useScheme } from '@/lib/color-scheme';
import type { LatLng } from '@/lib/geocode';
import { addHomePin, arc, HOME_LEG, homeInView, homeLegShape, legShape, nearLng, type LegShape } from '@/lib/map-legs';
import { roadLine } from '@/lib/roads';
import { cityPoint, pointNear, routePoints } from '@/lib/route-points';

import type { RouteMapEnd, RouteMapProps, RouteMapStop } from './route-map-types';
import { ThemedText } from './themed-text';

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

/** The route's stops, placed together so an ambiguous town lands between its neighbours (route-points.ts). */
async function place(list: RouteMapStop[], routeKey?: string, modes: string[] = []) {
  const at = await routePoints(list, routeKey, modes).catch(() => list.map(() => null));
  return list.map((s, i) => ({ s, at: at[i] ?? null }));
}

/** Suggested cities: the town by that name nearest the route. */
async function placeIdeas(list: RouteMapStop[], anchors: LatLng[]) {
  return Promise.all(list.map(async (s) => ({ s, at: await pointNear(s, anchors).catch(() => null) })));
}

const endPoint = (e: RouteMapEnd | null | undefined) => (e?.name ? cityPoint(e.name, e.country) : Promise.resolve(null));
const sameName = (a: string, b: string | undefined) => !!b && a.trim().toLowerCase() === b.trim().toLowerCase();

/**
 * A route on a map: numbered pins in order joined by lines (flights as dashed arcs, drives along the road), and
 * faint "+" pins for suggested cities that add themselves when tapped. When the trip starts from (or ends at)
 * home, home is a small house pin joined by a quiet dotted leg. OpenStreetMap tiles through Leaflet.
 */
export function RouteMap({ stops, modes = [], ideas = [], onIdea, onStop, from, back, height = 300, routeKey }: RouteMapProps) {
  const scheme = useScheme();
  const holder = useRef<HTMLDivElement | null>(null);
  const key = stops.map((s) => s.key).join('|');
  const ideaKey = ideas.map((s) => s.key).join('|');
  const endKey = [from?.name ?? '', from?.country ?? '', back?.name ?? '', back?.country ?? ''].join('|');
  const [placed, setPlaced] = useState<{
    key: string;
    stops: { s: RouteMapStop; at: LatLng | null }[];
    ideas: { s: RouteMapStop; at: LatLng | null }[];
    from: LatLng | null;
    back: LatLng | null;
  } | null>(null);
  const handlers = useRef({ onIdea, onStop });
  useEffect(() => {
    handlers.current = { onIdea, onStop };
  });

  useEffect(() => {
    let live = true;
    void (async () => {
      // Explore routes pass their modes (a flown-to stop is never second-guessed); the builder's change as you edit.
      const a = await place(stops, routeKey, routeKey ? modes : []);
      const anchors = a.map((x) => x.at).filter((p): p is LatLng => !!p);
      const [b, f, h] = await Promise.all([placeIdeas(ideas, anchors), endPoint(from), endPoint(back)]);
      if (live) setPlaced({ key: `${key}#${ideaKey}#${endKey}`, stops: a, ideas: b, from: f, back: h });
    })();
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, ideaKey, endKey]);

  const modeKey = `${modes.join(',')}#${from?.mode ?? ''}#${back?.mode ?? ''}`;
  useEffect(() => {
    const el = holder.current;
    if (!el || !placed) return;
    let map: Leaflet.Map | null = null;
    let cancelled = false;
    void import('leaflet').then((mod) => {
      const L = (mod as unknown as { default?: typeof Leaflet }).default ?? (mod as unknown as typeof Leaflet);
      if (cancelled) return;
      // + / − buttons and pinch zoom; the scroll wheel only zooms once the map is clicked, so the page still scrolls.
      map = L.map(el, { scrollWheelZoom: false, worldCopyJump: true, attributionControl: true, zoomControl: true });
      const m0 = map;
      m0.on('click', () => m0.scrollWheelZoom.enable());
      m0.on('mouseout', () => m0.scrollWheelZoom.disable());
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        className: scheme === 'dark' ? 'gmt-tiles-dark' : '',
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }).addTo(map);
      const bounds: [number, number][] = [];
      // Keep longitudes continuous so a hop over the Pacific goes the short way.
      const pts = placed.stops.map((p) => p.at);
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1];
        const b = pts[i];
        if (!a || !b) continue;
        let lng = b.lng;
        while (lng - a.lng > 180) lng -= 360;
        while (a.lng - lng > 180) lng += 360;
        pts[i] = { ...b, lng };
      }
      // Each line, and where it goes, so drives can swap their straight line for the road once it arrives.
      const roads: { line: Leaflet.Polyline; a: LatLng; b: LatLng }[] = [];
      const draw = (a: LatLng, b: LatLng, shape: LegShape, quiet: boolean) => {
        const flying = shape === 'flight';
        const pts2 = flying ? arc(a, b) : ([[a.lat, a.lng], [b.lat, b.lng]] as [number, number][]);
        const style = quiet
          ? { ...HOME_LEG, weight: flying ? 2.5 : HOME_LEG.weight }
          : { weight: flying ? 2.5 : 3.5, opacity: 0.9, dashArray: flying ? '6 8' : undefined };
        const line = L.polyline(pts2, { color: Accent, interactive: false, ...style }).addTo(map!);
        if (shape === 'road') roads.push({ line, a, b });
        return pts2;
      };
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1];
        const b = pts[i];
        if (!a || !b) continue;
        bounds.push(...draw(a, b, legShape(modes[i - 1]), false));
      }
      // Home: a house pin and a quiet dotted leg to the first stop (and from the last stop, when they go back).
      const first = pts.find((p) => !!p) ?? null;
      const last = [...pts].reverse().find((p) => !!p) ?? null;
      const homes: { at: LatLng; name: string }[] = [];
      const stopsAt = pts.filter((p): p is LatLng => !!p);
      const homePin = (at: LatLng, name: string) => {
        if (homes.some((h) => Math.abs(h.at.lat - at.lat) < 0.05 && Math.abs(h.at.lng - at.lng) < 0.05)) return;
        homes.push({ at, name });
        addHomePin(L, map!, at, name, Accent, stopsAt);
      };
      if (placed.from && first && from) {
        const at = nearLng(placed.from, first);
        draw(at, first, homeLegShape(from.mode, at, first), true);
        homePin(at, from.name);
        if (homeInView(at, first)) bounds.push([at.lat, at.lng]);
      }
      if (placed.back && last && back) {
        const at = nearLng(placed.back, last);
        draw(last, at, homeLegShape(back.mode, last, at), true);
        homePin(at, back.name);
        if (homeInView(last, at)) bounds.push([at.lat, at.lng]);
      }
      // Drives follow the road (OpenStreetMap through our cached /api/route); the straight line stays if it can't.
      for (const r of roads) {
        void roadLine(r.a, r.b).then((got) => {
          if (cancelled || !got?.points?.length) return;
          const shift = r.a.lng - got.points[0][1];
          const turn = Math.abs(shift) > 180 ? Math.round(shift / 360) * 360 : 0;
          r.line.setLatLngs([[r.a.lat, r.a.lng], ...got.points.map(([lat, lng]) => [lat, lng + turn] as [number, number]), [r.b.lat, r.b.lng]]);
        });
      }
      pts.forEach((at, i) => {
        if (!at) return;
        bounds.push([at.lat, at.lng]);
        const name = placed.stops[i].s.name;
        const m = L.marker([at.lat, at.lng], {
          icon: L.divIcon({
            className: '',
            html: `<div style="display:flex;width:max-content;align-items:center;gap:6px;transform:translate(-13px,-13px)"><div style="background:${Accent};color:#fff;border:2px solid #fff;border-radius:999px;width:26px;height:26px;flex-shrink:0;display:flex;align-items:center;justify-content:center;font:700 12px system-ui;box-shadow:0 2px 6px rgba(0,0,0,.3)">${i + 1}</div><div style="background:rgba(255,255,255,.92);color:#10302b;border-radius:8px;padding:1px 6px;font:600 12px system-ui;white-space:nowrap;box-shadow:0 1px 3px rgba(0,0,0,.2)">${esc(name)}</div></div>`,
            iconSize: [0, 0],
          }),
          title: name,
        }).addTo(map!);
        m.on('click', () => handlers.current.onStop?.(i));
      });
      placed.ideas.forEach(({ s, at }) => {
        // Home already has its pin; don't offer it as a stop on top of it.
        if (!at || (homes.length && (sameName(s.name, from?.name) || sameName(s.name, back?.name)))) return;
        const m = L.marker([at.lat, at.lng], {
          icon: L.divIcon({
            className: '',
            html: `<div style="display:flex;width:max-content;align-items:center;gap:4px;transform:translate(-11px,-11px);cursor:pointer;opacity:.9"><div style="background:#fff;color:${Accent};border:2px dashed ${Accent};border-radius:999px;width:22px;height:22px;flex-shrink:0;display:flex;align-items:center;justify-content:center;font:700 15px system-ui">+</div><div style="background:rgba(255,255,255,.85);color:#10302b;border-radius:8px;padding:0 5px;font:500 11px system-ui;white-space:nowrap">${esc(s.name)}</div></div>`,
            iconSize: [0, 0],
          }),
          title: `Add ${s.name}`,
        }).addTo(map!);
        m.on('click', () => handlers.current.onIdea?.(s.key));
        if (bounds.length < 2) bounds.push([at.lat, at.lng]);
      });
      if (bounds.length === 1) map.setView(bounds[0], 7);
      else if (bounds.length) map.fitBounds(bounds, { padding: [36, 36], maxZoom: 9 });
      else map.setView([30, 10], 2);
    });
    return () => {
      cancelled = true;
      map?.remove();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [placed, scheme, modeKey]);

  return (
    <View style={[styles.frame, { height }]}>
      {createElement('style', null, '.gmt-tiles-dark{filter:invert(1) hue-rotate(180deg) brightness(.9) contrast(.9)}')}
      {createElement('div', { ref: holder, style: { width: '100%', height: '100%' } })}
      {!placed ? (
        <View style={styles.loading} pointerEvents="none">
          <ThemedText type="small" themeColor="textSecondary">
            Finding the route…
          </ThemedText>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { width: '100%', borderRadius: 18, overflow: 'hidden', backgroundColor: '#e8eef0' },
  loading: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
});
