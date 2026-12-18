import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Chip, ChipRow, Field, Row } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { gearCheck, SPORTS_RULES, type GearKind } from '@/lib/sports-gear';

import { LineIcon } from './line-icon';

const num = (s: string) => Math.max(0, Math.round(Number(s.replace(/[^\d.]/g, '')) || 0));

/** Starting sizes: a 6'6" board bag, a ski bag for 170 cm skis, a golf travel case. */
const START: Record<GearKind, { l: string; w: string; d: string; lb: string }> = {
  surf: { l: '80', w: '23', d: '6', lb: '30' },
  ski: { l: '72', w: '12', d: '7', lb: '25' },
  golf: { l: '50', w: '14', d: '14', lb: '35' },
};

/**
 * "Will my board fly, and what does it cost?": bag size and weight → every airline in SPORTS_RULES, whether it's
 * taken and the one-way price (bag fee + overweight). Rules: sports-gear.ts; bag prices: bag-fees.ts.
 */
export function SportsGearCheck() {
  const theme = useTheme();
  const [kind, setKind] = useState<GearKind>('surf');
  const [size, setSize] = useState(START.surf);
  const [regional, setRegional] = useState(false);
  const [bag, setBag] = useState(1);
  const pick = (k: GearKind) => {
    setKind(k);
    setSize(START[k]);
  };
  const set = (key: keyof typeof size) => (v: string) => setSize((s) => ({ ...s, [key]: v }));
  const length = num(size.l);
  const linear = length + num(size.w) + num(size.d);
  const lb = num(size.lb);
  const rows = SPORTS_RULES.map((r) => ({ r, c: gearCheck(r.code, length, linear, lb, regional, bag) }));
  return (
    <View style={[styles.box, { borderColor: theme.backgroundSelected }]}>
      <ThemedText type="smallBold">Will it fly, and what will it cost?</ThemedText>
      <ChipRow>
        <Chip label="Surfboard bag" selected={kind === 'surf'} onPress={() => pick('surf')} />
        <Chip label="Ski or snowboard bag" selected={kind === 'ski'} onPress={() => pick('ski')} />
        <Chip label="Golf bag" selected={kind === 'golf'} onPress={() => pick('golf')} />
      </ChipRow>
      <Row style={{ gap: Spacing.two, flexWrap: 'wrap' }}>
        <Field width={92} label="Length (in)" value={size.l} onChangeText={set('l')} keyboardType="number-pad" maxLength={3} />
        <Field width={92} label="Width (in)" value={size.w} onChangeText={set('w')} keyboardType="number-pad" maxLength={3} />
        <Field width={92} label="Depth (in)" value={size.d} onChangeText={set('d')} keyboardType="number-pad" maxLength={3} />
        <Field width={92} label="Weight (lb)" value={size.lb} onChangeText={set('lb')} keyboardType="number-pad" maxLength={3} />
      </Row>
      <ChipRow>
        <Chip label="First bag" selected={bag === 1} onPress={() => setBag(1)} />
        <Chip label="Second bag" selected={bag === 2} onPress={() => setBag(2)} />
        <Chip label="Small regional plane" selected={regional} onPress={() => setRegional((x) => !x)} />
      </ChipRow>
      <ThemedText type="small" themeColor="textSecondary">
        {`${length} in long, ${linear} in added up (length + width + depth), ${lb} lb.`}
      </ThemedText>
      {rows.map(({ r, c }) => (
        <View key={r.code} style={[styles.line, { borderTopColor: theme.backgroundSelected }]}>
          <LineIcon name={c.fits ? 'check' : 'x'} color={c.fits ? theme.text : theme.textSecondary} size={18} />
          <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
            <ThemedText type="smallBold">{c.fits ? `${r.name}: ${c.total === null ? 'taken' : `$${c.total} one way`}` : `${r.name}: not taken`}</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {c.fits && c.bagFee !== null ? `$${c.bagFee} bag fee${c.overweight ? ` + $${c.overweight} overweight` : ''}. ` : ''}
              {c.why}
              {regional && !r.regional ? ' No separate regional limit printed.' : ''}
            </ThemedText>
          </View>
        </View>
      ))}
      <ThemedText type="small" themeColor="textSecondary">
        Bag prices are for a first or second bag on US flights, paid ahead, with no status or airline card. Where a card or status gives you free bags, a sports bag counted as a checked bag uses one of them.
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderWidth: StyleSheet.hairlineWidth, borderRadius: 14, padding: Spacing.four, gap: Spacing.three },
  line: { flexDirection: 'row', gap: Spacing.two, alignItems: 'flex-start', borderTopWidth: StyleSheet.hairlineWidth, paddingTop: Spacing.two },
});
