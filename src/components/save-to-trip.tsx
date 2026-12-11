import { Link, router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { addItem, loadMyTrips } from '@/lib/api';
import { slug, type Place } from '@/lib/discover';
import { canEditTrip, selectCurrentUser, selectMyTrips, useStore, type State } from '@/lib/store';

import { ThemedText } from './themed-text';

/** Anything that can be saved as an idea: a place, or a festival or season. */
export type Saveable = Pick<Place, 'title' | 'category' | 'subtype' | 'location' | 'photoUrl'>;

const selectAllItems = (s: State) => s.items;

/**
 * "Save to my trip": pick one of your trips and the place lands in its Ideas (an item with no date),
 * where everyone planning the trip can see it and schedule it later.
 */
export function SaveToTrip({
  place,
  tip,
  places,
  label = '+ Save to my trip',
}: {
  place?: Saveable;
  tip?: string;
  /** Save several at once, like every stop of a sample day. */
  places?: (Saveable & { tip?: string })[];
  label?: string;
}) {
  const list = places ?? (place ? [{ ...place, tip }] : []);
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
        await addItem(tripId, {
          category: p.category,
          subtype: p.subtype,
          title: p.title,
          day: null,
          time: null,
          details: { location: p.location, photoUrl: p.photoUrl, notes: p.tip },
        });
      }
      setSaved({ id: tripId, title });
      setOpen(false);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  };

  if (saved) {
    return (
      <ThemedText type="small" themeColor="textSecondary">
        Saved to Ideas in{' '}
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
        <ThemedText type="smallBold" style={{ color: Accent }}>
          {open ? 'Cancel' : label}
        </ThemedText>
      </Pressable>
      {open && (
        <View style={{ gap: Spacing.one }}>
          {myTrips.length === 0 ? (
            <ThemedText type="small" themeColor="textSecondary">
              You have no trips yet.{' '}
              <Link href="/trips/new">
                <ThemedText type="small" style={{ color: Accent }}>
                  Start one
                </ThemedText>
              </Link>
            </ThemedText>
          ) : (
            myTrips.map((t) => {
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
                    {already ? 'Already saved' : busy === t.id ? 'Saving…' : 'Add to Ideas'}
                  </ThemedText>
                </Pressable>
              );
            })
          )}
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
