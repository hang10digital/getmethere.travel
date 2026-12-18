import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Callout } from '@/components/article-ui';
import { CountryPick } from '@/components/country-pick';
import { ThemedText } from '@/components/themed-text';
import { Row } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { countryByCode } from '@/lib/countries';
import { PLUG_TYPES, plugsLabel, plugVerdict, powerFor, powerLabel, voltageVerdict } from '@/lib/power-data';

const name = (c: string) => countryByCode(c)?.name ?? c;

/**
 * "Do I need an adapter?" inside an article: the plug checker from Resources → Tools → Plugs, boxed. Same data
 * (power-data.ts) and the same verdicts.
 */
export function PlugCheck() {
  const theme = useTheme();
  const [home, setHome] = useState('US');
  const [dest, setDest] = useState('GB');
  const h = powerFor(home);
  const d = powerFor(dest);
  const plug = h && d ? plugVerdict(h, d) : null;
  const volts = h && d ? voltageVerdict(h, d) : null;
  return (
    <View style={[styles.box, { borderColor: theme.backgroundSelected }]}>
      <ThemedText type="smallBold">Do I need an adapter?</ThemedText>
      <Row style={{ gap: Spacing.four, flexWrap: 'wrap', alignItems: 'flex-start' }}>
        <CountryPick label="Where you live" value={home} onChange={setHome} quick={['US', 'CA', 'GB', 'AU']} only={(c) => !!powerFor(c)} />
        <CountryPick label="Where you’re going" value={dest} onChange={setDest} quick={['MX', 'GB', 'FR', 'IT', 'JP']} only={(c) => !!powerFor(c)} />
      </Row>
      {h && d && plug && volts ? (
        <View style={{ gap: Spacing.two }}>
          <ThemedText type="smallBold">
            {plug === 'fits' ? 'Your plugs fit: no adapter needed.' : plug === 'some' ? 'Your plugs fit some sockets there; pack an adapter anyway.' : `You need a type ${plugsLabel(d).replace(/, ([^,]*)$/, ' or $1')} adapter.`}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {name(dest)}: plugs {plugsLabel(d)}, {powerLabel(d)}. {name(home)}: plugs {plugsLabel(h)}, {powerLabel(h)}.
          </ThemedText>
          {d.plugs.map((p) => (
            <ThemedText key={p} type="small" themeColor="textSecondary">
              Type {p}: {PLUG_TYPES[p]?.looks ?? ''}
            </ThemedText>
          ))}
          {volts === 'higher' ? (
            <Callout kind="warn" title="Higher voltage there" text={`Anything that only says ${h.volts} V on its label needs a voltage converter, not just an adapter. Chargers marked 100–240 V are fine.`} />
          ) : volts === 'lower' ? (
            <Callout kind="note" title="Lower voltage there" text={`Things made for ${h.volts} V won’t burn out on ${d.volts} V, but hair dryers and heaters will be weak unless they’re dual-voltage.`} />
          ) : null}
        </View>
      ) : (
        <ThemedText themeColor="textSecondary">We don’t have plug data for that country yet.</ThemedText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderWidth: StyleSheet.hairlineWidth, borderRadius: 14, padding: Spacing.four, gap: Spacing.three },
});
