import { Link, type Href } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { Spacing } from '@/constants/theme';

import { ThemedText } from './themed-text';

/** Pulls a detail page's cover up toward the top of the page (the back link now lives on the photo). */
export const heroUp = { marginTop: -Spacing.two } as const;

/**
 * The strip across the top of a detail page's cover photo: small "← back" pills on the left
 * (`links`) and admin buttons on the right (`children`). Put it inside the photo's wrapper View.
 */
export function HeroTop({ links, children }: { links: { label: string; href: Href }[]; children?: React.ReactNode }) {
  return (
    <View style={styles.bar} pointerEvents="box-none">
      <View style={styles.links} pointerEvents="box-none">
        {links.map((l) => (
          <Link key={l.label} href={l.href} asChild>
            <Pressable accessibilityRole="link" style={styles.pill}>
              <ThemedText type="small" style={styles.label} numberOfLines={1}>
                {l.label}
              </ThemedText>
            </Pressable>
          </Link>
        ))}
      </View>
      {children ? <View style={styles.right}>{children}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { position: 'absolute', top: 0, left: 0, right: 0, padding: Spacing.three, flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: Spacing.two },
  links: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two, flexShrink: 1 },
  right: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two, justifyContent: 'flex-end', flexShrink: 1 },
  pill: { backgroundColor: 'rgba(0,0,0,0.38)', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 5 },
  label: { color: '#ffffff', fontWeight: '600' },
});
