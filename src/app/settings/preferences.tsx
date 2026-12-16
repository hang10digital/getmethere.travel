import { Redirect } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { SettingsCard, SettingsShell } from '@/components/settings-shell';
import { ThemedText } from '@/components/themed-text';
import { CardAction } from '@/components/trip-card';
import { Chip, ErrorText, Segmented } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { savePreferences } from '@/lib/api';
import { COMMON_CURRENCIES } from '@/lib/budget';
import { setScheme, useScheme } from '@/lib/color-scheme';
import { getPrefs, localeDefaults, type ItineraryViewPref, type Prefs } from '@/lib/prefs';
import { selectAuthReady, selectCurrentUser, useStore } from '@/lib/store';

const ITINERARY_VIEW_OPTIONS: { value: ItineraryViewPref; label: string }[] = [
  { value: 'photos', label: 'Photos' },
  { value: 'day', label: 'Day by day' },
  { value: 'cards', label: 'Cards' },
  { value: 'list', label: 'List' },
  { value: 'calendar', label: 'Calendar' },
  { value: 'map', label: 'Map' },
];

/**
 * Settings → Preferences: light or dark, and how times, dates, distances and prices show (12h/24h, date order,
 * miles/km, currency) plus the itinerary layout trips open on. Each pick saves straight away.
 */
export default function PreferencesScreen() {
  const user = useStore(selectCurrentUser);
  const authReady = useStore(selectAuthReady);
  if (!authReady) return null;
  if (!user) return <Redirect href="/sign-in" />;
  return (
    <SettingsShell tab="preferences" intro="How the site looks and how times, dates, distances and prices are shown to you. Each change saves straight away.">
      <View style={{ maxWidth: 760, gap: Spacing.four }}>
        <AppearanceCard />
        <DisplayCard />
      </View>
    </SettingsShell>
  );
}

function AppearanceCard() {
  const scheme = useScheme();
  return (
    <SettingsCard title="Appearance" hint="Also in the menu under your picture. Remembered on this device.">
      <PrefRow label="Theme">
        <Segmented
          options={[
            { value: 'light', label: '☀️ Light' },
            { value: 'dark', label: '🌙 Dark' },
          ]}
          value={scheme}
          onChange={(v) => setScheme(v)}
        />
      </PrefRow>
    </SettingsCard>
  );
}

function DisplayCard() {
  const theme = useTheme();
  const [prefs, setPrefsDraft] = useState<Prefs>(getPrefs());
  const [otherCurrency, setOtherCurrency] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  // Each pick saves straight away: there's nothing to undo here.
  const pick = (next: Prefs) => {
    setPrefsDraft(next);
    setError(null);
    savePreferences(next).then(
      () => {
        setSaved(true);
        setTimeout(() => setSaved(false), 1500);
      },
      (e: Error) => setError(e.message),
    );
  };
  return (
    <SettingsCard
      title="Times, dates and money"
      aside={saved ? 'Saved ✓' : undefined}
      hint="Starts from your device's settings. The itinerary view is the layout trips open on (during a trip they open on Today).">
      <PrefRow label="Time">
        <Segmented
          options={[
            { value: '12h', label: '1:30 PM' },
            { value: '24h', label: '13:30' },
          ]}
          value={prefs.timeFormat}
          onChange={(v) => pick({ ...prefs, timeFormat: v })}
        />
      </PrefRow>
      <PrefRow label="Date">
        <Segmented
          options={[
            { value: 'md', label: 'Fri, Apr 2' },
            { value: 'dm', label: 'Fri, 2 Apr' },
          ]}
          value={prefs.dateOrder}
          onChange={(v) => pick({ ...prefs, dateOrder: v })}
        />
      </PrefRow>
      <PrefRow label="Distance">
        <Segmented
          options={[
            { value: 'mi', label: 'Miles' },
            { value: 'km', label: 'Kilometres' },
          ]}
          value={prefs.distance}
          onChange={(v) => pick({ ...prefs, distance: v })}
        />
      </PrefRow>
      <PrefRow label="Itinerary view">
        {ITINERARY_VIEW_OPTIONS.map((o) => (
          <Chip key={o.value} label={o.label} selected={prefs.itineraryView === o.value} onPress={() => pick({ ...prefs, itineraryView: o.value })} />
        ))}
      </PrefRow>
      <PrefRow label="Currency">
        {[...new Set([prefs.currency, ...COMMON_CURRENCIES])].map((c) => (
          <Chip key={c} label={c} selected={prefs.currency === c} onPress={() => pick({ ...prefs, currency: c })} />
        ))}
        <TextInput
          value={otherCurrency}
          onChangeText={(t) => {
            setOtherCurrency(t.toUpperCase());
            if (/^[A-Za-z]{3}$/.test(t.trim())) pick({ ...prefs, currency: t.trim().toUpperCase() });
          }}
          placeholder="Other"
          placeholderTextColor={theme.textSecondary}
          autoCapitalize="characters"
          maxLength={3}
          style={[styles.input, { color: theme.text, borderColor: theme.backgroundSelected, backgroundColor: theme.background }]}
        />
      </PrefRow>
      <CardAction label="Use my device's settings" onPress={() => pick(localeDefaults())} />
      <ErrorText message={error} />
    </SettingsCard>
  );
}

function PrefRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View style={styles.prefRow}>
      <ThemedText type="small" themeColor="textSecondary" style={{ width: 76 }}>
        {label}
      </ThemedText>
      <View style={styles.wrap}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  prefRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  wrap: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two, alignItems: 'center' },
  input: { borderWidth: 1, borderRadius: Spacing.two, paddingHorizontal: Spacing.three, paddingVertical: 4, fontSize: 16, width: 80 },
});
