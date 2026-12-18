import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Chip, Field, Row } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { STATUS_PROGRAMS, statusAt, statusProgram } from '@/lib/airline-status';

import { LineIcon } from './line-icon';

const num = (s: string) => Math.max(0, Number(s.replace(/[^\d]/g, '')) || 0);
const fmt = (n: number) => n.toLocaleString('en-US');

/** "Where does that get me?": pick an airline, type what you've earned this year, see the tier and what's next (airline-status.ts). */
export function StatusCheck() {
  const theme = useTheme();
  const [id, setId] = useState('delta');
  const [have, setHave] = useState('');
  const p = statusProgram(id);
  const n = num(have);
  const { reached, next, short } = statusAt(p, n);
  return (
    <View style={[styles.box, { borderColor: theme.backgroundSelected }]}>
      <ThemedText type="smallBold">Where does my year get me?</ThemedText>
      <Row style={styles.chips}>
        {STATUS_PROGRAMS.map((s) => (
          <Chip key={s.id} label={s.airline} selected={id === s.id} onPress={() => setId(s.id)} />
        ))}
      </Row>
      <Field width={220} label={`Your ${p.unit} this year`} value={have} onChangeText={setHave} keyboardType="number-pad" maxLength={9} placeholder="0" />
      <View style={[styles.answer, { backgroundColor: theme.backgroundElement }]}>
        <Row style={{ gap: Spacing.two, alignItems: 'center' }}>
          <LineIcon name={reached ? 'check' : 'info'} color={reached ? Accent : theme.textSecondary} size={18} />
          <ThemedText type="smallBold" style={{ flexShrink: 1 }}>
            {reached ? reached.name : 'No status yet'}
          </ThemedText>
        </Row>
        {reached ? (
          <ThemedText type="small">
            {reached.bags} free checked {reached.bags === 1 ? 'bag' : 'bags'} · {reached.upgrades} · {reached.alliance}
            {reached.lounges !== 'None' ? ` · ${reached.lounges}` : ''}
          </ThemedText>
        ) : null}
        {next ? (
          <ThemedText type="small" themeColor="textSecondary">
            {fmt(short)} more {p.unit} to {next.name} ({next.needs}): {next.bags} free {next.bags === 1 ? 'bag' : 'bags'} · {next.upgrades}.
          </ThemedText>
        ) : (
          <ThemedText type="small" themeColor="textSecondary">
            That’s the top published tier.
          </ThemedText>
        )}
      </View>
      <ThemedText type="small" themeColor="textSecondary">
        {p.earn} Counted {p.year}.
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderWidth: StyleSheet.hairlineWidth, borderRadius: 14, padding: Spacing.four, gap: Spacing.three },
  chips: { gap: Spacing.two, flexWrap: 'wrap' },
  answer: { borderRadius: 10, padding: Spacing.three, gap: Spacing.two },
});
