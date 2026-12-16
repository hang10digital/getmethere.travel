import { Link, Redirect } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { FamilyEditor } from '@/components/family-editor';
import { ThemedText } from '@/components/themed-text';
import { Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { selectAuthReady, selectCurrentUser, useStore } from '@/lib/store';

/**
 * Your family: kids, a partner or grandparent who isn't on Getmethere, and pets. Add them once here,
 * then put them on any trip in one tap (Who's going), without inviting anyone. Private to you.
 */
export default function FamilyScreen() {
  const user = useStore(selectCurrentUser);
  const authReady = useStore(selectAuthReady);
  if (!authReady) return null;
  if (!user) return <Redirect href="/sign-in" />;
  return (
    <Screen>
      <View style={styles.head}>
        <ThemedText type="subtitle">Your family</ThemedText>
        <Link href="/account" asChild>
          <Pressable hitSlop={8}>
            <ThemedText type="small" style={{ color: Accent }}>
              Back to your profile
            </ThemedText>
          </Pressable>
        </Link>
      </View>
      <View style={styles.body}>
        <ThemedText themeColor="textSecondary">
          Kids, a partner or grandparent who isn’t on Getmethere, and pets. Add them once, then bring them on any trip in one tap from
          Who’s going. They count in the trip’s costs through you, and the AI planner plans around them. Only you see this list; people
          on a trip see the first names and pictures of the family on that trip.
        </ThemedText>
        <FamilyEditor userId={user.id} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.two, flexWrap: 'wrap' },
  body: { gap: Spacing.three, maxWidth: 680 },
});
