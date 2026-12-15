import { useEffect, useState } from 'react';
import { Image } from '@/components/image';
import { StyleSheet, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { featuredPlaces, logPlaceEvent, type FeaturedPlace } from '@/lib/business';
import type { Place } from '@/lib/discover';
import { operatorOf } from '@/lib/plan-kind';
import { isListedPlace } from '@/lib/travel-place';

import { HoverHint } from './hover-hint';
import { ThemedText } from './themed-text';

/**
 * Featured spots inside the normal card grids (business accounts, paid plan). The 3rd card of a list is a
 * featured slot, then every 9th card after it (12th, 21st, 30th…). Each slot is filled at random from the paying
 * businesses for that section, a fresh draw each visit. A featured card looks like every other card except
 * for the Featured badge on its photo. Nothing else moves: the travellers' own order carries on around it,
 * and votes and saves are never touched. With no paying business to fit, a slot is just the next normal card.
 */
export const FEATURED_FIRST = 2;
export const FEATURED_EVERY = 9;

export const FEATURED_HINT = 'Featured: businesses on the getmethere Business plan take turns in this spot at random. It never changes votes or rankings.';

const shuffle = <T,>(a: T[]) => {
  const out = [...a];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
};

/** Logos of featured businesses seen this visit, by place key, for the badge. */
const logos = new Map<string, string>();

/**
 * Where a featured business shows. The database files activities under 'do'; ones that are a single business
 * running an experience (a cruise line, a surf school, a tour company) are featured under Experiences
 * instead, never in See & do (which leaves operators out), the same rule as plan-kind.ts operatorOf.
 */
export type FeaturedSection = FeaturedPlace['section'] | 'experience';
export const isOperatorBusiness = (f: Pick<FeaturedPlace, 'name' | 'subtype' | 'section'>) =>
  f.section === 'do' && (f.subtype === 'tour' || !!operatorOf(f.name));
const inSection = (f: FeaturedPlace, section: FeaturedSection) =>
  section === 'experience' ? isOperatorBusiness(f) : f.section === section && !(section === 'do' && isOperatorBusiness(f));

/** The paying businesses for one city section, shuffled once per visit (empty until any exist). */
export function useFeatured(city: string | undefined, section: FeaturedSection): FeaturedPlace[] {
  const [state, setState] = useState<{ key: string; list: FeaturedPlace[] } | null>(null);
  const key = `${city}|${section}`;
  useEffect(() => {
    if (!city) return;
    let live = true;
    void featuredPlaces(city).then((all) => {
      for (const f of all) if (f.logo_url) logos.set(f.key, f.logo_url);
      if (live) setState({ key, list: shuffle(all.filter((f) => inSection(f, section) && isListedPlace(f.key, f.name))) });
    });
    return () => {
      live = false;
    };
  }, [city, section, key]);
  return state?.key === key ? state.list : [];
}

export type Slotted<P extends Place = Place> = { place: P; featured: boolean };

/**
 * The list with featured slots filled in. `places` is what the section would show; `all` is every place in
 * the city (to reuse a featured business's own card). `only` limits the draw to places that pass the
 * page's filters. `keepLength`: a preview row keeps its size (the last normal card drops off).
 * A business never shows twice: ones not already on screen go first; if one already in the list is drawn,
 * its normal card is taken out.
 */
export function withFeatured<P extends Place>(
  places: P[],
  featured: FeaturedPlace[],
  opts: { all?: P[]; only?: Place[]; keepLength?: boolean } = {},
): Slotted<P>[] {
  const keyOf = (p: Place) => `${p.cityKey}/${p.key}`;
  const slots: number[] = [];
  for (let i = FEATURED_FIRST; i <= places.length; i += FEATURED_EVERY) slots.push(i);
  if (!featured.length || !slots.length || places.length < FEATURED_FIRST) return places.map((place) => ({ place, featured: false }));

  const byKey = new Map((opts.all ?? []).concat(places).map((p) => [keyOf(p), p]));
  const allowed = opts.only ? new Set(opts.only.map(keyOf)) : null;
  const shown = new Set(places.map(keyOf));
  const candidates = featured.filter((f) => !allowed || allowed.has(f.key));
  // Not already on screen first, then ones that are (their normal card goes).
  const ordered = [...candidates.filter((f) => !shown.has(f.key)), ...candidates.filter((f) => shown.has(f.key))];
  const picks = ordered.slice(0, slots.length).map((f) => byKey.get(f.key) ?? (toPlace(f) as P));
  const picked = new Set(picks.map(keyOf));

  const rest = places.filter((p) => !picked.has(keyOf(p)));
  const out: Slotted<P>[] = [];
  let r = 0;
  let k = 0;
  const total = opts.keepLength ? places.length : rest.length + picks.length;
  while (out.length < total && (r < rest.length || k < picks.length)) {
    if (k < picks.length && out.length === slots[k]) out.push({ place: picks[k++], featured: true });
    else if (r < rest.length) out.push({ place: rest[r++], featured: false });
    else out.push({ place: picks[k++], featured: true });
  }
  return out;
}

/**
 * Featured slots in a list of anything (Experiences cards): the same positions as withFeatured (3rd, then
 * every 9th), each filled with a paying business's own card. `keepLength`: a preview row keeps its size.
 */
export function featuredSlots<T>(list: T[], featured: FeaturedPlace[], keepLength = false): ({ item: T; featured?: undefined } | { featured: FeaturedPlace; item?: undefined })[] {
  const out: ({ item: T; featured?: undefined } | { featured: FeaturedPlace; item?: undefined })[] = [];
  let r = 0;
  let k = 0;
  const slot = (i: number) => i >= FEATURED_FIRST && (i - FEATURED_FIRST) % FEATURED_EVERY === 0;
  const total = keepLength ? list.length : list.length + featured.length;
  if (list.length < FEATURED_FIRST) return list.map((item) => ({ item }));
  while (out.length < total && (r < list.length || k < featured.length)) {
    if (k < featured.length && slot(out.length)) out.push({ featured: featured[k++] });
    else if (r < list.length) out.push({ item: list[r++] });
    else break;
  }
  return out;
}

/** A featured business as a place card: its own card when travellers have been, else one made from its listing. */
export function featuredAsPlace<P extends Place>(f: FeaturedPlace, all: P[] = []): P {
  return all.find((p) => `${p.cityKey}/${p.key}` === f.key) ?? (toPlace(f) as P);
}

/** A card for a paying business that no traveller's public trip includes yet. */
function toPlace(f: FeaturedPlace): Place {
  const i = f.key.indexOf('/');
  return {
    key: f.key.slice(i + 1),
    title: f.name,
    cityKey: f.key.slice(0, i),
    location: f.location ?? '',
    category: f.category,
    subtype: f.subtype ?? 'other',
    photoUrl: f.photo_url ?? undefined,
    trips: [],
    tips: [],
    dayTrip: false,
  };
}

/** Counts that a featured card was shown (once per visit). */
export function useFeaturedView(place: Place, featured: boolean | undefined) {
  const key = `${place.cityKey}/${place.key}`;
  useEffect(() => {
    if (featured) logPlaceEvent(key, 'featured_view');
  }, [featured, key]);
  return featured ? () => logPlaceEvent(key, 'featured_click') : undefined;
}

/** The badge at the top left of a featured card's photo, with the business's logo when it has one; hover (web) explains it. */
export function FeaturedBadge({ placeKey }: { placeKey?: string }) {
  const logo = placeKey ? logos.get(placeKey) : undefined;
  return (
    <View style={[styles.at, { flexDirection: 'row', alignItems: 'center', gap: 6 }]} pointerEvents="box-none">
      <HoverHint label={FEATURED_HINT} below>
        <View style={styles.badge} accessibilityLabel={FEATURED_HINT}>
          <ThemedText style={styles.star}>★</ThemedText>
          <ThemedText style={styles.text}>FEATURED</ThemedText>
        </View>
      </HoverHint>
      {logo ? (
        <View style={styles.logo}>
          <Image source={{ uri: logo }} style={{ width: '100%', height: '100%' }} contentFit="contain" accessibilityLabel="Logo" />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  at: { position: 'absolute', top: Spacing.two, left: Spacing.two, zIndex: 2 },
  // A touch more presence than a photo credit (Mark, 2026-12-14): darker, a hairline edge, a soft shadow and a gold star.
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(17,24,39,0.9)',
    borderRadius: 6,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.35)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    boxShadow: '0 1px 4px rgba(0,0,0,0.25)',
  },
  star: { color: '#FBBF24', fontSize: 11, lineHeight: 14, fontWeight: '700' },
  logo: { width: 26, height: 26, borderRadius: 6, overflow: 'hidden', backgroundColor: '#ffffff' },
  text: { color: '#ffffff', fontSize: 10.5, lineHeight: 14, fontWeight: '800', letterSpacing: 0.9 },
});
