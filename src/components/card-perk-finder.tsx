import { Link } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Chip, Row } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { cardGuideHref, CARD_GUIDES, feeDollars } from '@/lib/card-guides';
import { cardTitle, PERK_KINDS, perkText, type PerkKind } from '@/lib/card-perks';

const FEES = [
  { max: 100, label: 'Up to $100' },
  { max: 400, label: 'Up to $400' },
  { max: 10000, label: 'Any fee' },
];

/** "Which cards give me…": pick the perks you want and a fee ceiling, see the cards that have all of them (card-perks.ts). */
export function CardPerkFinder() {
  const theme = useTheme();
  const [want, setWant] = useState<PerkKind[]>(['lounges']);
  const [max, setMax] = useState(10000);
  const toggle = (k: PerkKind) => setWant((w) => (w.includes(k) ? w.filter((x) => x !== k) : [...w, k]));
  const cards = CARD_GUIDES.filter((g) => feeDollars(g) <= max && want.every((k) => perkText(g, k))).sort((a, b) => feeDollars(a) - feeDollars(b));
  return (
    <View style={[styles.box, { borderColor: theme.backgroundSelected }]}>
      <ThemedText type="smallBold">Which cards give me…</ThemedText>
      <Row style={styles.chips}>
        {PERK_KINDS.map((k) => (
          <Chip key={k.id} label={k.label} selected={want.includes(k.id)} onPress={() => toggle(k.id)} />
        ))}
      </Row>
      <Row style={styles.chips}>
        {FEES.map((f) => (
          <Chip key={f.max} label={f.label} selected={max === f.max} onPress={() => setMax(f.max)} />
        ))}
      </Row>
      {cards.length === 0 ? (
        <ThemedText type="small" themeColor="textSecondary">
          No card we cover has all of those under that fee. Try a higher fee or fewer perks.
        </ThemedText>
      ) : (
        cards.map((g) => (
          <Link key={g.id} href={cardGuideHref(g.id)} asChild>
            <Pressable style={StyleSheet.flatten([styles.line, { borderTopColor: theme.backgroundSelected }])}>
              <Row style={{ justifyContent: 'space-between', gap: Spacing.two }}>
                <ThemedText type="smallBold" style={{ flexShrink: 1 }}>
                  {cardTitle(g)}
                </ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  {feeDollars(g) === 0 ? 'No fee' : `$${feeDollars(g)}/yr`}
                </ThemedText>
              </Row>
              {want.map((k) => (
                <ThemedText key={k} type="small" themeColor="textSecondary">
                  {perkText(g, k)}
                </ThemedText>
              ))}
            </Pressable>
          </Link>
        ))
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderWidth: StyleSheet.hairlineWidth, borderRadius: 14, padding: Spacing.four, gap: Spacing.three },
  chips: { gap: Spacing.two, flexWrap: 'wrap' },
  line: { borderTopWidth: StyleSheet.hairlineWidth, paddingTop: Spacing.two, gap: 2 },
});
