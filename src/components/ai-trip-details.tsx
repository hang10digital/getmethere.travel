import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { AirportField } from '@/components/airport-field';
import { ThemedText } from '@/components/themed-text';
import { Chip, Row } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { BUDGETS, PACES, TRIP_TYPES, type TripDetails } from '@/lib/ai-trip';
import { MAX_STYLES, TRAVEL_STYLES } from '@/lib/profile';

/** One-line summary of what's set, for the closed panel. */
function summary(d: TripDetails) {
  const people = d.adults + d.kids;
  return [
    d.from && `from ${d.from}`,
    people > 1 || d.kids ? `${d.adults} adult${d.adults === 1 ? '' : 's'}${d.kids ? ` + ${d.kids} kid${d.kids === 1 ? '' : 's'}` : ''}` : '',
    TRIP_TYPES.find((t) => t.value === d.tripType)?.label,
    BUDGETS.find((b) => b.value === d.budget)?.label,
    d.pace !== 'balanced' && PACES.find((p) => p.value === d.pace)?.label,
    d.days ? `${d.days} days` : '',
    d.styles.slice(0, 3).join(', '),
  ]
    .filter(Boolean)
    .join(' · ');
}

/**
 * The Trip details panel on the AI page: hard options the planner follows (home airport, who's going, trip
 * type, budget, pace, styles, dates). Home airport and styles start from the traveller's profile.
 */
export function AiTripDetails({ value, onChange, defaultOpen = true }: { value: TripDetails; onChange: (d: TripDetails) => void; defaultOpen?: boolean }) {
  const theme = useTheme();
  const [open, setOpen] = useState(defaultOpen);
  const set = <K extends keyof TripDetails>(key: K, v: TripDetails[K]) => onChange({ ...value, [key]: v });
  const toggle = <K extends 'tripType' | 'budget'>(key: K, v: TripDetails[K]) => set(key, (value[key] === v ? '' : v) as TripDetails[K]);
  const styleOn = (s: string) => value.styles.includes(s);

  return (
    <View style={[styles.panel, { borderColor: theme.backgroundSelected }]}>
      <Pressable onPress={() => setOpen(!open)} style={styles.head} accessibilityRole="button" accessibilityState={{ expanded: open }}>
        <View style={{ flex: 1, gap: 2 }}>
          <ThemedText type="smallBold">Trip details</ThemedText>
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
            {open ? 'Optional. The AI plans around whatever you set here.' : summary(value) || 'Optional. Tap to set who’s going, budget and more.'}
          </ThemedText>
        </View>
        <ThemedText themeColor="textSecondary">{open ? '▲' : '▼'}</ThemedText>
      </Pressable>

      {open ? (
        <View style={{ gap: Spacing.four }}>
          <View style={styles.cols}>
            <AirportField label="Leaving from" value={value.from} onChange={(v) => set('from', v)} placeholder="SAN, San Diego..." style={{ flex: 1, minWidth: 200 }} />
            <View style={{ gap: Spacing.one }}>
              <ThemedText type="smallBold">Start date</ThemedText>
              <TextInput
                value={value.startDate}
                onChangeText={(v) => set('startDate', v.replace(/[^\d-]/g, '').slice(0, 10))}
                placeholder="YYYY-MM-DD"
                placeholderTextColor={theme.textSecondary}
                accessibilityLabel="Start date"
                style={[styles.input, { color: theme.text, borderColor: theme.backgroundSelected, width: 150 }]}
              />
            </View>
            <Stepper label="Days" value={value.days} min={0} max={30} zeroLabel="Any" onChange={(n) => set('days', n)} />
          </View>

          <View style={styles.cols}>
            <Stepper label="Adults" value={value.adults} min={1} max={20} onChange={(n) => set('adults', n)} />
            <Stepper label="Kids" value={value.kids} min={0} max={20} onChange={(n) => set('kids', n)} />
          </View>

          <Group label="Type of trip">
            {TRIP_TYPES.map((t) => (
              <Chip key={t.value} label={t.label} selected={value.tripType === t.value} onPress={() => toggle('tripType', t.value)} />
            ))}
          </Group>

          <Group label="Budget" hint={BUDGETS.find((b) => b.value === value.budget)?.hint}>
            {BUDGETS.map((b) => (
              <Chip key={b.value} label={b.label} selected={value.budget === b.value} onPress={() => toggle('budget', b.value)} />
            ))}
          </Group>

          <Group label="Pace">
            {PACES.map((p) => (
              <Chip key={p.value} label={p.label} selected={value.pace === p.value} onPress={() => set('pace', p.value)} />
            ))}
          </Group>

          <Group label="What you love" hint="From your profile. Change it for this trip only.">
            {TRAVEL_STYLES.map((s) => (
              <Chip
                key={s}
                label={s}
                selected={styleOn(s)}
                onPress={() =>
                  set('styles', styleOn(s) ? value.styles.filter((x) => x !== s) : value.styles.length >= MAX_STYLES ? value.styles : [...value.styles, s])
                }
              />
            ))}
          </Group>
        </View>
      ) : null}
    </View>
  );
}

function Group({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: Spacing.one }}>
      <ThemedText type="smallBold">{label}</ThemedText>
      <Row>{children}</Row>
      {hint ? (
        <ThemedText type="small" themeColor="textSecondary">
          {hint}
        </ThemedText>
      ) : null}
    </View>
  );
}

function Stepper({
  label,
  value,
  min,
  max,
  zeroLabel,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  zeroLabel?: string;
  onChange: (n: number) => void;
}) {
  const theme = useTheme();
  const btn = (text: string, next: number, disabled: boolean) => (
    <Pressable
      onPress={() => onChange(next)}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={`${text === '−' ? 'Fewer' : 'More'} ${label.toLowerCase()}`}
      style={[styles.step, { borderColor: theme.backgroundSelected, opacity: disabled ? 0.35 : 1 }]}>
      <ThemedText style={{ color: Accent, fontSize: 18, lineHeight: 20 }}>{text}</ThemedText>
    </Pressable>
  );
  return (
    <View style={{ gap: Spacing.one }}>
      <ThemedText type="smallBold">{label}</ThemedText>
      <View style={styles.stepper}>
        {btn('−', value - 1, value <= min)}
        <ThemedText style={{ minWidth: 36, textAlign: 'center' }} accessibilityLabel={`${label}: ${value || zeroLabel}`}>
          {value === 0 && zeroLabel ? zeroLabel : value}
        </ThemedText>
        {btn('+', value + 1, value >= max)}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { borderWidth: 1, borderRadius: 14, padding: Spacing.three, gap: Spacing.three },
  head: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  cols: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.four, alignItems: 'flex-start' },
  input: { borderWidth: 1, borderRadius: 10, paddingHorizontal: Spacing.three, paddingVertical: 10, fontSize: 15 },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, height: 44 },
  step: { width: 36, height: 36, borderRadius: 18, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
});
