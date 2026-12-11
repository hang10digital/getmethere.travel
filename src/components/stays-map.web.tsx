import 'leaflet/dist/leaflet.css';

import type * as Leaflet from 'leaflet';
import { router, type Href } from 'expo-router';
import { createElement, useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';

import { Accent } from '@/constants/theme';
import { useScheme } from '@/lib/color-scheme';
import type { LatLng } from '@/lib/geocode';

import { ThemedText } from './themed-text';

export type MapPin = { key: string; name: string; label: string; at: LatLng; href: string };

/**
 * Hotels on a map: a small label pin for each (its price level, or ★ rating), zoomed to fit.
 * The pin for `active` (the card under the mouse) is highlighted; hovering a pin calls `onHover`.
 */
export function StaysMap({ pins, active, onHover, height = 560, pending }: { pins: MapPin[]; active?: string | null; onHover?: (key: string | null) => void; height?: number; pending?: number }) {
  const scheme = useScheme();
  const holder = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<{ map: Leaflet.Map; markers: Map<string, Leaflet.Marker>; L: typeof Leaflet } | null>(null);
  const hoverRef = useRef(onHover);
  useEffect(() => {
    hoverRef.current = onHover;
  });
  const sig = pins.map((p) => `${p.key}@${p.at.lat},${p.at.lng}:${p.label}`).join('|');

  useEffect(() => {
    const el = holder.current;
    if (!el) return;
    let cancelled = false;
    void import('leaflet').then((mod) => {
      const L = (mod as unknown as { default?: typeof Leaflet }).default ?? (mod as unknown as typeof Leaflet);
      if (cancelled) return;
      const map = L.map(el, { scrollWheelZoom: false, attributionControl: true });
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        className: scheme === 'dark' ? 'gmt-tiles-dark' : '',
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      }).addTo(map);
      const markers = new Map<string, Leaflet.Marker>();
      for (const p of pins) {
        const marker = L.marker([p.at.lat, p.at.lng], { icon: pinIcon(L, p.label, false), title: p.name, riseOnHover: true }).addTo(map);
        marker.bindTooltip(escapeHtml(p.name), { direction: 'top', offset: [0, -16] });
        marker.on('click', () => {
          router.push(p.href as Href);
        });
        marker.on('mouseover', () => hoverRef.current?.(p.key));
        marker.on('mouseout', () => hoverRef.current?.(null));
        markers.set(p.key, marker);
      }
      if (pins.length === 1) map.setView([pins[0].at.lat, pins[0].at.lng], 14);
      else if (pins.length) map.fitBounds(pins.map((p) => [p.at.lat, p.at.lng] as [number, number]), { padding: [40, 40], maxZoom: 15 });
      else map.setView([20, 0], 2);
      mapRef.current = { map, markers, L };
    });
    return () => {
      cancelled = true;
      mapRef.current?.map.remove();
      mapRef.current = null;
    };
    // sig stands for pins
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sig, scheme]);

  // Highlight the active pin without redrawing the map.
  useEffect(() => {
    const m = mapRef.current;
    if (!m) return;
    for (const p of pins) {
      const marker = m.markers.get(p.key);
      if (!marker) continue;
      marker.setIcon(pinIcon(m.L, p.label, p.key === active));
      marker.setZIndexOffset(p.key === active ? 1000 : 0);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, sig]);

  return (
    <View style={[styles.frame, { height }]}>
      {createElement('style', null, '.gmt-tiles-dark{filter:invert(1) hue-rotate(180deg) brightness(.9) contrast(.9)}')}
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

function pinIcon(L: typeof Leaflet, label: string, on: boolean) {
  const bg = on ? Accent : '#ffffff';
  const fg = on ? '#ffffff' : '#1d2a30';
  return L.divIcon({
    className: '',
    html: `<div style="transform:translate(-50%,-50%) scale(${on ? 1.12 : 1});display:inline-block;white-space:nowrap;background:${bg};color:${fg};border-radius:999px;padding:4px 9px;font:700 12px system-ui;box-shadow:0 2px 8px rgba(0,0,0,.28);transition:transform .12s">${escapeHtml(label)}</div>`,
    iconSize: [0, 0],
    iconAnchor: [0, 0],
  });
}

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}

const styles = StyleSheet.create({
  frame: { width: '100%', borderRadius: 18, overflow: 'hidden', backgroundColor: '#e8eef0' },
  note: { position: 'absolute', left: 12, bottom: 12, backgroundColor: 'rgba(255,255,255,0.92)', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 4, zIndex: 500 },
});
