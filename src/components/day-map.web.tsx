import 'leaflet/dist/leaflet.css';

import type * as Leaflet from 'leaflet';
import { createElement, useEffect, useRef } from 'react';
import { View } from 'react-native';

import { Accent } from '@/constants/theme';
import { useScheme } from '@/lib/color-scheme';
import type { LatLng } from '@/lib/geocode';

export type DayPin = { n: number; name: string; at: LatLng };

/** A day's stops on a map: numbered in order, joined by a line, zoomed to fit. */
export function DayMap({ pins, height = 320 }: { pins: DayPin[]; height?: number }) {
  const scheme = useScheme();
  const holder = useRef<HTMLDivElement | null>(null);
  const sig = pins.map((p) => `${p.n}@${p.at.lat},${p.at.lng}`).join('|');

  useEffect(() => {
    const el = holder.current;
    if (!el || !pins.length) return;
    let map: Leaflet.Map | null = null;
    let cancelled = false;
    void import('leaflet').then((mod) => {
      const L = (mod as unknown as { default?: typeof Leaflet }).default ?? (mod as unknown as typeof Leaflet);
      if (cancelled) return;
      map = L.map(el, { scrollWheelZoom: false, attributionControl: true });
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        className: scheme === 'dark' ? 'gmt-tiles-dark' : '',
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      }).addTo(map);
      const line = pins.map((p) => [p.at.lat, p.at.lng] as [number, number]);
      if (line.length > 1) L.polyline(line, { color: Accent, weight: 3, opacity: 0.8, dashArray: '2 8', lineCap: 'round' }).addTo(map);
      for (const p of pins) {
        const icon = L.divIcon({
          className: '',
          html: `<div style="background:${Accent};color:#fff;border:2px solid #fff;border-radius:999px;width:26px;height:26px;display:flex;align-items:center;justify-content:center;font:700 12px system-ui;box-shadow:0 2px 6px rgba(0,0,0,.3)">${p.n}</div>`,
          iconSize: [26, 26],
          iconAnchor: [13, 13],
        });
        L.marker([p.at.lat, p.at.lng], { icon, title: p.name }).addTo(map).bindTooltip(escapeHtml(p.name), { direction: 'top', offset: [0, -12] });
      }
      if (line.length === 1) map.setView(line[0], 14);
      else map.fitBounds(line, { padding: [36, 36], maxZoom: 15 });
    });
    return () => {
      cancelled = true;
      map?.remove();
    };
    // sig stands for pins
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sig, scheme]);

  if (!pins.length) return null;
  return (
    <View style={{ height, borderRadius: 16, overflow: 'hidden', zIndex: 0 }}>
      {createElement('style', null, '.gmt-tiles-dark{filter:invert(1) hue-rotate(180deg) brightness(.9) contrast(.9)}')}
      {createElement('div', { ref: holder, style: { width: '100%', height: '100%' } })}
    </View>
  );
}

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}
