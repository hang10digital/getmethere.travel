import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Spacing } from '@/constants/theme';

import { ThemedText } from './themed-text';
import { Button, Screen } from './ui';

/** A friendly dead end: for unknown pages and for trips, lists or places that really don't exist. */
export function NotFoundView({ title = "This page took a different flight", message = "We couldn't find what you were looking for. It may have moved, been made private, or never existed." }: { title?: string; message?: string }) {
  return (
    <Screen>
      <View style={styles.wrap}>
        <ThemedText style={styles.emoji}>🧭</ThemedText>
        <ThemedText type="subtitle" style={styles.centre}>
          {title}
        </ThemedText>
        <ThemedText themeColor="textSecondary" style={styles.centre}>
          {message}
        </ThemedText>
        <View style={styles.buttons}>
          <Button label="Home" onPress={() => router.replace('/')} />
          <Button label="Get inspired" variant="secondary" onPress={() => router.replace('/discover/trips')} />
          <Button label="My trips" variant="secondary" onPress={() => router.replace('/trips')} />
          <Button label="Search cities" variant="secondary" onPress={() => router.replace('/world')} />
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: Spacing.three, paddingVertical: 72 },
  emoji: { fontSize: 48, lineHeight: 56 },
  centre: { textAlign: 'center', maxWidth: 480 },
  buttons: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two, justifyContent: 'center', marginTop: Spacing.two },
});
