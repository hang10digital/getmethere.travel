import 'leaflet/dist/leaflet.css';

import type * as Leaflet from 'leaflet';
import { createElement, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { useScheme } from '@/lib/color-scheme';
import { formatDay } from '@/lib/dates';
import { geocode, type LatLng } from '@/lib/geocode';
import { tripStops } from '@/lib/trip-route';
import type { ItineraryItem } from '@/lib/types';

import { ThemedText } from './themed-text';

type Placed = { name: string; day: string; via?: string; at: LatLng; items: ItineraryItem[] };

/** Points along a gentle arc between two places, so long hops (flights) read as routes, not ruler lines. */
function arc(a: LatLng, b: LatLng, steps = 32): [number, number][] {
  // Take the short way round the date line.
  let lng2 = b.lng;
  if (lng2 - a.lng > 180) lng2 -= 360;
  if (a.lng - lng2 > 180) lng2 += 360;
  const dx = lng2 - a.lng;
  const dy = b.lat - a.lat;
  const bend = Math.min(0.18, 4 / Math.max(1, Math.hypot(dx, dy))) * Math.hypot(dx, dy);
  const mx = (a.lng + lng2) / 2 - (dy / Math.hypot(dx, dy || 1)) * bend;
  const my = (a.lat + b.lat) / 2 + (dx / Math.hypot(dx || 1, dy)) * bend;
  const pts: [number, number][] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const lat = (1 - t) ** 2 * a.lat + 2 * (1 - t) * t * my + t ** 2 * b.lat;
    const lng = (1 - t) ** 2 * a.lng + 2 * (1 - t) * t * mx + t ** 2 * lng2;
    pts.push([lat, lng]);
  }
  return pts;
}

/**
 * A bird's-eye map of the trip: each place in order, joined by route lines, zoomed to fit.
 * Web only for now (Leaflet with OpenStreetMap tiles; place names via the free Open-Meteo geocoder).
 */
export function TripMap({ items, onOpen }: { items: ItineraryItem[]; onOpen: (item: ItineraryItem) => void }) {
  const scheme = useScheme();
  const stops = useMemo(() => tripStops(items), [items]);
  const key = stops.map((s) => s.name).join('|');
  const [placed, setPlaced] = useState<{ key: string; list: Placed[]; missing: string[] } | null>(null);
  const holder = useRef<HTMLDivElement | null>(null);
  const openRef = useRef(onOpen);
  useEffect(() => {
    openRef.current = onOpen;
  });

  // Find each stop on the map.
  useEffect(() => {
    let live = true;
    (async () => {
      const list: Placed[] = [];
      const missing: string[] = [];
      for (const s of stops) {
        const at = await geocode(s.name);
        if (at) list.push({ ...s, at });
        else missing.push(s.name);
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
      for (let i = 1; i < list.length; i++) {
        const a = list[i - 1].at;
        const b = list[i].at;
        const flying = list[i].via === 'flight';
        const line = flying ? arc(a, b) : ([[a.lat, a.lng], [b.lat, b.lng]] as [number, number][]);
        L.polyline(line, { color: Accent, weight: flying ? 2.5 : 3.5, opacity: 0.85, dashArray: flying ? '6 8' : undefined }).addTo(map);
        bounds.push(...line);
      }
      // Number each place once, at its first visit.
      const seen = new Map<string, number>();
      list.forEach((p) => {
        const k = `${p.at.lat.toFixed(3)},${p.at.lng.toFixed(3)}`;
        bounds.push([p.at.lat, p.at.lng]);
        if (seen.has(k)) return;
        seen.set(k, seen.size + 1);
        const icon = L.divIcon({
          className: '',
          html: `<div style="background:${Accent};color:#fff;border:2px solid #fff;border-radius:999px;width:26px;height:26px;display:flex;align-items:center;justify-content:center;font:700 12px system-ui;box-shadow:0 2px 6px rgba(0,0,0,.3)">${seen.size}</div>`,
          iconSize: [26, 26],
          iconAnchor: [13, 13],
        });
        const marker = L.marker([p.at.lat, p.at.lng], { icon, title: p.name }).addTo(map!);
        marker.bindTooltip(`<b>${escapeHtml(p.name)}</b><br>${formatDay(p.day)}`, { direction: 'top', offset: [0, -12] });
        marker.on('click', () => openRef.current(p.items[0]));
      });
      if (bounds.length === 1) map.setView(bounds[0], 10);
      else map.fitBounds(bounds, { padding: [40, 40], maxZoom: 12 });
    });
    return () => {
      cancelled = true;
      map?.remove();
    };
  }, [placed, scheme]);

  if (stops.length === 0) {
    return <ThemedText themeColor="textSecondary">Add places to your itinerary (where you fly, stay and visit) and your route shows up here.</ThemedText>;
  }

  return (
    <View style={{ gap: Spacing.two }}>
      <View style={styles.frame}>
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
          {placed.list
            .filter((p, i, all) => all.findIndex((q) => q.name === p.name) === i)
            .map((p, i) => `${i + 1}. ${p.name}`)
            .join('   ')}
        </ThemedText>
      ) : null}
      {placed?.missing.length ? (
        <ThemedText type="small" themeColor="textSecondary">
          Couldn&apos;t find {placed.missing.join(', ')} on the map.
        </ThemedText>
      ) : null}
    </View>
  );
}

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}

const styles = StyleSheet.create({
  frame: { width: '100%', height: 460, borderRadius: 18, overflow: 'hidden', backgroundColor: '#e8eef0' },
  loading: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
});
