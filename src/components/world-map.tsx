import { Image } from '@/components/image';
import { Link, router } from 'expo-router';
import { createElement, type KeyboardEvent as KeyEvent, type MouseEvent, type PointerEvent, useCallback, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Platform, Pressable, StyleSheet, View } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { useKnownCities } from '@/hooks/use-cities';
import { useTheme } from '@/hooks/use-theme';
import { countryHref } from '@/lib/country-links';
import { countryByCode, flag } from '@/lib/countries';
import { citySlug } from '@/lib/discover';
import type { CityPin } from '@/lib/travel-stats';
import { WORLD_DOTS, WORLD_HEIGHT, WORLD_PROJECTION, WORLD_SHAPES, WORLD_WIDTH, WORLD_X } from '@/lib/world-map-data';

import { ThemedText } from './themed-text';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

type Trips = Record<string, { id: string; title: string }[]>;
type Box = { x: number; y: number; w: number; h: number };

/** Where a latitude and longitude land on the map (the same Natural Earth projection as the outlines). */
export function project(lat: number, lng: number): [number, number] {
  const l = (lng * Math.PI) / 180;
  const p = (lat * Math.PI) / 180;
  const p2 = p * p;
  const p4 = p2 * p2;
  const x = l * (0.8707 - 0.131979 * p2 + p4 * (-0.013791 + p4 * (0.003971 * p2 - 0.001529 * p4)));
  const y = p * (1.007226 + p2 * (0.015085 + p4 * (-0.044475 + 0.028874 * p2 - 0.005916 * p4)));
  return [WORLD_PROJECTION.x + WORLD_PROJECTION.scale * x, WORLD_PROJECTION.y - WORLD_PROJECTION.scale * y];
}

/** Each closed outline of a country as points (the path data is "M x y l dx dy ... z"). */
function ringsOf(d: string): [number, number][][] {
  const rings: [number, number][][] = [];
  for (const m of d.matchAll(/M(-?\d+) (-?\d+)l([^z]*)z/g)) {
    let x = Number(m[1]);
    let y = Number(m[2]);
    const pts: [number, number][] = [[x, y]];
    for (const pair of m[3].matchAll(/(-?\d+)\s*(-?\d+)/g)) {
      x += Number(pair[1]);
      y += Number(pair[2]);
      pts.push([x, y]);
    }
    rings.push(pts);
  }
  return rings;
}

const boxOf = (pts: [number, number][]): Box => {
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };
};
const overlaps = (a: Box, b: Box) => a.x <= b.x + b.w && b.x <= a.x + a.w && a.y <= b.y + b.h && b.y <= a.y + a.h;

/**
 * The part of the map to zoom to for a country: its main landmass and the islands near it (the US
 * without Alaska and Hawaii, France without French Guiana), stretched to take in any pins there, padded
 * and kept to the map's shape.
 */
function countryBox(code: string, pins: [number, number][]): Box {
  const rings = ringsOf(WORLD_SHAPES[code] ?? '');
  const area = (r: [number, number][]) => Math.abs(r.reduce((s, p, i) => s + p[0] * r[(i + 1) % r.length][1] - r[(i + 1) % r.length][0] * p[1], 0));
  const main = [...rings].sort((a, b) => area(b) - area(a))[0];
  const pts: [number, number][] = [...pins];
  if (main) {
    const m = boxOf(main);
    // An island counts when its middle is near the mainland (Hokkaido, Corsica), not just its edge (Alaska).
    const near: Box = { x: m.x - m.w * 0.35, y: m.y - m.h * 0.35, w: m.w * 1.7, h: m.h * 1.7 };
    for (const r of rings) {
      const b = boxOf(r);
      if (r === main || overlaps({ x: b.x + b.w / 2, y: b.y + b.h / 2, w: 0, h: 0 }, near)) pts.push(...r);
    }
  }
  if (WORLD_DOTS[code]) pts.push(WORLD_DOTS[code]);
  if (!pts.length) return { x: WORLD_X, y: 0, w: WORLD_WIDTH, h: WORLD_HEIGHT };
  const b = boxOf(pts);
  // Padding, a smallest size (Singapore would fill the screen) and the map's own shape.
  const ratio = WORLD_WIDTH / WORLD_HEIGHT;
  let w = Math.max(b.w * 1.3, 36);
  let h = Math.max(b.h * 1.3, 36 / ratio);
  if (w / h > ratio) h = w / ratio;
  else w = h * ratio;
  return { x: b.x + b.w / 2 - w / 2, y: b.y + b.h / 2 - h / 2, w, h };
}

/** Unit shapes for earned pin styles, drawn around 0,0 at radius 1 (scaled to the pin size). */
const PIN_PATHS: Record<string, string> = {
  heart: 'M0 1.1 L-1.1 0 Q-1.5 -0.9 -0.7 -1.1 Q-0.2 -1.2 0 -0.6 Q0.2 -1.2 0.7 -1.1 Q1.5 -0.9 1.1 0Z',
  star: 'M0 -1.3 L0.38 -0.42 L1.24 -0.4 L0.6 0.2 L0.8 1.1 L0 0.6 L-0.8 1.1 L-0.6 0.2 L-1.24 -0.4 L-0.38 -0.42Z',
  flag: 'M-0.7 1.4 L-0.7 -1.3 L1.1 -0.8 L-0.5 -0.2 L-0.5 1.4Z',
  plane: 'M0 -1.4 Q0.25 -1.4 0.25 -0.8 L0.25 -0.3 L1.4 0.3 L1.4 0.6 L0.25 0.3 L0.2 0.95 L0.55 1.2 L0.55 1.4 L0 1.25 L-0.55 1.4 L-0.55 1.2 L-0.2 0.95 L-0.25 0.3 L-1.4 0.6 L-1.4 0.3 L-0.25 -0.3 L-0.25 -0.8 Q-0.25 -1.4 0 -1.4Z',
  sun: 'M0 -1.4 L0.3 -0.6 L1 -1 L0.6 -0.3 L1.4 0 L0.6 0.3 L1 1 L0.3 0.6 L0 1.4 L-0.3 0.6 L-1 1 L-0.6 0.3 L-1.4 0 L-0.6 -0.3 L-1 -1 L-0.3 -0.6Z',
  tree: 'M0 -1.4 L0.9 0.2 L0.35 0.2 L1.1 1 L0.2 1 L0.2 1.5 L-0.2 1.5 L-0.2 1 L-1.1 1 L-0.35 0.2 L-0.9 0.2Z',
  peak: 'M-1.5 1.1 L-0.4 -1.2 L0.2 -0.2 L0.7 -0.9 L1.5 1.1Z',
  gem: 'M0 -1.4 L1.1 0 L0 1.4 L-1.1 0Z',
  sail: 'M-0.1 -1.4 L-0.1 0.6 L-1.2 0.6Z M0.2 -1 L0.2 0.6 L1.1 0.6Z M-1.3 0.9 L1.3 0.9 L0.9 1.4 L-0.9 1.4Z',
};
const PIN_FILL: Record<string, string> = { heart: '#e5484d', star: '#f2b705', flag: '#e5484d', plane: '#2f6fd6',
  sun: '#ffb703', tree: '#2d9d5b', peak: '#6b7a99', gem: '#3bb3e0', sail: '#1d7fb8' };

/** One city pin in the chosen style. */
function pinMark(style: string, r: number, ink: string, edge: string) {
  const d = PIN_PATHS[style];
  if (!d) return createElement('circle', { r, fill: ink, stroke: edge, strokeWidth: 1.5 });
  const k = r * 1.6;
  return createElement('path', {
    d,
    fill: PIN_FILL[style],
    stroke: edge,
    strokeWidth: 1.2 / k,
    transform: `scale(${k})`,
    strokeLinejoin: 'round',
  });
}

/** The map as one SVG (phones' native app): every country in a quiet grey, visited ones filled in, cities pinned. */
export function worldSvg(visited: Set<string>, pins: CityPin[], land: string, fill: string, ring: string, pin: string): string {
  const shapes = Object.entries(WORLD_SHAPES)
    .map(([code, d]) => `<path d="${d}" fill="${visited.has(code) ? fill : land}"/>`)
    .join('');
  const dots = Object.entries(WORLD_DOTS)
    .filter(([code]) => visited.has(code))
    .map(([, [x, y]]) => `<circle cx="${x}" cy="${y}" r="5" fill="${fill}" stroke="${ring}" stroke-width="1.5"/>`)
    .join('');
  const cities = pins
    .map((p) => {
      const [x, y] = project(p.lat, p.lng);
      return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.4" fill="${pin}" stroke="${ring}" stroke-width="1"><title>${esc(p.name)}</title></circle>`;
    })
    .join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${WORLD_X} 0 ${WORLD_WIDTH} ${WORLD_HEIGHT}" width="100%" height="100%" style="display:block" stroke-linejoin="round"><g stroke="${ring}" stroke-width="0.6">${shapes}</g>${dots}${cities}</svg>`;
}

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/**
 * A flat world map with the countries someone has been to filled in and small pins on the cities their
 * trips went to. Drawn from a built-in outline (no map service, no key).
 *
 * On the web it's interactive: hovering (or tapping, on a phone) a country names it with its flag and the
 * trips and cities there; clicking a country they've been to zooms in smoothly to show its pins with names,
 * and World goes back. Pins open the city's page when Explore has one. Everything comes from the trips the
 * viewer can already see, so nothing private shows.
 */
export function WorldMap({
  visited,
  pins = [],
  countryTrips = {},
  pinStyle = 'dot',
  color,
}: {
  visited: string[];
  pins?: CityPin[];
  countryTrips?: Trips;
  /** How city pins look (Customize profile → Map pins): dot, heart, flag, plane or star. */
  pinStyle?: string;
  /** The colour of the countries they've been to (Customize profile → Map colour); the app green when unset. */
  color?: string;
}) {
  if (Platform.OS !== 'web') return <StaticMap visited={visited} pins={pins} color={color ?? Accent} />;
  return <InteractiveMap visited={visited} pins={pins} countryTrips={countryTrips} pinStyle={pinStyle} color={color ?? Accent} />;
}

function StaticMap({ visited, pins, color }: { visited: string[]; pins: CityPin[]; color: string }) {
  const theme = useTheme();
  const key = [...visited].sort().join(',') + pins.map((p) => p.key).join(',');
  const svg = useMemo(
    () => worldSvg(new Set(visited.map((c) => c.toUpperCase())), pins, theme.backgroundSelected, color, theme.background, theme.text),
    // key stands in for visited and pins.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [key, color, theme.backgroundSelected, theme.background, theme.text],
  );
  return (
    <Image
      accessibilityLabel={`World map. Visited: ${visited.map((c) => countryByCode(c)?.name ?? c).join(', ') || 'none yet'}.`}
      source={{ uri: `data:image/svg+xml;utf8,${encodeURIComponent(svg)}` }}
      style={{ width: '100%', aspectRatio: WORLD_WIDTH / WORLD_HEIGHT }}
      contentFit="contain"
    />
  );
}

/** The detailed outlines (1:50m, tenths of a unit), fetched once, the first time the map zooms in. */
let detailCache: Promise<Record<string, string> | null> | null = null;
function loadDetail() {
  detailCache ??= fetch('/assets/world-map-detail.json')
    .then((r) => (r.ok ? r.json() : null))
    .catch(() => {
      detailCache = null;
      return null;
    });
  return detailCache;
}

/** Countries whose states or provinces are drawn once zoomed in (see scripts/build-map-regions.mjs). */
const REGION_NOUN: Record<string, [string, string]> = {
  US: ['state', 'states'],
  CA: ['province or territory', 'provinces and territories'],
  AU: ['state or territory', 'states and territories'],
  MX: ['state', 'states'],
  BR: ['state', 'states'],
  IN: ['state or territory', 'states and territories'],
  DE: ['state', 'states'],
};
type Regions = Record<string, Record<string, { name: string; d: string }>>;
/** Regions that count towards "3 of 50 states": not DC, not the bits Natural Earth has no code for. */
const counts = (code: string) => !code.includes('~') && code !== 'US-DC';

let regionsCache: Promise<Regions | null> | null = null;
function loadRegions() {
  regionsCache ??= fetch('/assets/world-map-regions.json')
    .then((r) => (r.ok ? r.json() : null))
    .catch(() => {
      regionsCache = null;
      return null;
    });
  return regionsCache;
}

type Hint = { x: number; y: number; kind: 'country' | 'city' | 'region'; id: string; tap?: boolean };
const WORLD: Box = { x: WORLD_X, y: 0, w: WORLD_WIDTH, h: WORLD_HEIGHT };

function InteractiveMap({ visited, pins, countryTrips, pinStyle, color }: { visited: string[]; pins: CityPin[]; countryTrips: Trips; pinStyle: string; color: string }) {
  const theme = useTheme();
  const [width, setWidth] = useState(0);
  const [zoom, setZoom] = useState<string | null>(null);
  const [hover, setHover] = useState<string | null>(null);
  const [hint, setHint] = useState<Hint | null>(null);
  const [detail, setDetail] = useState<Record<string, string> | null>(null);
  const [regions, setRegions] = useState<Regions | null>(null);
  const been = useMemo(() => new Set(visited.map((c) => c.toUpperCase())), [visited]);
  const known = useKnownCities(pins.map((p) => p.name.toLowerCase()));

  const placed = useMemo(() => pins.map((p) => ({ ...p, at: project(p.lat, p.lng) })), [pins]);
  // Trips per country: the ones that crossed a border there, and the ones to its cities (trips at home too).
  const tripsIn = useCallback(
    (code: string) => {
      const all = [...(countryTrips[code] ?? []), ...placed.filter((p) => p.country === code).flatMap((p) => p.trips)];
      return all.filter((t, i) => all.findIndex((x) => x.id === t.id) === i);
    },
    [countryTrips, placed],
  );
  const canZoom = (code: string) => been.has(code) || placed.some((p) => p.country === code);

  const box = useMemo(
    () => (zoom ? countryBox(zoom, placed.filter((p) => p.country === zoom).map((p) => p.at)) : WORLD),
    [zoom, placed],
  );
  const k = WORLD_WIDTH / box.w;
  const tx = WORLD_X - box.x * k;
  const ty = -box.y * k;
  // Map units per screen pixel once zoomed: pins and names shrink by as much as the map grows, so they
  // stay the same size on screen.
  const unit = width ? WORLD_WIDTH / width / k : 1;

  // Names next to pins once zoomed in, leaving out any that would run into one already placed.
  const labels = useMemo(() => {
    if (!zoom || !width) return new Set<string>();
    const px = width / WORLD_WIDTH;
    const taken: Box[] = [];
    const out = new Set<string>();
    const at = (p: (typeof placed)[number]) => [(p.at[0] * k + tx - WORLD_X) * px, (p.at[1] * k + ty) * px];
    // Every pin first, so no name covers a pin.
    for (const p of placed) {
      const [sx, sy] = at(p);
      taken.push({ x: sx - 5, y: sy - 5, w: 10, h: 10 });
    }
    const order = [...placed].sort((a, b) => b.trips.length - a.trips.length);
    for (const p of order) {
      const [sx, sy] = at(p);
      const b = { x: sx + 7, y: sy - 8, w: p.name.length * 7 + 4, h: 16 };
      if (taken.some((t) => overlaps(t, b))) continue;
      taken.push(b);
      out.add(p.key);
    }
    return out;
  }, [zoom, width, placed, k, tx, ty]);

  // Zoomed in, the world outline looks blocky: swap in the detailed one once it has loaded.
  useEffect(() => {
    if (!zoom || detail) return;
    let live = true;
    loadDetail().then((d) => live && d && setDetail(d));
    return () => {
      live = false;
    };
  }, [zoom, detail]);
  // Zoomed in to the US (or Canada, Australia...), the states come in too, the visited ones filled.
  useEffect(() => {
    if (!zoom || !REGION_NOUN[zoom] || regions) return;
    let live = true;
    loadRegions().then((r) => live && r && setRegions(r));
    return () => {
      live = false;
    };
  }, [zoom, regions]);
  useEffect(() => {
    if (!zoom) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setZoom(null);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [zoom]);
  // A scroll would leave the label behind, so hide it.
  useEffect(() => {
    if (!hint) return;
    const hide = () => setHint(null);
    window.addEventListener('scroll', hide, true);
    return () => window.removeEventListener('scroll', hide, true);
  }, [hint]);
  // A tap's label goes away by itself after a moment.
  useEffect(() => {
    if (!hint?.tap) return;
    const timer = setTimeout(() => setHint(null), 2500);
    return () => clearTimeout(timer);
  }, [hint]);

  const target = (e: { target: unknown }) => {
    const el = (e.target as Element | null)?.closest?.('[data-city],[data-region],[data-code]');
    if (!el) return null;
    const city = el.getAttribute('data-city');
    const region = el.getAttribute('data-region');
    if (city) return { kind: 'city' as const, id: city };
    if (region) return { kind: 'region' as const, id: region };
    return { kind: 'country' as const, id: el.getAttribute('data-code')! };
  };
  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
    const t = target(e);
    setHover(t && t.kind !== 'city' ? t.id : null);
    setHint(t ? { ...t, x: e.clientX, y: e.clientY } : null);
  };
  const onLeave = () => {
    setHover(null);
    setHint(null);
  };
  const onClick = (e: MouseEvent) => {
    const t = target(e);
    const touch = (e.nativeEvent as { pointerType?: string }).pointerType === 'touch' || (typeof window !== 'undefined' && window.matchMedia?.('(hover: none)').matches);
    if (!t) return;
    if (t.kind === 'city') {
      const pin = placed.find((p) => p.key === t.id)!;
      // From the world view a pin zooms to its country first (pins are small to aim at); once zoomed, it
      // opens the city's page.
      if (zoom !== pin.country) {
        e.preventDefault();
        setZoom(pin.country);
      } else if (known.has(pin.name.toLowerCase()) && (!touch || (hint?.kind === 'city' && hint.id === pin.key))) {
        // On a phone the first tap names the pin (a tap meant for the state beside it can land on it);
        // a second tap opens the city.
        e.preventDefault();
        router.push(`/places/${citySlug(pin.name.toLowerCase())}`);
        return;
      }
    } else if (canZoom(t.id) && zoom !== t.id) setZoom(t.id);
    if (touch) {
      // No hover on a phone: the tap shows the label for a moment instead.
      setHint({ ...t, x: e.clientX, y: e.clientY, tap: true });
    }
  };

  const fine = !!zoom && !!detail;
  const states = zoom && regions?.[zoom] ? Object.entries(regions[zoom]) : null;
  const statesBeen = useMemo(() => new Set(placed.map((p) => p.region).filter((r): r is string => !!r)), [placed]);
  const shapes = useMemo(() => Object.entries(fine && detail ? detail : WORLD_SHAPES), [fine, detail]);
  const ease = 'transform 650ms cubic-bezier(0.22, 1, 0.36, 1)';
  const land = theme.backgroundSelected;
  const zoomed = zoom ? countryByCode(zoom) : null;
  const zoomTrips = zoom ? tripsIn(zoom) : [];
  const noun = zoom ? REGION_NOUN[zoom] : undefined;
  const stateTotal = states ? states.filter(([code]) => counts(code)).length : 0;
  const stateCount = states ? states.filter(([code]) => counts(code) && statesBeen.has(code)).length : 0;
  const zoomCities = zoom ? placed.filter((p) => p.country === zoom).sort((a, b) => a.name.localeCompare(b.name)) : [];

  const svg = createElement(
    'svg',
    {
      viewBox: `${WORLD_X} 0 ${WORLD_WIDTH} ${WORLD_HEIGHT}`,
      width: '100%',
      height: '100%',
      style: { display: 'block', overflow: 'hidden', touchAction: 'manipulation' },
      strokeLinejoin: 'round',
      onPointerMove: onMove,
      onPointerLeave: onLeave,
      onClick,
      onKeyDown: (e: KeyEvent) => {
        const city = (e.target as Element).getAttribute?.('data-city');
        const pin = city ? placed.find((p) => p.key === city) : undefined;
        if (e.key === 'Enter' && pin) router.push(`/places/${citySlug(pin.name.toLowerCase())}`);
      },
    },
    createElement(
      'g',
      { style: { transform: `matrix(${k},0,0,${k},${tx},${ty})`, transition: ease } },
      createElement(
        'g',
        { stroke: theme.background, strokeWidth: 0.6, transform: fine ? 'scale(0.1)' : undefined },
        shapes.map(([code, d]) => {
          // Its states are drawn instead.
          if (states && code === zoom) return null;
          const on = been.has(code);
          return createElement('path', {
            key: code,
            d,
            'data-code': code,
            fill: on ? color : land,
            vectorEffect: 'non-scaling-stroke',
            style: {
              cursor: canZoom(code) ? 'pointer' : 'default',
              opacity: hover === code ? (on ? 0.8 : 0.7) : 1,
              transition: 'opacity 150ms',
            },
          });
        }),
      ),
      states
        ? createElement(
            'g',
            { stroke: theme.background, strokeWidth: 0.6, transform: 'scale(0.1)' },
            states.map(([code, r]) => {
              const on = statesBeen.has(code);
              return createElement('path', {
                key: code,
                d: r.d,
                'data-region': code,
                fill: color,
                fillOpacity: on ? (hover === code ? 0.8 : 1) : hover === code ? 0.32 : 0.2,
                vectorEffect: 'non-scaling-stroke',
                style: { transition: 'fill-opacity 150ms' },
              });
            }),
          )
        : null,
      Object.entries(WORLD_DOTS)
        .filter(([code]) => been.has(code) && !(fine && detail?.[code]))
        .map(([code, [x, y]]) =>
          createElement(
            'g',
            { key: code, style: { transform: `translate(${x}px,${y}px) scale(${1 / k})`, transition: ease } },
            createElement('circle', { r: 5, fill: color, stroke: theme.background, strokeWidth: 1.5, 'data-code': code, style: { cursor: 'pointer' } }),
          ),
        ),
      placed.map((p) => {
        const link = known.has(p.name.toLowerCase());
        // A plain group, not a link: phones snap a nearby tap onto links, which would steal taps meant
        // for the state next to a pin. Clicks (and Enter) go through onClick / onKeyDown instead.
        return createElement(
          'g',
          {
            key: p.key,
            'data-city': p.key,
            role: link ? 'link' : undefined,
            tabIndex: link ? 0 : undefined,
            'aria-label': p.name,
            style: { transform: `translate(${p.at[0]}px,${p.at[1]}px) scale(${unit})`, transition: ease, cursor: 'pointer', outline: 'none' },
          },
          createElement('circle', { r: 10, fill: 'transparent' }),
          pinMark(pinStyle, zoom ? 4.5 : 3, theme.text, theme.background),
          labels.has(p.key)
            ? createElement(
                'text',
                {
                  x: 8,
                  y: 4,
                  fontSize: 12,
                  fontWeight: 600,
                  fill: theme.text,
                  stroke: theme.background,
                  strokeWidth: 3,
                  paintOrder: 'stroke',
                  style: { fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif', pointerEvents: 'none' },
                },
                p.name,
              )
            : null,
        );
      }),
    ),
  );

  return (
    <View style={{ gap: Spacing.two }}>
      <View
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        accessibilityRole="image"
        accessibilityLabel={`World map. Visited: ${visited.map((c) => countryByCode(c)?.name ?? c).join(', ') || 'none yet'}.`}
        style={{ width: '100%', aspectRatio: WORLD_WIDTH / WORLD_HEIGHT, position: 'relative' }}>
        {svg}
        {zoom ? (
          <Pressable
            onPress={() => setZoom(null)}
            accessibilityRole="button"
            accessibilityLabel="Back to the world map"
            style={[styles.back, { backgroundColor: theme.background, borderColor: theme.backgroundSelected }]}>
            <ThemedText type="smallBold">← World</ThemedText>
          </Pressable>
        ) : null}
      </View>
      {zoomed ? (
        <View style={styles.caption}>
          <ThemedText type="smallBold">
            {flag(zoomed.code)} {zoomed.name}
            {zoomTrips.length ? <ThemedText type="small" themeColor="textSecondary">{`  ·  ${plural(zoomTrips.length, 'trip')}`}</ThemedText> : null}
            {noun && stateCount ? (
              <ThemedText type="small" themeColor="textSecondary">{`  ·  ${stateCount} of ${stateTotal} ${noun[1]}`}</ThemedText>
            ) : null}
            {'  ·  '}
            <Link href={countryHref(zoomed.code)}>
              <ThemedText type="smallBold" style={{ color: Accent }}>
                {zoomed.name} guide →
              </ThemedText>
            </Link>
          </ThemedText>
          {zoomTrips.length ? (
            <View style={styles.links}>
              {zoomTrips.map((t) => (
                <Link key={t.id} href={`/trips/${t.id}`} asChild>
                  <Pressable accessibilityRole="link">
                    <View style={[styles.chip, { backgroundColor: theme.backgroundElement }]}>
                      <ThemedText type="small" numberOfLines={1}>
                        {t.title}
                      </ThemedText>
                    </View>
                  </Pressable>
                </Link>
              ))}
            </View>
          ) : null}
          {!zoomCities.length && !zoomTrips.length ? (
            <ThemedText type="small" themeColor="textSecondary">
              Visited, no trips here to show yet.
            </ThemedText>
          ) : null}
        </View>
      ) : null}
      {hint && typeof document !== 'undefined' ? createPortal(<HintBubble hint={hint} placed={placed} been={been} tripsIn={tripsIn} regions={regions} openable={hint.kind === 'city' && known.has(placed.find((p) => p.key === hint.id)?.name.toLowerCase() ?? '')} />, document.body) : null}
    </View>
  );
}

/**
 * The small dark label by the pointer: a country with its flag, trips and cities; a state with its trips
 * and cities; or a city and its trips.
 */
function HintBubble({
  hint,
  placed,
  been,
  tripsIn,
  regions,
  openable,
}: {
  hint: Hint;
  regions: Regions | null;
  /** The pin's city has a page. */
  openable: boolean;
  placed: (CityPin & { at: [number, number] })[];
  been: Set<string>;
  tripsIn: (code: string) => { id: string; title: string }[];
}) {
  let title: string;
  let sub: string | null = null;
  if (hint.kind === 'region') {
    const region = regions?.[hint.id.split('-')[0]]?.[hint.id];
    if (!region) return null;
    title = region.name;
    const here = placed.filter((p) => p.region === hint.id);
    const trips = new Set(here.flatMap((p) => p.trips.map((t) => t.id))).size;
    const shown = here.map((p) => p.name).slice(0, 3).join(', ') + (here.length > 3 ? ` +${here.length - 3}` : '');
    if (here.length) sub = `${plural(trips, 'trip')} · ${shown}`;
  } else if (hint.kind === 'city') {
    const p = placed.find((x) => x.key === hint.id);
    if (!p) return null;
    title = `${flag(p.country)} ${p.name}`;
    sub = p.trips.map((t) => t.title).slice(0, 2).join(' · ') + (p.trips.length > 2 ? ` +${p.trips.length - 2}` : '');
    if (hint.tap && openable) sub += ' · tap again to open';
  } else {
    const c = countryByCode(hint.id);
    if (!c) return null;
    title = `${flag(c.code)} ${c.name}`;
    const trips = tripsIn(c.code);
    const cities = placed.filter((p) => p.country === c.code).map((p) => p.name);
    const shown = cities.slice(0, 3).join(', ') + (cities.length > 3 ? ` +${cities.length - 3}` : '');
    if (trips.length || cities.length) sub = [trips.length ? plural(trips.length, 'trip') : '', shown].filter(Boolean).join(' · ');
    else if (been.has(c.code)) sub = 'Visited';
  }
  const vw = window.innerWidth;
  return (
    <View
      pointerEvents="none"
      style={[styles.bubble, { bottom: window.innerHeight - hint.y + 12, left: Math.max(8, Math.min(hint.x - 20, vw - 260)) }]}>
      <ThemedText style={styles.bubbleTitle}>{title}</ThemedText>
      {sub ? <ThemedText style={styles.bubbleSub}>{sub}</ThemedText> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  back: { position: 'absolute', top: Spacing.two, left: Spacing.two, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, borderWidth: 1 },
  caption: { gap: Spacing.two },
  links: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  chip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, maxWidth: 260 },
  bubble: { position: 'fixed' as never, zIndex: 10000, backgroundColor: 'rgba(20,20,20,0.92)', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6, width: 'max-content' as never, maxWidth: 260 },
  bubbleTitle: { color: '#ffffff', fontSize: 13, lineHeight: 18, fontWeight: '600' },
  bubbleSub: { color: 'rgba(255,255,255,0.75)', fontSize: 12, lineHeight: 16 },
});
