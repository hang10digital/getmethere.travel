import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { searchCatalog, type CatalogPlace } from '@/lib/api';
import { slug } from '@/lib/discover';
import { geocode, type LatLng } from '@/lib/geocode';
import { searchPlaces, useGeoReady } from '@/lib/geo';
import { hasGoogle, newSessionToken, pickedPlace, suggestPlaces, type Suggestion } from '@/lib/google-places';
import { LIMITS } from '@/lib/limits';
import { googleFits, startsAWord, type PlanKind } from '@/lib/place-fit';

import { CardStats } from './card-stats';
import { ThemedText } from './themed-text';
import { Field } from './ui';

export type PickedPlace = {
  name: string;
  /** Google's id, when the place has one. */
  googlePlaceId: string;
  /** The town (Google's, or the catalog place's Where). */
  town?: string;
  everyday?: boolean;
  /** Picked from our own catalog (not Google). */
  ours?: boolean;
};

/** Our own places already cover what's typed when this many names contain it: Google isn't asked. */
const ENOUGH_OF_OURS = 3;

/**
 * A place box that suggests as you type: our own places first (with their votes, saves and trips), then
 * Google's for anything we don't have yet. Google is only asked when our catalog has fewer than 3 good
 * matches; otherwise a "More from Google" row asks on tap. Picking a Google place links the plan to it,
 * and saving the plan adds it to our catalog (remember_place), so the next person finds it here.
 *
 * - `mode="place"` (default): the Name of a stay or activity. `onPick` fills the name, town and Google id.
 * - `mode="route"`: a drive's or train's From or To. Towns from our gazetteer come first, then places;
 *   a pick fills the box with "Place, Town" (or the town alone).
 */
export function PlaceNameField({
  value,
  onChange,
  onPick,
  onAddress,
  placeholder,
  label = 'Name',
  mode = 'place',
  category,
  near,
  kind,
  onOwn,
  autoFocus,
}: {
  label?: string;
  value: string;
  /** Typed by hand: the item is no longer tied to a Google place. */
  onChange: (v: string) => void;
  onPick?: (p: PickedPlace) => void;
  /** Route mode: Google's full address for the pick (for the map pin), once it arrives. */
  onAddress?: (address: string) => void;
  placeholder: string;
  mode?: 'place' | 'route';
  /** Only places of this kind from our catalog. */
  category?: 'stay' | 'activity';
  /** The trip's town for this plan, so places there come first (ours and Google's). */
  near?: string;
  /** The kind of plan: results that can't be one (a doctor for a hotel) are left out. */
  kind?: PlanKind;
  /** With it, the list ends in "Use “…” as your own" for things no search knows (a friend's house). */
  onOwn?: (text: string) => void;
  autoFocus?: boolean;
}) {
  const theme = useTheme();
  const [focused, setFocused] = useState(!!autoFocus);
  const [nearFound, setNearFound] = useState<{ near: string; at: LatLng | null } | null>(null);
  const nearAt = near && nearFound?.near === near ? nearFound.at : null;
  const [ours, setOurs] = useState<CatalogPlace[]>([]);
  const [google, setGoogle] = useState<Suggestion[]>([]);
  const [askGoogle, setAskGoogle] = useState(false);
  const [moreFromGoogle, setMoreFromGoogle] = useState(false);
  // Set right after a pick, so the filled-in text doesn't open the list again.
  const [picked, setPicked] = useState<string | null>(null);
  const session = useRef<string | null>(null);
  const blurTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const typed = value.trim();
  // A fresh `kind` object every render mustn't re-run the search (each run can be a billed Google call).
  const fitKey = kind ? `${kind.category}/${kind.subtype ?? ''}` : '';
  const searching = focused && typed.length >= 3 && picked !== value;
  const geo = useGeoReady(mode === 'route' && focused);
  const towns = useMemo(
    () => (mode === 'route' && searching && geo ? searchPlaces(typed, { limit: 4 }).filter((p) => p.kind !== 'airport' && p.label.toLowerCase() !== typed.toLowerCase()) : []),
    [mode, searching, geo, typed],
  );

  // Where the trip is, for Google's bias (free geocoder, cached in the browser).
  useEffect(() => {
    let live = true;
    if (near?.trim()) void geocode(near).then((at) => live && setNearFound({ near, at }));
    return () => {
      live = false;
    };
  }, [near]);

  useEffect(() => {
    if (!searching) return;
    let live = true;
    const t = setTimeout(async () => {
      const q = slug(typed);
      const town = near?.split(',')[0].trim().toLowerCase();
      // Ours in the trip's town match loosely; elsewhere a word must start with what's typed
      // ("name" found "Kaname Inn" in Kanazawa and "The Nam Hai" in Hoi An).
      const mine = (await searchCatalog(typed, { category, near, limit: mode === 'route' ? 4 : 6 })).filter(
        (p) => (town && p.location?.split(',')[0].trim().toLowerCase() === town) || startsAWord(p.name, q, slug(p.name)),
      );
      if (!live) return;
      setOurs(mine);
      const strong = mine.filter((p) => slug(p.name).includes(q)).length + towns.length;
      if (!hasGoogle) return setGoogle([]);
      if (strong >= ENOUGH_OF_OURS && !askGoogle) {
        setGoogle([]);
        setMoreFromGoogle(true);
        return;
      }
      setMoreFromGoogle(false);
      session.current ??= newSessionToken();
      const found = (await suggestPlaces(typed, session.current, nearAt)).filter((g) => googleFits(fitOf(fitKey), g.types));
      if (!live) return;
      // A Google place we already have shows once, as ours.
      const known = new Set(mine.map((p) => p.googlePlaceId).filter(Boolean));
      const names = new Set(mine.map((p) => slug(p.name)));
      setGoogle(found.filter((g) => !known.has(g.placeId) && !names.has(slug(g.name))));
    }, 250);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [typed, searching, category, near, nearAt, fitKey, mode, towns.length, askGoogle]);

  const close = (text: string) => {
    setPicked(text);
    setFocused(false);
    setOurs([]);
    setGoogle([]);
    setAskGoogle(false);
    setMoreFromGoogle(false);
  };

  const routeText = (name: string, town?: string) =>
    clipText(town && !name.toLowerCase().includes(town.toLowerCase()) ? `${name}, ${town}` : name);

  const pickOurs = (p: CatalogPlace) => {
    const town = p.location ?? undefined;
    if (mode === 'route') {
      const text = routeText(p.name, town?.split(',')[0]);
      close(text);
      onChange(text);
      return;
    }
    close(p.name);
    onPick?.({ name: p.name, googlePlaceId: p.googlePlaceId ?? '', town, ours: true });
  };

  const pickGoogle = async (s: Suggestion) => {
    const token = session.current ?? newSessionToken();
    session.current = null; // The pick ends this billing session.
    if (mode === 'route') {
      close(s.name);
      onChange(clipText(s.name));
      const { town, address } = await pickedPlace(s.placeId, token);
      if (town) {
        const text = routeText(s.name, town);
        setPicked(text);
        onChange(text);
      }
      if (address) onAddress?.(address);
      return;
    }
    close(s.name);
    onPick?.({ name: s.name, googlePlaceId: s.placeId, everyday: s.everyday });
    const { town } = await pickedPlace(s.placeId, token);
    if (town) onPick?.({ name: s.name, googlePlaceId: s.placeId, town, everyday: s.everyday });
  };

  const own = !!onOwn && searching;
  const show = searching && (towns.length > 0 || ours.length > 0 || google.length > 0 || moreFromGoogle || own);
  const line = { backgroundColor: theme.backgroundSelected };

  return (
    <View style={styles.wrap}>
      <Field
        label={label}
        value={value}
        onChangeText={(v) => {
          setPicked(null);
          setAskGoogle(false);
          onChange(v);
        }}
        placeholder={placeholder}
        maxLength={mode === 'route' ? LIMITS.itemPlace : LIMITS.itemTitle}
        autoFocus={autoFocus}
        onFocus={() => {
          // Back in the box before the last blur's timer ran: stay open.
          if (blurTimer.current) clearTimeout(blurTimer.current);
          setFocused(true);
        }}
        // Let a tap on a suggestion land before the list goes away.
        onBlur={() => {
          blurTimer.current = setTimeout(() => setFocused(false), 200);
        }}
      />
      {show && (
        <View style={[styles.list, { backgroundColor: theme.background, borderColor: theme.backgroundSelected }]}>
          {towns.map((t) => (
            <Pressable
              key={`town:${t.key}`}
              onPress={() => {
                close(t.label);
                onChange(clipText(t.label));
              }}
              style={({ pressed }) => [styles.option, pressed ? { backgroundColor: theme.backgroundElement } : null]}>
              <ThemedText type="small">{t.label}</ThemedText>
              <ThemedText type="small" themeColor="textSecondary" numberOfLines={1} style={styles.detail}>
                {t.detail}
              </ThemedText>
            </Pressable>
          ))}
          {ours.map((p) => (
            <Pressable
              key={`ours:${p.placeKey}`}
              onPress={() => pickOurs(p)}
              accessibilityLabel={`${p.name}${p.location ? `, ${p.location}` : ''}`}
              style={({ pressed }) => [styles.option, pressed ? { backgroundColor: theme.backgroundElement } : null]}>
              <ThemedText type="small">{p.name}</ThemedText>
              <View style={styles.oursLine}>
                {p.location ? (
                  <ThemedText type="small" themeColor="textSecondary" numberOfLines={1} style={[styles.detail, { flexShrink: 1 }]}>
                    {p.location}
                  </ThemedText>
                ) : null}
                <CardStats stats={{ ups: p.ups, downs: p.downs, hearts: p.saves, trips: p.trips }} />
              </View>
            </Pressable>
          ))}
          {google.length > 0 && (towns.length > 0 || ours.length > 0) ? <View style={[styles.rule, line]} /> : null}
          {google.map((h) => (
            <Pressable
              key={`google:${h.placeId}`}
              onPress={() => void pickGoogle(h)}
              style={({ pressed }) => [styles.option, pressed ? { backgroundColor: theme.backgroundElement } : null]}>
              <ThemedText type="small">{h.name}</ThemedText>
              <ThemedText type="small" themeColor="textSecondary" numberOfLines={1} style={styles.detail}>
                {h.detail}
              </ThemedText>
            </Pressable>
          ))}
          {moreFromGoogle && google.length === 0 ? (
            <Pressable
              onPress={() => setAskGoogle(true)}
              accessibilityRole="button"
              style={({ pressed }) => [styles.option, pressed ? { backgroundColor: theme.backgroundElement } : null]}>
              <ThemedText type="small" style={{ color: Accent }}>
                Not here? Search Google
              </ThemedText>
            </Pressable>
          ) : null}
          {own ? (
            <>
              {towns.length > 0 || ours.length > 0 || google.length > 0 || moreFromGoogle ? <View style={[styles.rule, line]} /> : null}
              <Pressable
                onPress={() => {
                  close(value);
                  onOwn?.(value.trim());
                }}
                accessibilityRole="button"
                style={({ pressed }) => [styles.option, pressed ? { backgroundColor: theme.backgroundElement } : null]}>
                <ThemedText type="small" numberOfLines={1}>
                  <ThemedText type="smallBold" style={{ color: Accent }}>
                    ＋ Use “{typed}”
                  </ThemedText>{' '}
                  <ThemedText type="small" themeColor="textSecondary">
                    as your own
                  </ThemedText>
                </ThemedText>
                <ThemedText type="small" themeColor="textSecondary" style={styles.detail}>
                  {kind?.category === 'activity'
                    ? 'Your own plan, like a sunset walk. You can add where next.'
                    : 'Not a listed place, like a friend’s house. You can add the address next.'}
                </ThemedText>
              </Pressable>
            </>
          ) : null}
          {google.length > 0 ? (
            <ThemedText type="small" themeColor="textSecondary" style={styles.google}>
              Suggestions from Google
            </ThemedText>
          ) : null}
        </View>
      )}
    </View>
  );
}

/** The plan kind back from its key ("stay/hotel"). */
const fitOf = (key: string): PlanKind | undefined => {
  if (!key) return undefined;
  const [category, subtype] = key.split('/');
  return { category: category as PlanKind['category'], subtype: subtype || undefined };
};

const clipText = (s: string) => s.slice(0, LIMITS.itemPlace);

const styles = StyleSheet.create({
  // Same share of the row as DateField, so Name / Where line up with the date columns below.
  wrap: { flexGrow: 1, flexBasis: 0, minWidth: 160, alignSelf: 'flex-start' },
  // In the flow (not floating), so the end of a pop-up form never cuts it off.
  list: { marginTop: 4, borderWidth: 1, borderRadius: 14, paddingVertical: Spacing.one },
  option: { paddingHorizontal: Spacing.three, paddingVertical: Spacing.two, gap: 1 },
  oursLine: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, flexWrap: 'wrap' },
  detail: { fontSize: 12 },
  rule: { height: 1, marginVertical: Spacing.one, marginHorizontal: Spacing.three },
  google: { fontSize: 10, textAlign: 'right', paddingHorizontal: Spacing.three, paddingTop: 2 },
});
