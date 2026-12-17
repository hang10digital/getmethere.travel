import { Link } from 'expo-router';
import { useState } from 'react';
import { type GestureResponderEvent, Platform, Pressable, StyleSheet, View } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { type Place } from '@/lib/discover';
import { selectCurrentUser, useStore, type NewItem } from '@/lib/store';

import type { TripSaveable } from '@/lib/trip-resources';
import { askToJoin } from '@/lib/join-prompt';

import { HoverHint } from './hover-hint';
import { LineIcon } from './line-icon';
import { ThemedText } from './themed-text';
import { openTripPicker } from './trip-pick-state';
import { pickTripFor } from './trip-save';

/** Anything that can be saved as an idea: a place, or a festival or season. */
export type Saveable = Pick<Place, 'title' | 'category' | 'subtype' | 'location' | 'photoUrl'>;

export const asItem = (p: Saveable & { tip?: string }): NewItem => ({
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
  const [saved, setSaved] = useState<{ id: string; title: string } | null>(null);
  const first = list[0];
  // The city, for suggested trips: a place's town, or the airport for a lounge.
  const where = first?.details.location ?? first?.details.to;

  const open = () => {
    if (!list.length) return;
    openTripPicker({
      name: name ?? (list.length === 1 ? list[0].title : `${list.length} places`),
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
  corner: { position: 'absolute', top: Spacing.two, right: Spacing.two, zIndex: 3 },
  plus: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.62)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.7)',
    alignItems: 'center',
    justifyContent: 'center',
    ...(Platform.OS === 'web'
      ? ({ backdropFilter: 'blur(8px)', WebkitBackdropFilter: 'blur(8px)', boxShadow: '0 1px 3px rgba(0,0,0,0.18)', cursor: 'pointer' } as object)
      : { elevation: 1 }),
  },
  saved: { flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start' },
  savedWide: { alignSelf: 'stretch', justifyContent: 'center', paddingVertical: 12 },
  wide: { borderRadius: 999, paddingVertical: 12, alignItems: 'center', justifyContent: 'center' },
});

/**
 * The small frosted round "+" in the top right corner of a card's photo: the quick way to put the thing in a
 * trip. It opens the same trip picker as every other Add to trip (Undo and Pick a day included).
 * Give it what to add the way SaveToTrip takes it (place / places / items), or `thing` for a guide, day,
 * list or fare kept with the trip. Sits in the card's top right; Featured badges and stock photo credits
 * live at the top left, so they never meet it. Place it as a sibling of the photo's link (not inside it).
 */
export function AddToTripButton({
  thing,
  place,
  places,
  items: given,
  newTripTitle,
  tip,
  label = 'Add to trip',
  name,
}: {
  /** What the picker calls it ("Tokyo → Kyoto"); default the one item's title, or "N places". */
  name?: string;
  /** Hover label and screen reader name. */
  label?: string;
  thing?: TripSaveable;
  place?: Saveable;
  places?: Saveable[];
  items?: NewItem[];
  newTripTitle?: string;
  tip?: string;
}) {
  const list: NewItem[] = given ?? (places ?? (place ? [{ ...place, tip }] : [])).map(asItem);
  const user = useStore(selectCurrentUser);
  const first = list[0];
  const open = (e?: GestureResponderEvent) => {
    // Inside a card link on the web: open the picker, don't follow the link.
    e?.preventDefault?.();
    e?.stopPropagation?.();
    if (!user && thing) return askToJoin({ reason: 'add', name: thing.name, persist: { kind: 'pick', thing } });
    if (thing) return pickTripFor(thing);
    if (!list.length) return;
    openTripPicker({
      name: list.length === 1 ? list[0].title : `${list.length} places`,
      where: first?.details.location ?? first?.details.to,
      items: list,
      newTripTitle,
    });
  };
  return (
    <HoverHint label={label} below align="right" style={styles.corner}>
      <Pressable
        onPress={open}
        accessibilityRole="button"
        accessibilityLabel={label}
        hitSlop={10}
        style={({ pressed }) => [styles.plus, { opacity: pressed ? 0.7 : 1 }]}>
        <LineIcon name="plus" color="#1F2937" size={16} />
      </Pressable>
    </HoverHint>
  );
}
