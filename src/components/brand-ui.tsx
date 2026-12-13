import { Link, type Href } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Accent, AccentTint, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/** A quiet rounded link, for hubs, routes and brand names. */
export function LinkPill({ href, label, accent }: { href: Href; label: string; accent?: boolean }) {
  const theme = useTheme();
  return (
    <Link href={href} asChild>
      {/* Link asChild on web needs flat styles, not an array. */}
      <Pressable style={StyleSheet.flatten([styles.pill, { borderColor: accent ? Accent : theme.backgroundSelected }])}>
        <ThemedText type="small" style={accent ? { color: Accent, fontWeight: '700' } : undefined} numberOfLines={1}>
          {label}
        </ThemedText>
      </Pressable>
    </Link>
  );
}

/** The same pill without a link, for things that have no page. */
export function PlainPill({ label }: { label: string }) {
  return (
    <View style={[styles.pill, { borderColor: 'transparent' }]}>
      <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
        {label}
      </ThemedText>
    </View>
  );
}

export function PillRow({ children }: { children: React.ReactNode }) {
  return <View style={styles.row}>{children}</View>;
}

/**
 * The loyalty box: the program's name, then a line about the reader (their status, or how status
 * elsewhere counts here), and a quiet link to the wallet.
 */
export function LoyaltyBox({ title, lines, walletLabel }: { title: string; lines: string[]; walletLabel?: string }) {
  return (
    <View style={[styles.box, { backgroundColor: AccentTint }]}>
      <ThemedText type="smallBold" style={{ color: '#0B3B35' }}>
        {title}
      </ThemedText>
      {lines.map((l) => (
        <ThemedText key={l} type="small" style={{ color: '#0B3B35' }}>
          {l}
        </ThemedText>
      ))}
      {walletLabel ? (
        <Link href="/wallet">
          <ThemedText type="smallBold" style={{ color: '#0B3B35', textDecorationLine: 'underline' }}>
            {walletLabel}
          </ThemedText>
        </Link>
      ) : null}
    </View>
  );
}

export const brandStyles = StyleSheet.create({
  hero: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: Spacing.four, borderRadius: 20, padding: Spacing.four },
  name: { fontSize: 30, lineHeight: 36 },
  summary: { fontSize: 17, lineHeight: 26, maxWidth: 760 },
});

const styles = StyleSheet.create({
  pill: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 7, maxWidth: '100%' },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  box: { borderRadius: 14, padding: Spacing.three, gap: 4, maxWidth: 760 },
});

/** A row of small accent links, e.g. "About Delta →  All airlines →". */
export function QuietLinks({ links }: { links: { href: Href; label: string }[] }) {
  return (
    <View style={[styles.row, { gap: Spacing.three }]}>
      {links.map((l) => (
        <Link key={l.label} href={l.href}>
          <ThemedText type="small" style={{ color: Accent }}>
            {l.label} →
          </ThemedText>
        </Link>
      ))}
    </View>
  );
}
