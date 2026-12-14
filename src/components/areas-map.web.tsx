import 'leaflet/dist/leaflet.css';

import type * as Leaflet from 'leaflet';
import { router, type Href } from 'expo-router';
import { createElement, useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';

import { Accent } from '@/constants/theme';
import { useScheme } from '@/lib/color-scheme';
import type { LatLng } from '@/lib/geocode';

import { ThemedText } from './themed-text';

export type AreaPin = { key: string; name: string; at: LatLng; href: string };

/**
 * A city's neighbourhoods on a map: a dot at the rough middle of each, with its name beside it. Names
 * that would overlap a more important one (earlier in the list) are hidden until you zoom in, and show
 * on hover. Opens on the main cluster, so far-out towns don't shrink the city to a smudge.
 */
export function AreasMap({ pins, height = 560, pending }: { pins: AreaPin[]; height?: number; pending?: number }) {
  const scheme = useScheme();
  const holder = useRef<HTMLDivElement | null>(null);
  const sig = pins.map((p) => `${p.key}@${p.at.lat},${p.at.lng}`).join('|');

  useEffect(() => {
    const el = holder.current;
    if (!el) return;
    let cancelled = false;
    let map: Leaflet.Map | null = null;
    void import('leaflet').then((mod) => {
      const L = (mod as unknown as { default?: typeof Leaflet }).default ?? (mod as unknown as typeof Leaflet);
      if (cancelled) return;
      map = L.map(el, { scrollWheelZoom: false, attributionControl: true });
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        className: scheme === 'dark' ? 'gmt-tiles-dark' : '',
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      }).addTo(map);
      // Dots, then names in a layer above every dot, so no dot covers a name.
      const markers = pins.map((p) => {
        const dot = L.marker([p.at.lat, p.at.lng], { icon: dotIcon(L), title: p.name, keyboard: true }).addTo(map!);
        const label = L.marker([p.at.lat, p.at.lng], { icon: labelIcon(L, p.name), keyboard: false, zIndexOffset: 1000 }).addTo(map!);
        const open = () => router.push(p.href as Href);
        dot.on('click', open);
        label.on('click', open);
        const el = () => label.getElement()?.querySelector<HTMLElement>('[data-label]');
        dot.on('mouseover', () => el()?.classList.add('gmt-on'));
        dot.on('mouseout', () => el()?.classList.remove('gmt-on'));
        return label;
      });
      const declutter = () => {
        const placed: DOMRect[] = [];
        markers.forEach((m) => {
          const label = m.getElement()?.querySelector<HTMLElement>('[data-label]');
          if (!label) return;
          label.style.visibility = 'visible';
          const box = label.getBoundingClientRect();
          const hit = placed.some((b) => !(box.right + 4 < b.left || box.left - 4 > b.right || box.bottom + 2 < b.top || box.top - 2 > b.bottom));
          if (hit) label.style.visibility = '';
          else placed.push(box);
          // Hidden labels still show while the dot is hovered or focused (see the style below).
          label.dataset.hidden = hit ? '1' : '';
        });
      };
      map.on('zoomend moveend', declutter);
      const core = mainCluster(pins.map((p) => p.at));
      if (core.length === 1) map.setView([core[0].lat, core[0].lng], 13);
      else if (core.length) map.fitBounds(core.map((p) => [p.lat, p.lng] as [number, number]), { paddingTopLeft: [24, 24], paddingBottomRight: [130, 24], maxZoom: 14 });
      else map.setView([20, 0], 2);
      requestAnimationFrame(declutter);
    });
    return () => {
      cancelled = true;
      map?.remove();
    };
    // sig stands for pins
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sig, scheme]);

  return (
    <View style={[styles.frame, { height }]}>
      {createElement(
        'style',
        null,
        `.gmt-tiles-dark{filter:invert(1) hue-rotate(180deg) brightness(.9) contrast(.9)}
.gmt-area [data-label][data-hidden="1"]{visibility:hidden}
.gmt-area [data-label].gmt-on{visibility:visible!important}`,
      )}
      {createElement('div', { ref: holder, style: { width: '100%', height: '100%' } })}
      {pending ? (
        <View style={styles.note} pointerEvents="none">
          <ThemedText type="small" style={{ color: '#1d2a30' }}>
            Finding {pending} more on the map…
          </ThemedText>
        </View>
      ) : null}
    </View>
  );
}

function dotIcon(L: typeof Leaflet) {
  return L.divIcon({
    className: '',
    html: `<div style="position:absolute;left:-7px;top:-7px;width:14px;height:14px;border-radius:50%;background:${Accent};border:2px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.35);cursor:pointer"></div>`,
    iconSize: [0, 0],
    iconAnchor: [0, 0],
  });
}

function labelIcon(L: typeof Leaflet, name: string) {
  return L.divIcon({
    className: 'gmt-area',
    html:
      `<div data-label style="position:absolute;left:11px;top:-11px;white-space:nowrap;background:rgba(255,255,255,.94);color:#1d2a30;border-radius:999px;padding:2px 8px;font:600 12px/18px system-ui;box-shadow:0 1px 4px rgba(0,0,0,.2);cursor:pointer">${escapeHtml(name)}</div>`,
    iconSize: [0, 0],
    iconAnchor: [0, 0],
  });
}

/**
 * The three quarters of the points nearest the middle (the median point), so the map opens on the city
 * itself, and towns further out (Del Mar, Chula Vista) are a zoom out away.
 */
function mainCluster(points: LatLng[]): LatLng[] {
  if (points.length < 6) return points;
  const mid = (xs: number[]) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)];
  const c = { lat: mid(points.map((p) => p.lat)), lng: mid(points.map((p) => p.lng)) };
  const km = (p: LatLng) => Math.hypot((p.lat - c.lat) * 111, (p.lng - c.lng) * 111 * Math.cos((c.lat * Math.PI) / 180));
  return [...points].sort((a, b) => km(a) - km(b)).slice(0, Math.ceil(points.length * 0.75));
}

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}

const styles = StyleSheet.create({
  frame: { width: '100%', borderRadius: 18, overflow: 'hidden', backgroundColor: '#e8eef0' },
  note: { position: 'absolute', left: 12, bottom: 12, backgroundColor: 'rgba(255,255,255,0.92)', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 4, zIndex: 500 },
});
