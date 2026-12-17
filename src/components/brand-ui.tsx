import { Image } from '@/components/image';
import { Link, type Href } from 'expo-router';
import { useState } from 'react';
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
export function LoyaltyBox({ title, lines, walletLabel, guide }: { title: string; lines: string[]; walletLabel?: string; guide?: { href: Href; label: string } }) {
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
      {walletLabel || guide ? (
        <View style={[styles.row, { gap: Spacing.three }]}>
          {guide ? (
            <Link href={guide.href}>
              <ThemedText type="smallBold" style={{ color: '#0B3B35', textDecorationLine: 'underline' }}>
                {guide.label}
              </ThemedText>
            </Link>
          ) : null}
          {walletLabel ? (
            <Link href="/settings/wallet">
              <ThemedText type="smallBold" style={{ color: '#0B3B35', textDecorationLine: 'underline' }}>
                {walletLabel}
              </ThemedText>
            </Link>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

export const brandStyles = StyleSheet.create({
  hero: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: Spacing.four, borderRadius: 20, padding: Spacing.four },
  name: { fontSize: 30, lineHeight: 36 },
  summary: { fontSize: 17, lineHeight: 26 },
});

const styles = StyleSheet.create({
  pill: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 7, maxWidth: '100%' },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  plate: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  box: { borderRadius: 14, padding: Spacing.three, gap: 4 },
});

/** A row of small accent links, e.g. "About Delta →  All airlines →". */
export function QuietLinks({ links }: { links: { href: Href; label: string }[] }) {
  // Nothing to link: draw nothing, so the page's gap doesn't double under the filters.
  if (!links.length) return null;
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

/**
 * A brand's logo on a white plate, so square icons and wide wordmarks sit evenly. Falls back to a
 * quiet wordmark (wide plates) or monogram in the brand's colour when there's no logo or it fails to load.
 */
export function BrandLogo({ uri, name, color = '#3A3F47', width, height }: { uri?: string; name: string; color?: string; width: number; height: number }) {
  const theme = useTheme();
  const [failed, setFailed] = useState(false);
  const plate = { width, height, borderRadius: Math.min(16, height * 0.22) };
  if (uri && !failed) {
    return (
      <View style={[styles.plate, plate, { backgroundColor: '#FFFFFF' }]}>
        <Image source={{ uri }} style={{ width: width - height * 0.3, height: height * 0.7 }} contentFit="contain" onError={() => setFailed(true)} accessibilityLabel={`${name} logo`} />
      </View>
    );
  }
  // On a wide plate, the name itself as a quiet wordmark in the brand's colour reads better than initials.
  if (width >= 110 && width > height * 1.4) {
    const words = name.replace(/^the\s+/i, '').toUpperCase();
    // Sized so the longest word fits on one line (about 0.8em a capital, with the letter spacing).
    const longest = Math.max(...words.split(/\s+/).map((w) => w.length));
    const size = Math.max(8, Math.min(height * 0.2, (width - 20) / (longest * 0.85 + 1)));
    return (
      <View style={[styles.plate, plate, { backgroundColor: '#FFFFFF', paddingHorizontal: 8 }]}>
        <ThemedText numberOfLines={3} style={{ color, fontWeight: '600', fontSize: size, lineHeight: size * 1.2, letterSpacing: 1.5, textAlign: 'center' }}>
          {words}
        </ThemedText>
      </View>
    );
  }
  const letters = name
    .replace(/^the\s+/i, '')
    .split(/[\s-]+/)
    .filter((w) => /^[A-Za-z0-9]/.test(w))
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('');
  return (
    // A quiet monogram: the brand's colour on the page's tile colour, so it doesn't shout beside real logos.
    <View style={[styles.plate, plate, { backgroundColor: theme.backgroundElement }]}>
      <ThemedText style={{ color, fontWeight: '700', fontSize: height * 0.3, letterSpacing: 1 }}>{letters}</ThemedText>
    </View>
  );
}
