import { Link } from 'expo-router';
import { Linking, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Accent, AccentTint, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { shortDate } from '@/lib/card-offers';
import { partnerOf } from '@/lib/rewards';
import { BANK_SHORT } from '@/lib/rewards-overviews';
import { daysLeft, type TransferBonus } from '@/lib/transfer-bonuses';

/** A live transfer bonus: +40%, bank → partner, days left, our note. Rewards → Bonuses, the Rewards home and Home. */
export function BonusCard({ b }: { b: TransferBonus }) {
  const theme = useTheme();
  const left = daysLeft(b);
  const p = partnerOf(b.to);
  return (
    <View style={[styles.card, { borderColor: theme.backgroundSelected }]}>
      <View style={[styles.badge, { backgroundColor: AccentTint }]}>
        <ThemedText type="smallBold" style={{ color: Accent, fontSize: 22 }}>
          +{b.bonus}%
        </ThemedText>
      </View>
      <ThemedText type="smallBold" style={{ fontSize: 17 }}>
        {BANK_SHORT[b.from]} → {p.name}
      </ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        Ends {shortDate(b.ends)} · {left === 0 ? 'last day' : `${left} day${left === 1 ? '' : 's'} left`}
        {b.usual ? ` · usually ${b.usual}` : ''}
      </ThemedText>
      {b.note ? <ThemedText type="small">{b.note}</ThemedText> : null}
      {b.sources?.length ? (
        <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
          Seen on{' '}
          {b.sources.map((s, i) => (
            <ThemedText key={s.url} type="small" style={{ fontSize: 12, color: Accent }} onPress={() => Linking.openURL(s.url)} accessibilityRole="link">
              {s.label.split(':')[0]}
              {i < (b.sources?.length ?? 0) - 1 ? ', ' : ''}
            </ThemedText>
          ))}
        </ThemedText>
      ) : null}
      {p.href ? (
        <Link href={p.href as never}>
          <ThemedText type="small" style={{ color: Accent }}>
            What {p.name} is good for →
          </ThemedText>
        </Link>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: 16, padding: Spacing.three, gap: Spacing.one, height: '100%' },
  badge: { alignSelf: 'flex-start', borderRadius: 10, paddingHorizontal: Spacing.three, paddingVertical: Spacing.one, marginBottom: Spacing.one },
});
