import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Chip, Row } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { pickTtp, ttpProgram, type TtpAnswers } from '@/lib/trusted-travel';

import { LineIcon } from './line-icon';

const BORDERS: { id: TtpAnswers['border']; label: string }[] = [
  { id: 'none', label: 'No' },
  { id: 'canada', label: 'Canada' },
  { id: 'mexico', label: 'Mexico' },
];

/** "Which fast-lane program should I get?": three questions, one pick (trusted-travel.ts pickTtp). */
export function TrustedPick() {
  const theme = useTheme();
  const [a, setA] = useState<TtpAnswers>({ abroad: true, border: 'none', card: false });
  const pick = pickTtp(a);
  const p = ttpProgram(pick.id);
  return (
    <View style={[styles.box, { borderColor: theme.backgroundSelected }]}>
      <ThemedText type="smallBold">Which one should I get?</ThemedText>
      <View style={styles.q}>
        <ThemedText type="small" themeColor="textSecondary">
          Do you fly abroad?
        </ThemedText>
        <Row style={styles.chips}>
          <Chip label="Yes, at least now and then" selected={a.abroad} onPress={() => setA({ ...a, abroad: true })} />
          <Chip label="Never" selected={!a.abroad} onPress={() => setA({ ...a, abroad: false })} />
        </Row>
      </View>
      <View style={styles.q}>
        <ThemedText type="small" themeColor="textSecondary">
          Do you cross a land border often?
        </ThemedText>
        <Row style={styles.chips}>
          {BORDERS.map((b) => (
            <Chip key={b.id} label={b.label} selected={a.border === b.id} onPress={() => setA({ ...a, border: b.id })} />
          ))}
        </Row>
      </View>
      <View style={styles.q}>
        <ThemedText type="small" themeColor="textSecondary">
          Does a card of yours pay the Global Entry or PreCheck fee?
        </ThemedText>
        <Row style={styles.chips}>
          <Chip label="Yes" selected={a.card} onPress={() => setA({ ...a, card: true })} />
          <Chip label="No" selected={!a.card} onPress={() => setA({ ...a, card: false })} />
        </Row>
      </View>
      <View style={[styles.answer, { backgroundColor: theme.backgroundElement }]}>
        <Row style={{ gap: Spacing.two, alignItems: 'center' }}>
          <LineIcon name="check" color={Accent} size={18} />
          <ThemedText type="smallBold" style={{ flexShrink: 1 }}>
            {p.name}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary" style={{ marginLeft: 'auto' }}>
            {pick.cost}
          </ThemedText>
        </Row>
        <ThemedText type="small">{pick.why}</ThemedText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderWidth: StyleSheet.hairlineWidth, borderRadius: 14, padding: Spacing.four, gap: Spacing.three },
  q: { gap: Spacing.one },
  chips: { gap: Spacing.two, flexWrap: 'wrap' },
  answer: { borderRadius: 10, padding: Spacing.three, gap: Spacing.two },
});
