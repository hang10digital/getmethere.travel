import { Pressable, StyleSheet, View } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { looksLikeIdea, venueWord } from '@/lib/plan-kind';

import { PlaceNameField } from './place-name-field';
import { ThemedText } from './themed-text';

export type Venue = { name: string; googlePlaceId?: string; everyday?: boolean };

/**
 * Under an activity's name: when it reads like a loose idea ("Dinner in Old Town"), a gentle "Which
 * restaurant?" with a place search. Picking one ties the plan to that real place (its page, its photos,
 * its count on Things to do); leaving it, or "Keep it as an idea", keeps it an idea. Never required.
 */
export function PlaceNudge({
  title,
  subtype,
  venue,
  keepIdea,
  onVenue,
  onKeepIdea,
}: {
  title: string;
  subtype: string;
  venue: Venue | null;
  keepIdea: boolean;
  onVenue: (v: Venue | null) => void;
  onKeepIdea: (keep: boolean) => void;
}) {
  if (!venue && !keepIdea && !looksLikeIdea(title)) return null;

  if (keepIdea && !venue) {
    return (
      <View style={styles.line}>
        <ThemedText type="small" themeColor="textSecondary">
          Kept as a loose idea.
        </ThemedText>
        <Pressable onPress={() => onKeepIdea(false)} accessibilityRole="button">
          <ThemedText type="smallBold" style={{ color: Accent }}>
            Pick a place
          </ThemedText>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.wrap}>
      <ThemedText type="small" themeColor="textSecondary">
        {venue?.googlePlaceId
          ? 'Linked to this place, so it shows up on its page.'
          : `Sounds like an idea. Which ${venueWord(title, subtype)}? Picking one helps other travellers find it.`}
      </ThemedText>
      <View style={styles.row}>
        <PlaceNameField
          label="Place (optional)"
          value={venue?.name ?? ''}
          onChange={(v) => onVenue(v.trim() ? { name: v } : null)}
          onPick={(p) => onVenue({ name: p.name, googlePlaceId: p.googlePlaceId, everyday: p.everyday })}
          placeholder="Café Coyote"
          category="activity"
        />
      </View>
      {!venue && (
        <Pressable onPress={() => onKeepIdea(true)} accessibilityRole="button" style={{ alignSelf: 'flex-start' }}>
          <ThemedText type="small" style={{ color: Accent }}>
            Keep it as an idea
          </ThemedText>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: Spacing.two, zIndex: 9 },
  row: { flexDirection: 'row' },
  line: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', columnGap: Spacing.two },
});
