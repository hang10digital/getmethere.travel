import { useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Chip, Row } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { pickTtp, ttpProgram, type TtpAnswers } from '@/lib/trusted-travel';

import { CheckBox } from './tool-frame';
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
  const [width, setWidth] = useState(0);
  const pick = pickTtp(a);
  const p = ttpProgram(pick.id);
  // Questions and answer side by side once there is room, so the answer changes right beside the chips.
  const side = width >= 720;
  return (
    <CheckBox title="Which one should I get?">
      <View style={[styles.layout, side && styles.layoutSide]} onLayout={(e) => setWidth(Math.round(e.nativeEvent.layout.width))}>
        <View style={[styles.questions, side && { flex: 1, minWidth: 0 }]}>
          <Question n={1} text="Do you fly abroad?">
            <Chip label="Yes, at least now and then" selected={a.abroad} onPress={() => setA({ ...a, abroad: true })} />
            <Chip label="Never" selected={!a.abroad} onPress={() => setA({ ...a, abroad: false })} />
          </Question>
          <Question n={2} text="Do you cross a land border often?">
            {BORDERS.map((b) => (
              <Chip key={b.id} label={b.label} selected={a.border === b.id} onPress={() => setA({ ...a, border: b.id })} />
            ))}
          </Question>
          <Question n={3} text="Does a card of yours pay the Global Entry or PreCheck fee?">
            <Chip label="Yes" selected={a.card} onPress={() => setA({ ...a, card: true })} />
            <Chip label="No" selected={!a.card} onPress={() => setA({ ...a, card: false })} />
          </Question>
        </View>
        <View style={[styles.answer, { borderColor: Accent + '55', backgroundColor: Accent + '14' }, side && { width: 360 }]}>
          <ThemedText type="smallBold" style={{ color: Accent, letterSpacing: 0.6, fontSize: 12 }}>
            YOUR PICK
          </ThemedText>
          <View style={{ gap: 2 }}>
            <ThemedText style={{ fontSize: 26, lineHeight: 32, fontWeight: '800' }}>{p.name}</ThemedText>
            <ThemedText type="smallBold" style={{ fontSize: 16 }}>
              {pick.cost}
            </ThemedText>
          </View>
          <ThemedText type="small">{pick.why}</ThemedText>
          <View style={[styles.facts, { borderTopColor: theme.backgroundSelected }]}>
            <Fact label="Skips" text={p.skips} />
            <Fact label="Lasts" text={p.lasts} />
            <Row style={{ gap: Spacing.two, alignItems: 'center' }}>
              <LineIcon name={p.precheck ? 'check' : 'x'} color={p.precheck ? Accent : theme.textSecondary} size={16} />
              <ThemedText type="small">{p.precheck ? 'PreCheck included' : 'No PreCheck included'}</ThemedText>
            </Row>
          </View>
        </View>
      </View>
    </CheckBox>
  );
}

function Question({ n, text, children }: { n: number; text: string; children: ReactNode }) {
  const theme = useTheme();
  return (
    <Row style={{ gap: Spacing.three, alignItems: 'flex-start' }}>
      <View style={[styles.num, { backgroundColor: theme.backgroundElement }]}>
        <ThemedText type="smallBold">{n}</ThemedText>
      </View>
      <View style={{ flex: 1, minWidth: 0, gap: Spacing.two }}>
        <ThemedText type="smallBold" style={{ fontSize: 15, lineHeight: 26 }}>
          {text}
        </ThemedText>
        <Row style={styles.chips}>{children}</Row>
      </View>
    </Row>
  );
}

function Fact({ label, text }: { label: string; text: string }) {
  return (
    <View style={{ gap: 2 }}>
      <ThemedText type="small" themeColor="textSecondary">
        {label}
      </ThemedText>
      <ThemedText type="small">{text}</ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  layout: { gap: Spacing.four },
  layoutSide: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.five },
  questions: { gap: Spacing.four },
  num: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  chips: { gap: Spacing.two, flexWrap: 'wrap' },
  answer: { borderWidth: 1, borderRadius: 16, padding: Spacing.four, gap: Spacing.three },
  facts: { borderTopWidth: StyleSheet.hairlineWidth, paddingTop: Spacing.three, gap: Spacing.two },
});
