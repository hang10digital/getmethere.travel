import 'leaflet/dist/leaflet.css';

import type * as Leaflet from 'leaflet';
import { createElement, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { useScheme } from '@/lib/color-scheme';
import { formatDay } from '@/lib/dates';
import { isDetour, resolveAlong } from '@/lib/city-pick';
import { cityHits, geocode, type LatLng } from '@/lib/geocode';
import { addHomePin, arc, HOME_LEG, homeInView, homeLegShape, legShape, type LegShape } from '@/lib/map-legs';
import { roadLine } from '@/lib/roads';
import { tripStops } from '@/lib/trip-route';
import type { ItineraryItem } from '@/lib/types';

import { MapPlans, type TripMapProps } from './map-plans';
import { ThemedText } from './themed-text';

type Placed = { name: string; day: string; via?: string; at: LatLng; items: ItineraryItem[] };

/** A place the trip only leaves from (or only comes back to): nothing but the journey there. Usually home. */
const onlyTravel = (p: Placed | undefined) => !!p && p.items.length > 0 && p.items.every((i) => i.category === 'travel');
const near = (a: LatLng, b: LatLng) => Math.abs(a.lat - b.lat) < 0.05 && Math.abs(a.lng - b.lng) < 0.05;

/**
 * Where the trip starts from and ends at when that's home: the first place if all it has is the journey out,
 * and the last place if all it has is the journey back to that same place. These get a house pin and a quiet
 * dotted leg, not a number, so the trip's own places lead.
 */
function homeEnds(list: Placed[]): { from: boolean; back: boolean } {
  if (list.length < 2) return { from: false, back: false };
  const from = onlyTravel(list[0]);
  const lastP = list[list.length - 1];
  const back = list.length > 2 && onlyTravel(lastP) && (from ? near(lastP.at, list[0].at) : false);
  return { from, back };
}

/**
 * A bird's-eye map of the trip: each place in order, joined by route lines, zoomed to fit.
 * Web only for now (Leaflet with OpenStreetMap tiles; place names via the free Open-Meteo geocoder).
 */
export function TripMap({ items, openId, onOpen, renderOpen }: TripMapProps) {
  const scheme = useScheme();
  const stops = useMemo(() => tripStops(items), [items]);
  const key = stops.map((s) => s.name).join('|');
  const [placed, setPlaced] = useState<{ key: string; list: Placed[]; missing: string[] } | null>(null);
  const holder = useRef<HTMLDivElement | null>(null);
  // The drawn map and its pins, so the open plan's pin can stand out without redrawing everything.
  const drawn = useRef<{ map: Leaflet.Map; L: typeof Leaflet; pins: { marker: Leaflet.Marker; n: number; ids: Set<string> }[] } | null>(null);
  const openRef = useRef(onOpen);
  useEffect(() => {
    openRef.current = onOpen;
  });
  const [drawnAt, setDrawnAt] = useState(0);
  const openIdRef = useRef(openId);
  useEffect(() => {
    openIdRef.current = openId;
  });

  // Find each stop on the map.
  useEffect(() => {
    let live = true;
    (async () => {
      let list: Placed[] = [];
      const missing: string[] = [];
      for (const s of stops) {
        const at = await geocode(s.name);
        if (at) list.push({ ...s, at });
        else missing.push(s.name);
      }
      // A town name that means several places ("Carmel") can land far off the trip: re-pick those between their
      // neighbours, and leave one off the map rather than pin it in the wrong state (city-pick.ts).
      const pts = list.map((p) => p.at);
      if (pts.some((_, i) => isDetour(pts, i))) {
        const cands = await Promise.all(
          list.map(async (p, i) => {
            if (!isDetour(pts, i)) return [p.at];
            // Only towns in the same country as the first match ("New York" never becomes New York, England).
            const hits = await cityHits(p.name.split(',')[0]).catch(() => []);
            const same = hits.filter((h) => h.country === hits[0]?.country);
            return same.length ? same : [p.at];
          }),
        );
        const countryOf = (i: number) => (cands[i].length > 1 ? (cands[i][0] as { country?: string }).country : undefined);
        const { points } = await resolveAlong(cands, (i) =>
          countryOf(i) ? cityHits(list[i].name.split(',')[0], countryOf(i), true).catch(() => []) : Promise.resolve([]),
        );
        const kept: Placed[] = [];
        list.forEach((p, i) => {
          const at = points[i];
          if (at) kept.push({ ...p, at: { lat: at.lat, lng: at.lng } });
          else missing.push(p.name);
        });
        list = kept;
      }
      // Keep longitudes continuous along the route, so a hop across the Pacific goes the short way.
      for (let i = 1; i < list.length; i++) {
        let lng = list[i].at.lng;
        while (lng - list[i - 1].at.lng > 180) lng -= 360;
        while (list[i - 1].at.lng - lng > 180) lng += 360;
        list[i] = { ...list[i], at: { ...list[i].at, lng } };
      }
      if (live) setPlaced({ key, list, missing });
    })();
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  // Draw it.
  useEffect(() => {
    const el = holder.current;
    if (!el || !placed || placed.list.length === 0) return;
    let map: Leaflet.Map | null = null;
    let cancelled = false;
    void import('leaflet').then((mod) => {
      const L = (mod as unknown as { default?: typeof Leaflet }).default ?? (mod as unknown as typeof Leaflet);
      if (cancelled) return;
      map = L.map(el, { scrollWheelZoom: false, worldCopyJump: true, attributionControl: true });
      // OpenStreetMap's own tiles: free and keyless for light use, with attribution. Dimmed in dark mode.
      // Swap for a keyed provider before launch (their usage policy doesn't allow heavy traffic).
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        className: scheme === 'dark' ? 'gmt-tiles-dark' : '',
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      }).addTo(map);

      const list = placed.list;
      const bounds: [number, number][] = [];
      const ends = homeEnds(list);
      const roads: { line: Leaflet.Polyline; a: LatLng; b: LatLng }[] = [];
      for (let i = 1; i < list.length; i++) {
        const a = list[i - 1].at;
        const b = list[i].at;
        const quiet = (ends.from && i === 1) || (ends.back && i === list.length - 1);
        const shape: LegShape = quiet ? homeLegShape(list[i].via, a, b) : legShape(list[i].via);
        const flying = shape === 'flight';
        const line = flying ? arc(a, b, 32) : ([[a.lat, a.lng], [b.lat, b.lng]] as [number, number][]);
        const style = quiet
          ? { ...HOME_LEG, weight: flying ? 2.5 : HOME_LEG.weight }
          : { weight: flying ? 2.5 : 3.5, opacity: 0.85, dashArray: flying ? '6 8' : undefined };
        const drawn = L.polyline(line, { color: Accent, interactive: false, ...style }).addTo(map);
        if (shape === 'road') roads.push({ line: drawn, a, b });
        // A long flight from home stays out of the view, so it doesn't take over the map.
        if (!quiet || homeInView(a, b)) bounds.push(...line);
        else bounds.push(i === 1 ? [b.lat, b.lng] : [a.lat, a.lng]);
      }
      // Drives follow the road once OpenStreetMap answers (cached /api/route); the straight line stays if not.
      for (const r of roads) {
        void roadLine(r.a, r.b).then((got) => {
          if (cancelled || !got?.points?.length) return;
          const shift = r.a.lng - got.points[0][1];
          const turn = Math.abs(shift) > 180 ? Math.round(shift / 360) * 360 : 0;
          r.line.setLatLngs([[r.a.lat, r.a.lng], ...got.points.map(([lat, lng]) => [lat, lng + turn] as [number, number]), [r.b.lat, r.b.lng]]);
        });
      }
      if (ends.from) {
        const others = list.slice(1, ends.back ? -1 : undefined).map((p) => p.at);
        addHomePin(L, map, list[0].at, list[0].name.split(',')[0], Accent, others);
      }
      // Number each place once, at its first visit. A plan belongs to the last place it reaches (a drive's
      // destination), so its pin is the one that lights up when it's open.
      const seen = new Map<string, number>();
      const pins: { marker: Leaflet.Marker; n: number; ids: Set<string> }[] = [];
      list.forEach((p, idx) => {
        const k = `${p.at.lat.toFixed(3)},${p.at.lng.toFixed(3)}`;
        // Home has its house pin; the long flight's far end isn't pulled into view either.
        if ((ends.from && idx === 0) || (ends.back && idx === list.length - 1)) return;
        bounds.push([p.at.lat, p.at.lng]);
        for (const pin of pins) for (const i of p.items) pin.ids.delete(i.id);
        if (seen.has(k)) {
          const pin = pins[seen.get(k)! - 1];
          for (const i of p.items) pin.ids.add(i.id);
          return;
        }
        seen.set(k, seen.size + 1);
        const n = seen.size;
        const marker = L.marker([p.at.lat, p.at.lng], { icon: pinIcon(L, n, false), title: p.name }).addTo(map!);
        marker.bindTooltip(`<b>${escapeHtml(p.name)}</b><br>${formatDay(p.day)}`, { direction: 'top', offset: [0, -12] });
        const pin = { marker, n, ids: new Set(p.items.map((i) => i.id)) };
        pins.push(pin);
        // A pin opens the first plan there (its things to do before the drive that got you there).
        marker.on('click', () => {
          const here = list.filter((q) => `${q.at.lat.toFixed(3)},${q.at.lng.toFixed(3)}` === k).flatMap((q) => q.items);
          const pick = here.find((i) => i.category !== 'travel') ?? here[0];
          if (pick && pick.id !== openIdRef.current) openRef.current(pick);
        });
      });
      drawn.current = { map, L, pins };
      setDrawnAt(Date.now());
      if (bounds.length === 1) map.setView(bounds[0], 10);
      else map.fitBounds(bounds, { padding: [40, 40], maxZoom: 12 });
    });
    return () => {
      cancelled = true;
      drawn.current = null;
      map?.remove();
    };
  }, [placed, scheme]);

  // The open plan's pin goes dark and larger, and the map brings it into view.
  useEffect(() => {
    const d = drawn.current;
    if (!d) return;
    for (const pin of d.pins) {
      const on = !!openId && pin.ids.has(openId);
      pin.marker.setIcon(pinIcon(d.L, pin.n, on));
      pin.marker.setZIndexOffset(on ? 1000 : 0);
      if (on && !d.map.getBounds().pad(-0.1).contains(pin.marker.getLatLng())) d.map.panTo(pin.marker.getLatLng());
    }
  }, [openId, drawnAt]);

  if (stops.length === 0) {
    return <ThemedText themeColor="textSecondary">Add places to your itinerary (where you fly, stay and visit) and your route shows up here.</ThemedText>;
  }

  return (
    <View style={{ gap: Spacing.two }}>
      <View style={styles.frame} nativeID="trip-map">
        {createElement('style', null, '.gmt-tiles-dark{filter:invert(1) hue-rotate(180deg) brightness(.9) contrast(.9)}')}
        {createElement('div', { ref: holder, style: { width: '100%', height: '100%' } })}
        {!placed ? (
          <View style={styles.loading} pointerEvents="none">
            <ThemedText type="small" themeColor="textSecondary">
              Finding your places...
            </ThemedText>
          </View>
        ) : null}
      </View>
      {placed && placed.list.length > 0 ? (
        <ThemedText type="small" themeColor="textSecondary">
          {(() => {
            const ends = homeEnds(placed.list);
            const trip = placed.list.filter((_, i) => !(ends.from && i === 0) && !(ends.back && i === placed.list.length - 1));
            const names = trip.filter((p, i, all) => all.findIndex((q) => q.name === p.name) === i).map((p, i) => `${i + 1}. ${p.name}`);
            return [ends.from ? `🏠 ${placed.list[0].name}` : '', ...names].filter(Boolean).join('   ');
          })()}
        </ThemedText>
      ) : null}
      {placed?.missing.length ? (
        <ThemedText type="small" themeColor="textSecondary">
          Couldn&apos;t find {placed.missing.join(', ')} on the map.
        </ThemedText>
      ) : null}
      <MapPlans items={items} openId={openId} onOpen={onOpen} renderOpen={renderOpen} />
    </View>
  );
}

/** A numbered pin; the open plan's pin is dark, larger and ringed. */
function pinIcon(L: typeof Leaflet, n: number, on: boolean) {
  const size = on ? 34 : 26;
  return L.divIcon({
    className: '',
    html: `<div style="background:${on ? '#10302b' : Accent};color:#fff;border:${on ? 3 : 2}px solid #fff;border-radius:999px;width:${size}px;height:${size}px;display:flex;align-items:center;justify-content:center;font:700 ${on ? 14 : 12}px system-ui;box-shadow:0 0 0 ${on ? 3 : 0}px ${Accent},0 2px 6px rgba(0,0,0,.3)">${n}</div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
}

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}

const styles = StyleSheet.create({
  frame: { width: '100%', height: 460, borderRadius: 18, overflow: 'hidden', backgroundColor: '#e8eef0' },
  loading: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
});
