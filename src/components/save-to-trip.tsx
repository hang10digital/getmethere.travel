import { Link, router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { addItem, createTrip, loadMyTrips, PlanLimitError } from '@/lib/api';
import { slug, type Place } from '@/lib/discover';
import { canEditTrip, selectCurrentUser, selectMyTrips, useStore, type NewItem, type State } from '@/lib/store';

import { ThemedText } from './themed-text';

/** Anything that can be saved as an idea: a place, or a festival or season. */
export type Saveable = Pick<Place, 'title' | 'category' | 'subtype' | 'location' | 'photoUrl'>;

const selectAllItems = (s: State) => s.items;

const asItem = (p: Saveable & { tip?: string }): NewItem => ({
  category: p.category,
  subtype: p.subtype,
  title: p.title,
  day: null,
  time: null,
  details: { location: p.location, photoUrl: p.photoUrl, notes: p.tip },
});

/**
 * "Add to trip": pick one of your trips (or start a new one) and the place lands in it. Undated things
 * go to the trip's Ideas, where everyone planning the trip can see them and schedule them later; dated
 * ones (a hotel deal's nights) go straight onto their days.
 */
export function SaveToTrip({
  place,
  tip,
  places,
  items: given,
  newTripTitle,
  label = '+ Add to trip',
  quiet,
}: {
  place?: Saveable;
  /**
   * A note of your own to start the plan with, like a festival's dates. Never another traveller's tip:
   * copied into your plan it would show again under your name on the place page.
   */
  tip?: string;
  /** Add several at once, like every stop of a sample day. */
  places?: Saveable[];
  /** Ready-made items instead of places, like a lounge or a deal's flights and nights. */
  items?: NewItem[];
  /** Name for a new trip started from here, e.g. "Lisbon trip". */
  newTripTitle?: string;
  label?: string;
  /** A small grey link instead of the bold teal one, for busy cards. */
  quiet?: boolean;
}) {
  const list: NewItem[] = given ?? (places ?? (place ? [{ ...place, tip }] : [])).map(asItem);
  const dated = list.some((i) => i.day);
  const user = useStore(selectCurrentUser);
  const myTrips = useStore(selectMyTrips).filter((t) => canEditTrip(t, user?.id ?? null));
  const items = useStore(selectAllItems);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [saved, setSaved] = useState<{ id: string; title: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  useLoad(loadMyTrips, open && user ? user.id : '');

  const has = (tripId: string) => list.every((p) => items.some((i) => i.tripId === tripId && slug(i.title) === slug(p.title)));

  const save = async (tripId: string, title: string) => {
    setBusy(tripId);
    setError(null);
    try {
      for (const p of list) {
        if (items.some((i) => i.tripId === tripId && slug(i.title) === slug(p.title))) continue;
        await addItem(tripId, p);
      }
      setSaved({ id: tripId, title });
      setOpen(false);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  };

  const startTrip = async () => {
    const title = newTripTitle ?? (list.length === 1 ? `Trip with ${list[0].title}` : 'New trip');
    setBusy('new');
    setError(null);
    try {
      const trip = await createTrip({ title, visibility: 'private', coverEmoji: '✈️' });
      for (const p of list) await addItem(trip.id, p);
      setSaved({ id: trip.id, title: trip.title });
      setOpen(false);
    } catch (e) {
      if (e instanceof PlanLimitError) router.push('/pricing');
      else setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  };

  if (saved) {
    return (
      <ThemedText type="small" themeColor="textSecondary">
        {dated ? 'Added to' : 'Added to Ideas in'}{' '}
        <Link href={`/trips/${saved.id}`}>
          <ThemedText type="small" style={{ color: Accent }}>
            {saved.title}
          </ThemedText>
        </Link>
      </ThemedText>
    );
  }

  return (
    <View style={{ gap: Spacing.two }}>
      <Pressable
        accessibilityRole="button"
        hitSlop={8}
        onPress={() => (user ? setOpen(!open) : router.push('/sign-in'))}
        style={styles.save}>
        <ThemedText
          type={quiet ? 'small' : 'smallBold'}
          themeColor={quiet ? 'textSecondary' : undefined}
          style={quiet ? undefined : { color: Accent }}>
          {open ? 'Cancel' : label}
        </ThemedText>
      </Pressable>
      {open && (
        <View style={{ gap: Spacing.one }}>
          {myTrips.map((t) => {
              const already = has(t.id);
              return (
                <Pressable
                  key={t.id}
                  disabled={already || !!busy}
                  onPress={() => save(t.id, t.title)}
                  style={styles.option}
                  accessibilityRole="button">
                  <ThemedText type="small" numberOfLines={1} style={{ flexShrink: 1 }}>
                    {t.coverEmoji} {t.title}
                  </ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    {already ? 'Already in it' : busy === t.id ? 'Adding…' : dated ? 'Add' : 'Add to Ideas'}
                  </ThemedText>
                </Pressable>
              );
            })}
          <Pressable disabled={!!busy} onPress={startTrip} style={styles.option} accessibilityRole="button">
            <ThemedText type="small" style={{ color: Accent }}>
              ＋ New trip
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {busy === 'new' ? 'Starting it…' : myTrips.length ? '' : 'You have no trips yet'}
            </ThemedText>
          </Pressable>
        </View>
      )}
      {error ? (
        <ThemedText type="small" style={{ color: '#D93F3F' }}>
          {error}
        </ThemedText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  save: { alignSelf: 'flex-start' },
  option: { flexDirection: 'row', justifyContent: 'space-between', gap: Spacing.three, paddingVertical: Spacing.two },
});
