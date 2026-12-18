import { Link, type Href } from 'expo-router';
import { Platform, Pressable, StyleSheet, useWindowDimensions, View, type StyleProp, type ViewStyle } from 'react-native';

import { Spacing } from '@/constants/theme';
import { useBack } from '@/lib/nav-trail';

import { ThemedText } from './themed-text';

/** Pulls a detail page's cover up toward the top of the page (the back link now lives on the photo). */
export const heroUp = { marginTop: -Spacing.two } as const;

/**
 * The strip across the top of a detail page's cover photo: a back button on the left and admin buttons
 * on the right (`children`). The first of `links` is the page's logical parent ("← San Diego"); when the
 * visitor came from somewhere else inside the app (a trip, a search, a list) the button says that instead
 * and goes back there. Any further `links` stay as extra shortcuts. `title` names this page for the next
 * page's back button. Put it inside the photo's wrapper View.
 */
export function HeroTop({ links, title, children }: { links: { label: string; href: Href }[]; title?: string; children?: React.ReactNode }) {
  const parent = links[0];
  const back = useBack(parent, { title });
  const rest = links.slice(1);
  // On phones the photo credit sits in the top right corner, so the back button keeps to the left ~40%.
  const phone = useWindowDimensions().width < 640;
  return (
    <View style={styles.bar} pointerEvents="box-none">
      <View style={[styles.links, { maxWidth: phone ? '40%' : '60%' }]} pointerEvents="box-none">
        {back.label ? (
          <Pressable accessibilityRole="link" accessibilityLabel={`Back to ${back.label}`} style={[styles.pill, styles.pillFit]} onPress={back.go}>
            <ThemedText type="small" style={styles.label} numberOfLines={1}>
              ← {back.label}
            </ThemedText>
          </Pressable>
        ) : null}
        {rest.map((l) => (
          <Pill key={l.label} label={l.label} href={l.href} />
        ))}
      </View>
      {children ? <View style={styles.right}>{children}</View> : null}
    </View>
  );
}

/**
 * The quiet "← Back" line every page without a cover photo uses: says where the visitor came from inside
 * the app and goes back there, or falls back to the page's logical parent. `title` names this page for
 * the next page's back link.
 */
export function BackLink({ parent, same = [], title, style }: { parent: { label: string; href: Href }; same?: string[]; title?: string; style?: StyleProp<ViewStyle> }) {
  const back = useBack(parent, { same, title });
  return (
    <Pressable accessibilityRole="link" accessibilityLabel={`Back to ${back.label}`} hitSlop={8} style={[{ alignSelf: 'flex-start', maxWidth: '70%', marginBottom: -10 }, style]} onPress={back.go}>
      <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
        ← {back.label}
      </ThemedText>
    </Pressable>
  );
}

function Pill({ label, href }: { label: string; href: Href }) {
  return (
    <Link href={href} asChild>
      <Pressable accessibilityRole="link" style={styles.pill}>
        <ThemedText type="small" style={styles.label} numberOfLines={1}>
          {label}
        </ThemedText>
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  bar: { position: 'absolute', top: 0, left: 0, right: 0, padding: Spacing.three, flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: Spacing.two },
  links: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two, flexShrink: 1 },
  right: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two, justifyContent: 'flex-end', flexShrink: 1 },
  // Quiet: a small see-through pill that reads on any photo without covering it (blur on the web).
  pill: {
    backgroundColor: 'rgba(0,0,0,0.32)',
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 3,
    ...(Platform.OS === 'web' ? ({ backdropFilter: 'blur(6px)', WebkitBackdropFilter: 'blur(6px)' } as object) : null),
  },
  pillFit: { flexShrink: 1, maxWidth: '100%' },
  label: { color: '#ffffff', fontWeight: '600', fontSize: 12, lineHeight: 16 },
});
