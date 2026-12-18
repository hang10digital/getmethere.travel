import { Link, type Href } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';

import { ThemedText } from './themed-text';

/**
 * One tab in a section's second row (Flights → Deals · Search · Points...), shared by every row so they look and
 * behave alike. The picked tab is bold with a green line under it; on desktop, the word turns green while the mouse
 * rests on it (Mark, 2026-12-18), so you can see what you're about to click.
 */
export function SubTab({ tab, on }: { tab: { value: string; label: string; href: Href }; on: boolean }) {
  const [hover, setHover] = useState(false);
  return (
    <Link href={tab.href} asChild>
      <Pressable
        accessibilityRole="tab"
        accessibilityState={{ selected: on }}
        onHoverIn={() => setHover(true)}
        onHoverOut={() => setHover(false)}
        style={StyleSheet.flatten([styles.tab, on ? styles.on : undefined])}>
        <ThemedText type={on ? 'smallBold' : 'small'} themeColor={on ? 'text' : 'textSecondary'} style={hover ? { color: Accent } : undefined}>
          {tab.label}
        </ThemedText>
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  tab: { paddingTop: Spacing.one, paddingBottom: Spacing.two, marginBottom: -1, borderBottomWidth: 2, borderBottomColor: 'transparent' },
  on: { borderBottomColor: Accent },
});
