import { Link, type Href } from 'expo-router';
import { Fragment } from 'react';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { LEGAL_DRAFT, LEGAL_UPDATED } from '@/lib/legal-docs';

/** Text with [[label|/path]] turned into links on the site. */
export function LegalText({ text, type = 'default', secondary }: { text: string; type?: 'default' | 'small'; secondary?: boolean }) {
  const parts = text.split(/(\[\[[^\]|]+\|[^\]]+\]\])/g);
  return (
    <ThemedText type={type} themeColor={secondary ? 'textSecondary' : undefined} style={styles.text}>
      {parts.map((p, i) => {
        const m = /^\[\[([^\]|]+)\|([^\]]+)\]\]$/.exec(p);
        if (!m) return <Fragment key={i}>{p}</Fragment>;
        return (
          <Link key={i} href={m[2] as Href} style={{ color: Accent, textDecorationLine: 'underline' }}>
            {m[1]}
          </Link>
        );
      })}
    </ThemedText>
  );
}

/** A paragraph, or a bullet when it starts with "• ". */
export function LegalParagraph({ text }: { text: string }) {
  if (!text.startsWith('• ')) return <LegalText text={text} />;
  return (
    <View style={styles.bullet}>
      <ThemedText style={styles.dot}>•</ThemedText>
      <View style={{ flex: 1 }}>
        <LegalText text={text.slice(2)} />
      </View>
    </View>
  );
}

/** The "draft, not yet reviewed" banner shown while LEGAL_DRAFT is on. */
export function DraftBanner() {
  const theme = useTheme();
  if (!LEGAL_DRAFT) return null;
  return (
    <View style={[styles.draft, { borderColor: '#E0A100', backgroundColor: theme.backgroundElement }]}>
      <ThemedText type="smallBold">Draft, not yet reviewed by a lawyer</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        This is a working draft written for getmethere before launch. It may change before it takes effect.
      </ThemedText>
    </View>
  );
}

export function UpdatedLine() {
  const d = new Date(`${LEGAL_UPDATED}T12:00:00Z`);
  const label = d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });
  return (
    <ThemedText type="small" themeColor="textSecondary">
      Last updated {label}
    </ThemedText>
  );
}

const styles = StyleSheet.create({
  text: { lineHeight: 24 },
  bullet: { flexDirection: 'row', gap: Spacing.two, paddingLeft: Spacing.two },
  dot: { lineHeight: 24 },
  draft: { borderWidth: 1, borderLeftWidth: 4, borderRadius: 10, padding: Spacing.three, gap: Spacing.one },
});
