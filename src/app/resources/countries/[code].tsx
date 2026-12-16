import { Link, useLocalSearchParams } from 'expo-router';
import { Linking, Pressable, View } from 'react-native';

import { ArticleColumns, Callout, InfoTable, PointList, type GlanceFact } from '@/components/article-ui';
import { BackLink } from '@/components/hero-top';
import { ThemedText } from '@/components/themed-text';
import { Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { ADVISORY_SOURCE, LEVELS, useAdvisories } from '@/lib/advisories';
import { countryByCode, flag } from '@/lib/countries';
import { essentialsFor } from '@/lib/country-essentials';
import { LEVEL_DOT } from '@/lib/country-guide';
import { ENTRY_CHECKED, ENTRY_KINDS, ENTRY_SOURCES, entryFor } from '@/lib/entry-rules';
import { holidayDate, upcoming, useHolidays } from '@/lib/live-tools';
import { usePageMeta } from '@/lib/page-meta';

function ExtLink({ label, url }: { label: string; url: string }) {
  return (
    <Pressable onPress={() => Linking.openURL(url)} accessibilityRole="link" hitSlop={4}>
      <ThemedText type="small" style={{ color: Accent, fontWeight: '600' }}>
        {label} →
      </ThemedText>
    </Pressable>
  );
}

/**
 * /resources/countries/<code>: one country's practical facts in one place: the live US travel advisory, entry
 * rules for a US passport, plugs and power, tipping, side of the road, emergency numbers and the next public
 * holidays (live). Sources linked on every part.
 */
export default function CountryGuide() {
  const { code: raw } = useLocalSearchParams<{ code: string }>();
  const code = (raw ?? '').toUpperCase();
  const c = countryByCode(code);
  const adv = useAdvisories();
  const hol = useHolidays(c ? code : null);
  usePageMeta(c ? { title: `${c.name}: travel advisory, entry rules, plugs and tipping`, description: `Travelling to ${c.name}: the US travel advisory level, visa and entry rules for US passports, plug types, tipping, emergency numbers and public holidays.` } : null);
  if (!c) {
    return (
      <Screen>
        <ThemedText themeColor="textSecondary">We don&apos;t know that country.</ThemedText>
        <Link href="/resources/countries">
          <ThemedText style={{ color: Accent }}>See every country →</ThemedText>
        </Link>
      </Screen>
    );
  }
  const a = adv.byCode.get(code);
  const e = entryFor(code);
  const ess = essentialsFor(code);
  const next = hol.data ? upcoming(hol.data).slice(0, 8) : [];

  const glance: GlanceFact[] = [
    { icon: 'shield', label: 'US advisory', value: a ? `${LEVEL_DOT[a.level]} Level ${a.level}` : adv.status === 'loading' ? 'Loading…' : 'See State Dept' },
    { icon: 'clip', label: 'US passport', value: e ? ENTRY_KINDS[e.kind].short : 'Check official sources' },
    ...(ess?.plugs ? [{ icon: 'sun' as const, label: 'Plugs', value: `Type ${ess.plugs}` }] : []),
    ...(ess?.plugs ? [{ icon: 'car' as const, label: 'Drives on the', value: ess.left ? 'Left' : 'Right' }] : []),
  ];

  const sections = [
    {
      id: 'advisory',
      heading: 'Travel advisory',
      body: (
        <View style={{ gap: Spacing.two }}>
          {a ? (
            <ThemedText>
              {LEVEL_DOT[a.level]} <ThemedText style={{ fontWeight: '700' }}>{LEVELS[a.level].label}</ThemedText>
            </ThemedText>
          ) : (
            <ThemedText themeColor="textSecondary">{adv.status === 'loading' ? 'Loading the latest level…' : 'The live level didn’t load. Check the State Department site.'}</ThemedText>
          )}
          <ThemedText type="small" themeColor="textSecondary">
            Live from the US State Department. Levels can differ by region inside a country: read the full advisory before you go.
          </ThemedText>
          <ExtLink label="Read the full advisory" url={a?.url && a.url.startsWith('http') ? a.url : ADVISORY_SOURCE} />
        </View>
      ),
    },
    {
      id: 'entry',
      heading: 'Entry with a US passport',
      body: (
        <View style={{ gap: Spacing.two }}>
          {e ? (
            <>
              <ThemedText style={{ fontWeight: '700' }}>{ENTRY_KINDS[e.kind].label}</ThemedText>
              {e.stay ? <ThemedText>Stay: {e.stay}</ThemedText> : null}
              {e.note ? <ThemedText>{e.note}</ThemedText> : null}
              {e.link ? <ExtLink label={e.link.label} url={e.link.url} /> : null}
            </>
          ) : (
            <ThemedText>We haven’t checked {c.name} yet. Use one of the official sources below.</ThemedText>
          )}
          <Callout kind="note" title="Before you book" text={`Checked ${ENTRY_CHECKED} for US passports on a tourist trip. Many countries want 6 months left on your passport and a blank page. Other passports: check the IATA Travel Centre.`} />
          {ENTRY_SOURCES.map((s) => (
            <ExtLink key={s.url} label={s.label} url={s.url} />
          ))}
        </View>
      ),
    },
    ...(ess
      ? [
          {
            id: 'essentials',
            heading: 'Plugs, tipping and the road',
            body: (
              <InfoTable
                head={['', '']}
                rows={[
                  ...(ess.plugs ? [['**Plugs and power**', `Type ${ess.plugs} · ${ess.power}`]] : []),
                  ['**Tipping**', ess.tipping],
                  ...(ess.plugs ? [['**Driving**', ess.left ? 'On the left' : 'On the right']] : []),
                  ...(ess.emergency ? [['**Emergency**', ess.emergency]] : []),
                ]}
              />
            ),
          },
        ]
      : []),
    {
      id: 'holidays',
      heading: 'Public holidays coming up',
      body: (
        <View style={{ gap: Spacing.two }}>
          {hol.status === 'loading' ? <ThemedText themeColor="textSecondary">Loading…</ThemedText> : null}
          {hol.status === 'error' ? <ThemedText themeColor="textSecondary">Holidays didn’t load just now.</ThemedText> : null}
          {hol.status === 'ok' && !next.length ? <ThemedText themeColor="textSecondary">No holidays listed for {c.name}.</ThemedText> : null}
          {next.length ? <InfoTable head={['Date', 'Holiday']} rows={next.map((h) => [holidayDate(h.date), h.local && h.local !== h.name ? `${h.name} (${h.local})${h.national ? '' : ' · some regions'}` : `${h.name}${h.national ? '' : ' · some regions'}`])} note="Banks, offices and some shops close; trains and hotels fill up. From Nager.Date." /> : null}
        </View>
      ),
    },
    {
      id: 'more',
      heading: 'More for this trip',
      body: (
        <PointList
          items={[
            '[Currency converter](/how-to/currency): what prices there are in your money.',
            '[Money abroad](/how-to/money-abroad): cards, cash machines and fees.',
            '[Phones and eSIMs](/how-to/phones-and-esims): staying connected.',
            '[Travel insurance](/how-to/travel-insurance): what a policy covers.',
          ]}
        />
      ),
    },
  ];

  return (
    <Screen>
      <BackLink parent={{ label: 'All countries', href: '/resources/countries' }} title={c.name} />
      <ThemedText style={{ fontSize: 40, lineHeight: 46, fontWeight: '800' }}>
        {flag(code)} {c.name}
      </ThemedText>
      <ArticleColumns intro={<ThemedText themeColor="textSecondary">Travel advisory, entry rules, plugs, tipping and holidays for {c.name}, in one place.</ThemedText>} glance={glance} sections={sections} />
    </Screen>
  );
}
