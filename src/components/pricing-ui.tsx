import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { InfoHint } from './info-hint';
import { ThemedText } from './themed-text';

/** Pieces shared by the pricing pages (/pricing for travellers, /business for places). */

/** Accent at low opacity: a soft tint that works in light and dark mode. */
export const tint = (alpha: string) => `${Accent}${alpha}`;

export function Eyebrow({ label }: { label: string }) {
  return (
    <View style={[styles.eyebrow, { backgroundColor: tint('1A') }]}>
      <ThemedText type="smallBold" style={{ color: Accent }}>
        {label}
      </ThemedText>
    </View>
  );
}

/** `eyebrow` is a quiet line above the title (e.g. which plan it comes with), instead of a green tag. */
export function Highlight({ icon, title, text, tag, eyebrow, basis }: { icon: string; title: string; text: string; tag?: string; eyebrow?: string; basis?: number }) {
  const theme = useTheme();
  return (
    <View style={[styles.highlight, { backgroundColor: theme.backgroundElement }, basis ? { flexBasis: basis } : null]}>
      <View style={[styles.iconBubble, { backgroundColor: tint('1F') }]}>
        <ThemedText style={{ fontSize: 22, lineHeight: 28 }}>{icon}</ThemedText>
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        {eyebrow ? (
          <ThemedText type="smallBold" themeColor="textSecondary" style={{ fontSize: 12, lineHeight: 16, letterSpacing: 0.6, textTransform: 'uppercase' }}>
            {eyebrow}
          </ThemedText>
        ) : null}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.two, flexWrap: 'wrap' }}>
          <ThemedText type="smallBold" style={{ fontSize: 16 }}>
            {title}
          </ThemedText>
          {tag ? <Tag label={tag} /> : null}
        </View>
        <ThemedText type="small" themeColor="textSecondary">
          {text}
        </ThemedText>
      </View>
    </View>
  );
}

export function Tag({ label, solid }: { label: string; solid?: boolean }) {
  return (
    <View style={[styles.tag, { backgroundColor: solid ? Accent : tint('1F') }]}>
      <ThemedText type="smallBold" style={{ color: solid ? '#fff' : Accent, fontSize: 12, lineHeight: 16 }}>
        {label}
      </ThemedText>
    </View>
  );
}

/** One line on a plan card, with an ⓘ after it when it needs explaining. */
export function Check({ text, strong, hint }: { text: string; strong?: boolean; hint?: string }) {
  return (
    <View style={styles.checkRow}>
      <View style={[styles.checkDot, { backgroundColor: tint('24') }]}>
        <ThemedText style={{ color: Accent, fontSize: 11, lineHeight: 14, fontWeight: '800' }}>✓</ThemedText>
      </View>
      <View style={{ flex: 1, flexDirection: 'row', alignItems: 'flex-start', gap: 4 }}>
        <ThemedText type={strong ? 'smallBold' : 'small'} style={{ flexShrink: 1 }}>
          {text}
        </ThemedText>
        {hint ? <InfoHint label={hint} /> : null}
      </View>
    </View>
  );
}

export function SectionHead({ title, lead }: { title: string; lead?: string }) {
  return (
    <View style={{ gap: Spacing.one }}>
      <ThemedText type="subtitle" style={{ fontSize: 26, lineHeight: 34 }}>
        {title}
      </ThemedText>
      {lead ? (
        <ThemedText themeColor="textSecondary" style={{ maxWidth: 760 }}>
          {lead}
        </ThemedText>
      ) : null}
    </View>
  );
}

export function Faq({ q, a }: { q: string; a: string }) {
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ expanded: open }}
      onPress={() => setOpen(!open)}
      style={[styles.faqItem, { borderColor: theme.backgroundSelected }]}>
      <View style={styles.faqTop}>
        <ThemedText type="smallBold" style={{ fontSize: 16, flex: 1 }}>
          {q}
        </ThemedText>
        <ThemedText themeColor="textSecondary" style={{ fontSize: 20 }}>
          {open ? '–' : '+'}
        </ThemedText>
      </View>
      {open && <ThemedText themeColor="textSecondary">{a}</ThemedText>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  eyebrow: { paddingHorizontal: Spacing.three, paddingVertical: 4, borderRadius: 999, alignSelf: 'flex-start' },
  highlight: { flexGrow: 1, flexBasis: 280, flexDirection: 'row', gap: Spacing.three, padding: Spacing.three, borderRadius: Spacing.three, alignItems: 'flex-start' },
  iconBubble: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  tag: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999, alignSelf: 'center' },
  checkRow: { flexDirection: 'row', gap: Spacing.two, alignItems: 'flex-start' },
  checkDot: { width: 18, height: 18, borderRadius: 9, alignItems: 'center', justifyContent: 'center', marginTop: 1 },
  faqItem: { borderBottomWidth: 1, paddingVertical: Spacing.three, gap: Spacing.two },
  faqTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.two, minHeight: 26 },
});
