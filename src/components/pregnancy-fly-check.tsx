import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Chip, ChipRow, Field, Row } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { PREGNANCY_RULES, pregnancyVerdict } from '@/lib/pregnancy-rules';

const MARK = { ok: '✅', paper: '📄', advise: '⚠️', no: '⛔' } as const;

/**
 * "Can I fly pregnant?": weeks pregnant on the day of the last flight, one baby or more → what each airline we
 * read says. Rules: pregnancy-rules.ts.
 */
export function PregnancyFlyCheck() {
  const theme = useTheme();
  const [weeks, setWeeks] = useState('30');
  const [multiple, setMultiple] = useState(false);
  const week = Math.round(Number(weeks.replace(/[^\d]/g, '')));
  const valid = week > 0 && week < 43;
  return (
    <View style={[styles.box, { borderColor: theme.backgroundSelected }]}>
      <ThemedText type="smallBold">Can I fly pregnant? Airline by airline</ThemedText>
      <Row>
        <Field width={210} label="Weeks on the flight home" value={weeks} onChangeText={setWeeks} keyboardType="number-pad" maxLength={2} />
      </Row>
      <ChipRow>
        <Chip label="One baby" selected={!multiple} onPress={() => setMultiple(false)} />
        <Chip label="Twins or more" selected={multiple} onPress={() => setMultiple(true)} />
      </ChipRow>
      {valid ? (
        <View style={[styles.list, { borderTopColor: theme.backgroundSelected }]}>
          {PREGNANCY_RULES.map((r) => {
            const v = pregnancyVerdict(r, week, multiple);
            return (
              <View key={r.code} style={styles.item}>
                <ThemedText type="smallBold">{`${MARK[v.level]} ${r.name}`}</ThemedText>
                <ThemedText type="small">{v.text}</ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  {r.summary}
                </ThemedText>
              </View>
            );
          })}
        </View>
      ) : (
        <ThemedText type="small" themeColor="textSecondary">
          Type how many weeks pregnant you’ll be on your last flight home.
        </ThemedText>
      )}
      <ThemedText type="small" themeColor="textSecondary">
        Count the week of your return flight, not the outbound. Rules read on each airline’s own page in December 2026; a complicated pregnancy may need more forms. Ask your doctor or midwife first.
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderWidth: StyleSheet.hairlineWidth, borderRadius: 14, padding: Spacing.four, gap: Spacing.three },
  list: { borderTopWidth: StyleSheet.hairlineWidth, paddingTop: Spacing.three, gap: Spacing.three },
  item: { gap: 2 },
});
