import { Link, router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Accent } from '@/constants/theme';
import { type Place } from '@/lib/discover';
import { selectCurrentUser, useStore, type NewItem } from '@/lib/store';

import { LineIcon } from './line-icon';
import { ThemedText } from './themed-text';
import { openTripPicker } from './trip-picker';

/** Anything that can be saved as an idea: a place, or a festival or season. */
export type Saveable = Pick<Place, 'title' | 'category' | 'subtype' | 'location' | 'photoUrl'>;

const asItem = (p: Saveable & { tip?: string }): NewItem => ({
  category: p.category,
  subtype: p.subtype,
  title: p.title,
  day: null,
  time: null,
  details: { location: p.location, photoUrl: p.photoUrl, notes: p.tip },
});

/**
 * "Add to trip": opens the shared trip picker (trip-picker.tsx) and the place lands in the trip you pick.
 * Undated things go to the trip's Ideas, where everyone planning the trip can see them and schedule them
 * later; dated ones (a hotel deal's nights) go straight onto their days.
 */
export function SaveToTrip({
  place,
  tip,
  places,
  items: given,
  newTripTitle,
  label = '+ Add to trip',
  quiet,
  look = 'link',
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
  /** `button`: a full-width filled button; `outline`: the same, outlined (a place page's action card). */
  look?: 'link' | 'button' | 'outline';
}) {
  const list: NewItem[] = given ?? (places ?? (place ? [{ ...place, tip }] : [])).map(asItem);
  const user = useStore(selectCurrentUser);
  const [saved, setSaved] = useState<{ id: string; title: string } | null>(null);
  const first = list[0];
  // The city, for suggested trips: a place's town, or the airport for a lounge.
  const where = first?.details.location ?? first?.details.to;

  const open = () => {
    if (!user) return router.push('/sign-in');
    if (!list.length) return;
    openTripPicker({
      name: list.length === 1 ? list[0].title : `${list.length} places`,
      where,
      items: list,
      newTripTitle,
      onAdded: setSaved,
      onUndone: () => setSaved(null),
    });
  };

  if (saved) {
    return (
      <View style={[styles.saved, look !== 'link' && styles.savedWide]}>
        <LineIcon name="check" color={Accent} size={14} />
        <ThemedText type="small" themeColor="textSecondary" numberOfLines={1} style={{ flexShrink: 1 }}>
          In{' '}
          <Link href={`/trips/${saved.id}`}>
            <ThemedText type="small" style={{ color: Accent }}>
              {saved.title}
            </ThemedText>
          </Link>
        </ThemedText>
      </View>
    );
  }

  if (look !== 'link') {
    const filled = look === 'button';
    return (
      <Pressable
        accessibilityRole="button"
        onPress={open}
        style={({ pressed }) => [styles.wide, filled ? { backgroundColor: Accent } : { borderWidth: 1.5, borderColor: Accent }, pressed && { opacity: 0.85 }]}>
        <ThemedText type="smallBold" style={{ color: filled ? '#ffffff' : Accent, fontSize: 16 }}>
          {label}
        </ThemedText>
      </Pressable>
    );
  }

  return (
    <Pressable accessibilityRole="button" hitSlop={8} onPress={open} style={styles.save}>
      <ThemedText
        type={quiet ? 'small' : 'smallBold'}
        themeColor={quiet ? 'textSecondary' : undefined}
        style={quiet ? undefined : { color: Accent }}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  save: { alignSelf: 'flex-start' },
  saved: { flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start' },
  savedWide: { alignSelf: 'stretch', justifyContent: 'center', paddingVertical: 12 },
  wide: { borderRadius: 999, paddingVertical: 12, alignItems: 'center', justifyContent: 'center' },
});
