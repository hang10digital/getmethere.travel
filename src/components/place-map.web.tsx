import 'leaflet/dist/leaflet.css';

import type * as Leaflet from 'leaflet';
import { createElement, useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';

import { Accent } from '@/constants/theme';
import { useScheme } from '@/lib/color-scheme';
import { embedMapUrl } from '@/lib/google-places';
import { metresBetween, type LatLng } from '@/lib/geocode';

/**
 * One place on a map.
 * - With EXPO_PUBLIC_GOOGLE_MAPS_EMBED=1 and a Google place id: Google's free embedded map.
 * - Otherwise a pin on OpenStreetMap from free coordinates (Wikipedia or OpenStreetMap search), but only
 *   when they agree with where Google puts the place (if Google knows it). A wrong free match, like the
 *   city's own article for "San Diego Zoo", would pin the city centre, so then no map shows at all.
 *   (Google's coordinates themselves can't go on a non-Google map.)
 */
export function PlaceMap({ googleId, at, googleAt, name, height, zoom }: { googleId: string | null; at: LatLng | null; googleAt?: LatLng; name: string; height?: number; /** Map zoom for the free map (15 = a street, 13 = an airport). */ zoom?: number }) {
  const embed = googleId ? embedMapUrl(googleId) : null;
  if (embed) {
    return (
      <View style={[styles.frame, height ? { height } : null]}>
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
  if (!at) return null;
  if (googleAt && metresBetween(at, googleAt) > 600) return null;
  return <OsmPin at={at} name={name} height={height} zoom={zoom} />;
}

function OsmPin({ at, name, height, zoom = 15 }: { at: LatLng; name: string; height?: number; zoom?: number }) {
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
      map = L.map(el, { scrollWheelZoom: false, attributionControl: true }).setView([at.lat, at.lng], zoom);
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
  }, [at.lat, at.lng, name, scheme, zoom]);
  return (
    <View style={[styles.frame, height ? { height } : null]}>
      {createElement('style', null, '.gmt-tiles-dark{filter:invert(1) hue-rotate(180deg) brightness(.9) contrast(.9)}')}
      {createElement('div', { ref: holder, style: { width: '100%', height: '100%' } })}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { width: '100%', height: 320, borderRadius: 18, overflow: 'hidden', backgroundColor: '#e8eef0' },
});
