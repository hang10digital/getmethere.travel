import 'leaflet/dist/leaflet.css';

import type * as Leaflet from 'leaflet';
import { createElement, useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Accent } from '@/constants/theme';
import { useScheme } from '@/lib/color-scheme';
import type { LatLng } from '@/lib/geocode';
import { cityPoint } from '@/lib/route-points';

import type { RouteMapProps, RouteMapStop } from './route-map-types';
import { ThemedText } from './themed-text';

/** Points along a gentle arc, so flights read as flights. */
function arc(a: LatLng, b: LatLng, steps = 28): [number, number][] {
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

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

async function place(list: RouteMapStop[]) {
  return Promise.all(list.map(async (s) => ({ s, at: await cityPoint(s.name, s.country) })));
}

/**
 * A route on a map: numbered pins in order joined by lines (flights as dashed arcs), and faint "+" pins for
 * suggested cities that add themselves when tapped. OpenStreetMap tiles through Leaflet, like the trip map.
 */
export function RouteMap({ stops, modes = [], ideas = [], onIdea, onStop, height = 300 }: RouteMapProps) {
  const scheme = useScheme();
  const holder = useRef<HTMLDivElement | null>(null);
  const key = stops.map((s) => s.key).join('|');
  const ideaKey = ideas.map((s) => s.key).join('|');
  const [placed, setPlaced] = useState<{ key: string; stops: { s: RouteMapStop; at: LatLng | null }[]; ideas: { s: RouteMapStop; at: LatLng | null }[] } | null>(null);
  const handlers = useRef({ onIdea, onStop });
  useEffect(() => {
    handlers.current = { onIdea, onStop };
  });

  useEffect(() => {
    let live = true;
    void Promise.all([place(stops), place(ideas)]).then(([a, b]) => live && setPlaced({ key: `${key}#${ideaKey}`, stops: a, ideas: b }));
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, ideaKey]);

  const modeKey = modes.join(',');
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
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1];
        const b = pts[i];
        if (!a || !b) continue;
        const flying = modes[i - 1] === 'flight';
        const line = flying ? arc(a, b) : ([[a.lat, a.lng], [b.lat, b.lng]] as [number, number][]);
        L.polyline(line, { color: Accent, weight: flying ? 2.5 : 3.5, opacity: 0.9, dashArray: flying ? '6 8' : undefined }).addTo(map);
        bounds.push(...line);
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
        if (!at) return;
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
