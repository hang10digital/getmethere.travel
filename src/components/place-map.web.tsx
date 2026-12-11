import 'leaflet/dist/leaflet.css';

import type * as Leaflet from 'leaflet';
import { createElement, useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';

import { Accent } from '@/constants/theme';
import { useScheme } from '@/lib/color-scheme';
import { embedMapUrl } from '@/lib/google-places';
import type { LatLng } from '@/lib/geocode';

/**
 * One place on a map. With a Google place id and key: Google's free embedded map. Otherwise a pin on
 * OpenStreetMap from free coordinates (Wikipedia or OpenStreetMap search). Nothing if neither is known.
 */
export function PlaceMap({ googleId, at, name }: { googleId: string | null; at: LatLng | null; name: string }) {
  const embed = googleId ? embedMapUrl(googleId) : null;
  if (embed) {
    return (
      <View style={styles.frame}>
        {createElement('iframe', {
          src: embed,
          title: `Map of ${name}`,
          loading: 'lazy',
          referrerPolicy: 'no-referrer-when-downgrade',
          style: { border: 0, width: '100%', height: '100%' },
          allowFullScreen: true,
        })}
      </View>
    );
  }
  return at ? <OsmPin at={at} name={name} /> : null;
}

function OsmPin({ at, name }: { at: LatLng; name: string }) {
  const scheme = useScheme();
  const holder = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const el = holder.current;
    if (!el) return;
    let map: Leaflet.Map | null = null;
    let cancelled = false;
    void import('leaflet').then((mod) => {
      const L = (mod as unknown as { default?: typeof Leaflet }).default ?? (mod as unknown as typeof Leaflet);
      if (cancelled) return;
      map = L.map(el, { scrollWheelZoom: false, attributionControl: true }).setView([at.lat, at.lng], 15);
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        className: scheme === 'dark' ? 'gmt-tiles-dark' : '',
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      }).addTo(map);
      const icon = L.divIcon({
        className: '',
        html: `<div style="background:${Accent};border:3px solid #fff;border-radius:999px;width:22px;height:22px;box-shadow:0 2px 6px rgba(0,0,0,.35)"></div>`,
        iconSize: [22, 22],
        iconAnchor: [11, 11],
      });
      L.marker([at.lat, at.lng], { icon, title: name }).addTo(map);
    });
    return () => {
      cancelled = true;
      map?.remove();
    };
  }, [at.lat, at.lng, name, scheme]);
  return (
    <View style={styles.frame}>
      {createElement('style', null, '.gmt-tiles-dark{filter:invert(1) hue-rotate(180deg) brightness(.9) contrast(.9)}')}
      {createElement('div', { ref: holder, style: { width: '100%', height: '100%' } })}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { width: '100%', height: 320, borderRadius: 18, overflow: 'hidden', backgroundColor: '#e8eef0' },
});
