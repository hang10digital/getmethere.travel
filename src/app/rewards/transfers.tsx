import { Link } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Callout, InfoTable, Steps } from '@/components/article-ui';
import { CitySection } from '@/components/city-ui';
import { SearchBox } from '@/components/explore-ui';
import { RewardsTabs } from '@/components/rewards-tabs';
import { ThemedText } from '@/components/themed-text';
import { Grid, Screen, Segmented } from '@/components/ui';
import { MarkLogo } from '@/components/wallet-ui';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { airlineGuideCodes, airlineHref, airlineInfo, allianceLabel, type AirlineInfo } from '@/lib/airline-guide';
import { usePageMeta } from '@/lib/page-meta';
import { fullName, partnerOf, rewardsById, rewardsHref } from '@/lib/rewards';
import { BANK_IDS, BANK_SHORT, transferChart, waysToBook } from '@/lib/rewards-overviews';
import { liveBonuses } from '@/lib/transfer-bonuses';
import { airlineMark } from '@/lib/wallet-art';

/**
 * Explore → Rewards → Transfers: "which points book this airline?" (pick an airline, see the programs
 * that book it and which bank points reach each), then the full transfer partner chart, and the rules
 * of thumb for moving points.
 */
export default function TransfersScreen() {
  usePageMeta({
    title: 'Transfer partners chart: which points book which airline',
    description: 'Every Chase, Amex, Capital One, Citi and Bilt transfer partner in one chart, and a lookup for which points can book any airline.',
  });
  const [kind, setKind] = useState<'airline' | 'hotel'>('airline');
  const chart = useMemo(() => transferChart(), []);
  const bonusKey = useMemo(() => new Set(liveBonuses().map((b) => `${b.from}>${b.to}`)), []);
  const rows = chart.filter((r) => r.kind === kind);

  return (
    <Screen>
      <RewardsTabs active="transfers" intro="Bank points become airline miles and hotel points when you move them. Find who books the airline you want, then which of your points get there." />

      <AirlineLookup />

      <Callout kind="tip" title="Know how many points you have?" text="The [transfer calculator](/rewards/tools/transfers) shows what a balance becomes at every partner of your card, with today's bonuses added, sorted by what it's worth." />

      <CitySection title="Transfer partner chart" more={{ href: '/rewards/tools/transfers', label: 'Transfer calculator' }} note="Every partner of the five big bank programs, A to Z, with the ratio. 1:1 means 1,000 bank points become 1,000 miles. Highlighted: a transfer bonus is on now.">
        <View style={{ gap: Spacing.three }}>
          <Segmented
            small
            accessibilityLabel="Partner kind"
            value={kind}
            onChange={setKind}
            options={[
              { value: 'airline', label: 'Airlines' },
              { value: 'hotel', label: 'Hotels' },
            ]}
          />
          <InfoTable
            head={['Partner', ...BANK_IDS.map((b) => BANK_SHORT[b])]}
            flex={[1.6, 1, 1, 1, 1, 1]}
            rows={[...rows].sort((a, b) => partnerOf(a.to).name.localeCompare(partnerOf(b.to).name)).map((r) => {
              const p = partnerOf(r.to);
              return [p.href ? `[${p.name}](${p.href})` : p.name.charAt(0).toUpperCase() + p.name.slice(1), ...BANK_IDS.map((b) => (r.ratios[b] ? (bonusKey.has(`${b}>${r.to}`) ? `**${r.ratios[b]} + bonus**` : r.ratios[b]!) : '–'))];
            })}
            note="Ratios checked December 2026. Citi’s hotel ratios depend on which Citi card you hold. Chase moves to Hyatt at 4:3 from the Sapphire Preferred, 1:1 from the Reserve."
          />
          <Link href="/rewards/bonuses" asChild>
            <Pressable accessibilityRole="link">
              <ThemedText type="small" style={{ color: Accent }}>
                See today’s transfer bonuses →
              </ThemedText>
            </Pressable>
          </Link>
        </View>
      </CitySection>

      <CitySection title="Before you move points">
        <View style={{ gap: Spacing.three }}>
          <Steps
            items={[
              { title: 'Find the seat first', text: 'Search the airline or hotel program for the award you want before moving anything. Transfers can’t be undone.' },
              { title: 'Link the accounts', text: 'Add the airline or hotel account in your bank’s transfer page. The names on both must match.' },
              { title: 'Move only what you need', text: 'Most transfers arrive in minutes; a few (ANA, Singapore, some hotels) take a day or two.' },
              { title: 'Book straight away', text: 'Award seats can go quickly, so book as soon as the points land.' },
            ]}
          />
          <Callout kind="tip" title="Wait for a bonus if you can" text="Banks run 15% to 40% transfer bonuses to some partners a few times a year. If your trip isn’t urgent, it’s free points." />
          <ThemedText type="small" themeColor="textSecondary">
            More in our how-to: <Link href="/rewards/learn/transfers"><ThemedText type="small" style={{ color: Accent }}>moving card points to airlines and hotels</ThemedText></Link>.
          </ThemedText>
        </View>
      </CitySection>
    </Screen>
  );
}

const STARTERS = ['LH', 'BA', 'JL', 'QR', 'NH', 'AF', 'SQ', 'EK'];

/** Pick an airline, see which programs book it and which bank points reach each. */
function AirlineLookup() {
  const theme = useTheme();
  const [query, setQuery] = useState('');
  const [code, setCode] = useState<string>('LH');
  const all = useMemo(() => airlineGuideCodes().map((c) => airlineInfo(c)).filter((a): a is AirlineInfo => !!a), []);
  const q = query.trim().toLowerCase();
  const matches = q ? all.filter((a) => a.name.toLowerCase().includes(q) || a.code.toLowerCase() === q).slice(0, 8) : STARTERS.map((c) => all.find((a) => a.code === c)).filter((a): a is AirlineInfo => !!a);
  const picked = all.find((a) => a.code === code) ?? null;
  const ways = picked ? waysToBook(picked.code, picked.alliance, picked.loyalty) : [];

  return (
    <View style={[styles.lookup, { backgroundColor: theme.backgroundElement }]}>
      <ThemedText type="subtitle">Which points book this airline?</ThemedText>
      <SearchBox value={query} onChange={setQuery} placeholder="Type an airline, like Lufthansa or Qantas" compact />
      <Grid minWidth={180} max={4} rowGap={Spacing.two}>
        {matches.map((a) => (
          <Pressable
            key={a.code}
            onPress={() => {
              setCode(a.code);
              setQuery('');
            }}
            accessibilityRole="button"
            accessibilityState={{ selected: a.code === code }}
            style={[styles.chip, { borderColor: a.code === code ? Accent : theme.backgroundSelected, backgroundColor: a.code === code ? theme.background : 'transparent' }, a.code === code && styles.chipOn]}>
            <MarkLogo mark={airlineMark(a.code)} size={22} />
            <ThemedText type="small" style={{ fontWeight: a.code === code ? '700' : '500', flexShrink: 1 }} numberOfLines={1}>
              {a.name}
            </ThemedText>
          </Pressable>
        ))}
      </Grid>
      {q && matches.length === 0 ? <ThemedText type="small" themeColor="textSecondary">No airline by that name in our guide yet.</ThemedText> : null}
      {picked ? (
        <View style={{ gap: Spacing.two }}>
          <ThemedText>
            <Link href={airlineHref(picked.code)}>
              <ThemedText style={{ fontWeight: '700', color: Accent }}>{picked.name}</ThemedText>
            </Link>
            <ThemedText themeColor="textSecondary"> · {allianceLabel(picked.alliance)}</ThemedText>
          </ThemedText>
          {ways.length ? (
            <InfoTable
              head={['Book with', 'Why', 'Bank points that get you there']}
              flex={[1.1, 0.8, 2]}
              rows={ways.map((w) => {
                const r = rewardsById(w.program);
                const name = r ? `[${fullName(r)}](${rewardsHref(r.id)})` : w.program.charAt(0).toUpperCase() + w.program.slice(1);
                return [name, w.why === 'own' ? 'Its own program' : `${allianceLabel(picked.alliance)} partner`, w.banks.length ? w.banks.map((b) => `${BANK_SHORT[b.bank]} ${b.ratio}`).join(', ') : 'None of the big five'];
              })}
              note={picked.alliance ? 'Partner prices and fees differ a lot, so check two or three of these for the same flight. Some airlines also have partners outside their alliance.' : 'This airline isn’t in an alliance, so its own program and a few one-off partners are the way to book it.'}
            />
          ) : (
            <ThemedText themeColor="textSecondary">We don’t know a points program that books this airline yet.</ThemedText>
          )}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  lookup: { borderRadius: 18, padding: Spacing.four, gap: Spacing.three },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderRadius: 12, paddingVertical: 9, paddingLeft: 9, paddingRight: 12 },
  chipOn: { borderWidth: 2, paddingVertical: 8, paddingLeft: 8, paddingRight: 11 },
});
