import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Chip, ChipRow } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { NOTICE_RULES, type NoticeRule } from '@/lib/accessible-travel';

import { LineIcon } from './line-icon';

const WHERE: NoticeRule['where'][] = ['US flights', 'EU'];

/**
 * "How far ahead do I need to ask?": where you travel and what you need → the notice each rule allows, and the
 * earliest of them. Rules: accessible-travel.ts.
 */
export function AccessNoticeCheck() {
  const theme = useTheme();
  const [where, setWhere] = useState<NoticeRule['where']>('US flights');
  const [picked, setPicked] = useState<string[]>(['us-help']);
  const rules = NOTICE_RULES.filter((r) => r.where === where);
  const chosen = rules.filter((r) => picked.includes(r.id));
  const most = Math.max(0, ...chosen.map((r) => r.hours));
  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  return (
    <View style={[styles.box, { borderColor: theme.backgroundSelected }]}>
      <ThemedText type="smallBold">How far ahead do I need to ask?</ThemedText>
      <ChipRow>
        {WHERE.map((w) => (
          <Chip
            key={w}
            label={w === 'EU' ? 'Europe (EU)' : w}
            selected={where === w}
            onPress={() => {
              setWhere(w);
              setPicked([w === 'EU' ? 'eu-air' : 'us-help']);
            }}
          />
        ))}
      </ChipRow>
      <ChipRow>
        {rules.map((r) => (
          <Chip key={r.id} label={r.label} selected={picked.includes(r.id)} onPress={() => toggle(r.id)} />
        ))}
      </ChipRow>
      {chosen.length ? (
        <ThemedText type="smallBold">{most ? `Ask at least ${most} hours before you travel.` : 'No notice can be required, but ask when you book.'}</ThemedText>
      ) : null}
      {chosen.map((r) => (
        <View key={r.id} style={[styles.line, { borderTopColor: theme.backgroundSelected }]}>
          <LineIcon name="clock" color={theme.textSecondary} size={18} />
          <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
            <ThemedText type="smallBold">{`${r.label}: ${r.hours ? `${r.hours} hours` : 'no notice'}`}</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {r.text}
            </ThemedText>
          </View>
        </View>
      ))}
      <ThemedText type="small" themeColor="textSecondary">
        If you miss a notice time, US airlines must still help if they reasonably can without delaying the flight.
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderWidth: StyleSheet.hairlineWidth, borderRadius: 14, padding: Spacing.four, gap: Spacing.three },
  line: { flexDirection: 'row', gap: Spacing.two, alignItems: 'flex-start', borderTopWidth: StyleSheet.hairlineWidth, paddingTop: Spacing.two },
});
