import { useState } from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { countryByCode, flag } from '@/lib/countries';
import { ENTRY_LINKS, essentialsFor } from '@/lib/country-essentials';

import { TitledSheet } from './compare-sheet';
import { ThemedText } from './themed-text';
import { ToolLink } from './trip-tools';
import { SideCard } from './trip-overview';

/** One fact: a small grey label over the value. */
function Fact({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ gap: 1 }}>
      <ThemedText type="small" themeColor="textSecondary" style={styles.label}>
        {label}
      </ThemedText>
      <ThemedText type="small">{value}</ThemedText>
    </View>
  );
}

function CountryFacts({ code }: { code: string }) {
  const e = essentialsFor(code);
  if (!e) return null;
  return (
    <View style={{ gap: Spacing.two }}>
      {e.plugs ? <Fact label="Plugs and power" value={`Type ${e.plugs} · ${e.power}`} /> : null}
      <Fact label="Tipping" value={e.tipping} />
      {e.left ? <Fact label="Driving" value="Traffic drives on the left." /> : null}
      {e.emergency ? <Fact label="Emergency" value={e.emergency} /> : null}
    </View>
  );
}

function EntryLinks() {
  return (
    <View style={{ gap: Spacing.one }}>
      <ThemedText type="small" themeColor="textSecondary" style={styles.label}>
        Entry rules
      </ThemedText>
      <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
        Visa and passport rules depend on your passport and change often. Check an official source before you book.
      </ThemedText>
      {ENTRY_LINKS.map((l) => (
        <Pressable key={l.href} onPress={() => Linking.openURL(l.href)} accessibilityRole="link" hitSlop={4}>
          <ThemedText type="small" style={{ color: Accent, fontWeight: '600' }}>
            {l.label} →
          </ThemedText>
        </Pressable>
      ))}
    </View>
  );
}

function Body({ codes }: { codes: string[] }) {
  const theme = useTheme();
  const [open, setOpen] = useState(codes[0]);
  return (
    <View style={{ gap: Spacing.three }}>
      {codes.map((code) => {
        const name = countryByCode(code)?.name ?? code;
        const shown = codes.length === 1 || open === code;
        return (
          <View key={code} style={{ gap: Spacing.two }}>
            {codes.length > 1 ? (
              <Pressable onPress={() => setOpen(shown ? '' : code)} accessibilityRole="button" accessibilityState={{ expanded: shown }} style={styles.countryHead}>
                <ThemedText type="smallBold">
                  {flag(code)} {name}
                </ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  {shown ? '▾' : '▸'}
                </ThemedText>
              </Pressable>
            ) : null}
            {shown ? <CountryFacts code={code} /> : null}
            {codes.length > 1 ? <View style={[styles.rule, { backgroundColor: theme.backgroundSelected }]} /> : null}
          </View>
        );
      })}
      <EntryLinks />
    </View>
  );
}

/**
 * The practical facts for where a trip goes: plugs and power, tipping, side of the road, emergency numbers and
 * where to check entry rules. Wide screens get a side card; phones a Trip tools row that opens it in a sheet.
 * Only for trips abroad that touch a country we have facts for.
 */
export function CountryEssentials({ countries, compact }: { countries: string[]; compact?: boolean }) {
  const [open, setOpen] = useState(false);
  const codes = countries.filter((c) => essentialsFor(c));
  if (!codes.length) return null;
  const title = codes.length === 1 ? `Essentials · ${countryByCode(codes[0])?.name ?? codes[0]}` : 'Country essentials';
  if (compact) {
    return (
      <>
        <ToolLink icon="info" label="Country essentials" hint="Plugs, tipping, emergency numbers and entry rules" onPress={() => setOpen(true)} />
        {open ? (
          <TitledSheet title={title} onClose={() => setOpen(false)}>
            <Body codes={codes} />
          </TitledSheet>
        ) : null}
      </>
    );
  }
  return (
    <SideCard id="essentials" title={title}>
      <Body codes={codes} />
    </SideCard>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: 11, lineHeight: 14, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.6 },
  countryHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  rule: { height: StyleSheet.hairlineWidth },
});
