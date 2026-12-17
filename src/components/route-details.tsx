import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, useWindowDimensions, View } from 'react-native';

import { Stepper } from '@/components/ai-trip-details';
import { AirportField } from '@/components/airport-field';
import { SelectField } from '@/components/select-field';
import { ThemedText } from '@/components/themed-text';
import { Chip, Row } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { nextMonths } from '@/lib/ai-trip';
import { ROUTE_PACES, ROUTE_TRAVEL, type RouteDetails, type RouteTravel } from '@/lib/route-details';

/** Route details for ✨ Build a route: from, when, how long, getting around, pace, start and end. */
export function RouteDetailsPanel({
  value,
  onChange,
  onClose,
  note,
  compact,
  sheet,
}: {
  value: RouteDetails;
  onChange: (d: RouteDetails) => void;
  onClose: () => void;
  note?: string;
  /** In the narrow chat column: labels above, never beside. */
  compact?: boolean;
  /** In a phone fly-up sheet: no card of its own. */
  sheet?: boolean;
}) {
  const theme = useTheme();
  const wide = useWindowDimensions().width >= 760 && !compact;
  const [months] = useState(() => nextMonths());
  const set = <K extends keyof RouteDetails>(key: K, v: RouteDetails[K]) => onChange({ ...value, [key]: v });
  // A mode is preferred, avoided or neither: tap cycles prefer → avoid → neither.
  const cycle = (t: RouteTravel) => {
    const on = value.travel.includes(t);
    const off = value.avoid.includes(t);
    onChange({
      ...value,
      travel: on ? value.travel.filter((x) => x !== t) : off ? value.travel : [...value.travel, t],
      avoid: on ? [...value.avoid, t] : value.avoid.filter((x) => x !== t),
    });
  };
  const line = (label: string, hint: string | undefined, body: React.ReactNode, last = false) => (
    <View style={[styles.line, wide && styles.lineWide, !last && { borderBottomWidth: StyleSheet.hairlineWidth, borderColor: theme.backgroundSelected }]}>
      <View style={wide ? styles.labelWide : undefined}>
        <ThemedText type="smallBold">{label}</ThemedText>
        {hint ? (
          <ThemedText type="small" themeColor="textSecondary">
            {hint}
          </ThemedText>
        ) : null}
      </View>
      <View style={{ flex: 1, gap: Spacing.two, minWidth: 0 }}>{body}</View>
    </View>
  );
  const input = (v: string, onText: (t: string) => void, placeholder: string, a11y: string) => (
    <TextInput
      value={v}
      onChangeText={(t) => onText(t.slice(0, 60))}
      placeholder={placeholder}
      placeholderTextColor={theme.textSecondary}
      accessibilityLabel={a11y}
      style={[styles.input, { color: theme.text, borderColor: theme.backgroundSelected, backgroundColor: theme.background }]}
    />
  );

  return (
    <View nativeID="route-details" style={sheet ? styles.sheet : [styles.panel, { backgroundColor: theme.backgroundElement }]}>
      <View style={styles.head}>
        <View style={{ gap: 2, flexShrink: 1 }}>
          <ThemedText type="smallBold" style={{ fontSize: 17 }}>
            Route details
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {note ?? 'Optional. The planner follows these as firm rules.'}
          </ThemedText>
        </View>
        <Pressable onPress={onClose} accessibilityRole="button" hitSlop={8}>
          <ThemedText type="small" style={{ color: Accent, fontWeight: '700' }}>
            Done
          </ThemedText>
        </Pressable>
      </View>
      <View>
        {line(
          'Leaving from',
          'Home airport or city, for flights in and home',
          // In a row: the field's flexBasis 0 would squash it to nothing in a column.
          <View style={styles.cols}>
            <AirportField label="" value={value.from} onChange={(v) => set('from', v)} placeholder="SAN, San Diego..." style={{ maxWidth: 320 }} />
          </View>,
        )}
        {line(
          'When and how long',
          undefined,
          <View style={styles.cols}>
            <SelectField label="Month" value={value.month} options={[{ value: '', label: 'Any time' }, ...months]} onChange={(m) => set('month', m)} width={170} />
            <Stepper label="Days" value={value.days} min={0} max={60} zeroLabel="Flexible" onChange={(n) => set('days', n)} />
          </View>,
        )}
        {line(
          'Getting around',
          wide ? 'Tap twice to avoid' : 'Tap twice to avoid one',
          <Row>
            {ROUTE_TRAVEL.map((t) => {
              const on = value.travel.includes(t.value);
              const off = value.avoid.includes(t.value);
              return <Chip key={t.value} label={`${off ? '🚫' : t.icon} ${t.label}`} selected={on} onPress={() => cycle(t.value)} />;
            })}
          </Row>,
        )}
        {line(
          'Pace',
          undefined,
          <Row>
            {ROUTE_PACES.map((p) => (
              <Chip key={p.value} label={`${p.label} · ${p.hint}`} selected={value.pace === p.value} onPress={() => set('pace', value.pace === p.value ? '' : p.value)} />
            ))}
          </Row>,
        )}
        {line(
          'Start and end',
          undefined,
          <View style={{ gap: Spacing.two }}>
            <View style={styles.cols}>
              <View style={styles.field}>{input(value.start, (t) => set('start', t), 'Start in… (e.g. Rome)', 'Start the route in')}</View>
              {value.loop ? null : <View style={styles.field}>{input(value.end, (t) => set('end', t), 'End in… (e.g. Nice)', 'End the route in')}</View>}
            </View>
            <Row>
              <Chip label="↺ End where I start" selected={value.loop} onPress={() => set('loop', !value.loop)} />
            </Row>
          </View>,
          true,
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { borderRadius: 18, padding: Spacing.three, gap: Spacing.one },
  sheet: { paddingHorizontal: Spacing.three, paddingTop: Spacing.one, gap: Spacing.one },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: Spacing.two },
  line: { paddingVertical: Spacing.three, gap: Spacing.two },
  lineWide: { flexDirection: 'row', gap: Spacing.four },
  labelWide: { width: 150, paddingTop: 2, gap: 2 },
  cols: { flexDirection: 'row', flexWrap: 'wrap', columnGap: Spacing.four, rowGap: Spacing.three, alignItems: 'flex-start' },
  field: { flexGrow: 1, flexBasis: 200, maxWidth: 320 },
  input: { borderWidth: 1, borderRadius: 10, paddingHorizontal: Spacing.three, paddingVertical: 10, fontSize: 15 },
});
