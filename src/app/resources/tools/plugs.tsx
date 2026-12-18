import { useMemo, useState } from 'react';
import { View } from 'react-native';

import { Callout, InfoTable, PointList } from '@/components/article-ui';
import { CountryPick } from '@/components/country-pick';
import { GearPicks } from '@/components/gear-picks';
import { SearchBox } from '@/components/explore-ui';
import { ResourcesTabs } from '@/components/resources-tabs';
import { ThemedText } from '@/components/themed-text';
import { Stat, ToolPage } from '@/components/tool-page';
import { Row, Screen } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { COUNTRIES, countryByCode, flag } from '@/lib/countries';
import { countryPath } from '@/lib/country-guide';
import { plugPicks } from '@/lib/gear-picks';
import { usePageMeta } from '@/lib/page-meta';
import { PLUG_TYPES, plugsLabel, plugVerdict, POWER_SOURCE, powerFor, powerLabel, voltageVerdict } from '@/lib/power-data';

const name = (c: string) => countryByCode(c)?.name ?? c;

/**
 * Resources → Tools → Plugs and voltage: pick where you live and where you're going, and see whether your plugs
 * fit, whether you need a converter, and the plug types and voltage of every country (power-data.ts, sourced).
 */
export default function PlugsTool() {
  usePageMeta({ title: 'Plug and voltage checker: do I need an adapter?', description: 'Pick where you live and where you’re going to see if your plugs fit, whether your chargers and hair dryer will work, and the plug type and voltage of every country.' });
  const [home, setHome] = useState('US');
  const [dest, setDest] = useState('GB');
  const [q, setQ] = useState('');
  const h = powerFor(home);
  const d = powerFor(dest);
  const plug = h && d ? plugVerdict(h, d) : null;
  const volts = h && d ? voltageVerdict(h, d) : null;
  const all = useMemo(() => COUNTRIES.filter((c) => powerFor(c.code)), []);
  const shown = all.filter((c) => !q.trim() || c.name.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <Screen>
      <ResourcesTabs active="tools" titled />
      <ToolPage
        title="Plugs and voltage"
        intro="Will your plugs fit, and will your things work there?"
        notes={
          <>
            <Callout kind="tip" title="Check the small print on the charger" text="Phone, laptop and camera chargers almost always say INPUT 100–240 V: they work anywhere with just a plug adapter. Hair dryers, straighteners and kettles often don’t, and can burn out on the wrong voltage." />
            {h && d ? <GearPicks {...plugPicks(h, d)} /> : <GearPicks pageKey="/resources/tools/plugs" />}
            <PointList icon="link" items={['[Plug adapters and power bank rules](/how-to/adapters-and-power-banks)', '[Carry-on and liquids rules](/how-to/carry-on-rules)', '[Travel advisories, plugs and driving side by country](/resources/countries)']} />
          </>
        }
        after={
          <>
            <ThemedText type="subtitle" style={{ fontSize: 22, lineHeight: 28 }}>
              Plugs and power in every country
            </ThemedText>
            <View style={{ maxWidth: 420 }}>
              <SearchBox value={q} onChange={setQ} placeholder="Search a country" />
            </View>
            <InfoTable
              head={['Country', 'Plugs', 'Power']}
              rows={shown.map((c) => {
                const p = powerFor(c.code)!;
                return [`[${flag(c.code)} ${c.name}](${countryPath(c.code)})`, `${plugsLabel(p)}${p.older ? ` (${p.older})` : ''}`, powerLabel(p)];
              })}
              note={`From ${POWER_SOURCE.name}, checked ${POWER_SOURCE.checked}. Hotels sometimes have other sockets too.`}
            />
          </>
        }>
        <Row style={{ gap: Spacing.four, flexWrap: 'wrap', alignItems: 'flex-start' }}>
          <CountryPick label="Where you live" value={home} onChange={setHome} quick={['US', 'CA', 'GB', 'AU']} only={(c) => !!powerFor(c)} />
          <CountryPick label="Where you’re going" value={dest} onChange={setDest} quick={['MX', 'GB', 'FR', 'IT', 'JP']} only={(c) => !!powerFor(c)} />
        </Row>
        {h && d && plug && volts ? (
          <View style={{ gap: Spacing.three }}>
            <Row style={{ gap: Spacing.four, flexWrap: 'wrap' }}>
              <Stat big={plug === 'fits' ? 'No adapter' : plug === 'some' ? 'Maybe' : 'Adapter'} label={plug === 'fits' ? 'Your plugs fit' : plug === 'some' ? 'Fits some sockets; pack one anyway' : `You need a type ${plugsLabel(d).replace(/, ([^,]*)$/, ' or $1')} adapter`} />
              <Stat big={volts === 'same' ? 'Same power' : `${d.volts} V`} label={volts === 'same' ? `${powerLabel(d)}: no converter needed` : volts === 'higher' ? `Higher than at home (${h.volts} V)` : `Lower than at home (${h.volts} V)`} />
            </Row>
            <InfoTable
              head={['', flag(home) + ' ' + name(home), flag(dest) + ' ' + name(dest)]}
              // Narrow label column, more room for the destination's plugs (often the longest cell).
              flex={[0.8, 1, 1.4]}
              rows={[
                ['Plugs', plugsLabel(h), `${plugsLabel(d)}${d.older ? ` (${d.older})` : ''}`],
                ['Volts', `${h.volts} V`, `${d.volts} V`],
                ['Hertz', `${h.hz} Hz`, `${d.hz} Hz`],
              ]}
            />
            {volts === 'higher' ? (
              <Callout kind="warn" title="Higher voltage there" text={`Anything that only says ${h.volts} V on its label needs a voltage converter, not just an adapter, or it can overheat. Most chargers are dual-voltage and are fine.`} />
            ) : volts === 'lower' ? (
              <Callout kind="note" title="Lower voltage there" text={`Things made for ${h.volts} V won’t burn out on ${d.volts} V, but heaters and hair dryers will be weak unless they’re dual-voltage. Chargers are fine.`} />
            ) : null}
            <View style={{ gap: Spacing.one }}>
              <ThemedText type="smallBold">What {name(dest)}’s plugs look like</ThemedText>
              {d.plugs.map((p) => (
                <ThemedText key={p} type="small" themeColor="textSecondary">
                  Type {p}: {PLUG_TYPES[p]?.looks ?? ''}
                </ThemedText>
              ))}
            </View>
          </View>
        ) : (
          <ThemedText themeColor="textSecondary">We don’t have plug data for that country yet.</ThemedText>
        )}
      </ToolPage>
    </Screen>
  );
}
