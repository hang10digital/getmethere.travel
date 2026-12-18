import { PhraseList, type PhraseRow } from '@/components/phrase-list';
import { Linking, Pressable, View } from 'react-native';

import { Callout, InfoTable, PointList, type ArticleSection, type GlanceFact } from '@/components/article-ui';
import { EsimSellerList } from '@/components/partner-links';
import { PassportPicker, usePassportChoice } from '@/components/passport-picker';
import { ThemedText } from '@/components/themed-text';
import { Accent, Spacing } from '@/constants/theme';
import { ADVISORY_SOURCE, LEVELS, useAdvisories } from '@/lib/advisories';
import { countryByCode, flag } from '@/lib/countries';
import { attributesFor } from '@/lib/country-attributes';
import { essentialsFor } from '@/lib/country-essentials';
import { capitalOf, factsFor, monthsLabel } from '@/lib/country-facts';
import { LEVEL_DOT } from '@/lib/country-guide';
import { currencyName, currencyOfCountry } from '@/lib/currency';
import { bestEntry, entryLink, entryRule, entrySource, entryTodo, passportName, type EntryAnswer } from '@/lib/entry-check';
import { ENTRY_MATRIX_DATE } from '@/lib/entry-matrix';
import { ENTRY_CHECKED, ENTRY_KINDS, ENTRY_SOURCES } from '@/lib/entry-rules';
import { languagesOf } from '@/lib/languages';
import { holidayDate, upcoming, useHolidays } from '@/lib/live-tools';
import { PHRASE_ORDER, phraseLanguagesFor, phrasesHref, SHORT_LIST } from '@/lib/phrases';

export function ExtLink({ label, url }: { label: string; url: string }) {
  return (
    <Pressable onPress={() => Linking.openURL(url)} accessibilityRole="link" hitSlop={4}>
      <ThemedText type="small" style={{ color: Accent, fontWeight: '600' }}>
        {label} →
      </ThemedText>
    </Pressable>
  );
}

/**
 * The practical side of a country, for its country page: quick facts (capital, language, money, best time,
 * advisory, entry for your passport, plugs, driving side) and sections on entry rules (any passport, from
 * entry-check.ts), the live US travel advisory, money and tipping, plugs and the road, and public holidays
 * coming up (live). Sources are linked on every part.
 */
export function useCountryPractical(code: string): { glance: GlanceFact[]; sections: ArticleSection[] } | null {
  const c = countryByCode(code);
  const adv = useAdvisories();
  const choice = usePassportChoice();
  const hol = useHolidays(c ? code : null);
  if (!c) return null;
  const a = adv.byCode.get(code);
  const answers = choice.codes.map((p) => entryRule(p, code)).filter((x): x is EntryAnswer => !!x);
  const best = bestEntry(choice.codes, code);
  const passportLabel = choice.codes.length > 1 ? 'your passports' : `a ${passportName(choice.codes[0])}`;
  const ess = essentialsFor(code);
  const next = hol.data ? upcoming(hol.data).slice(0, 8) : [];

  // Countries without a written facts line yet fall back to Wikidata's capital, the main-languages list
  // and the rough best months from country-attributes.ts.
  const facts = factsFor(code);
  const capital = capitalOf(code);
  const language = facts ? facts.language.split(' · ')[0] : languagesOf(code).join(', ');
  const bestMonths = facts?.best.length ? facts.best : (attributesFor(code)?.best ?? []);
  const langs = phraseLanguagesFor(code);
  const money = currencyOfCountry(code);
  const glance: GlanceFact[] = [
    ...(capital ? [{ icon: 'pin' as const, label: 'Capital', value: capital.replace(/ \(.*\)$/, '') }] : []),
    ...(language ? [{ icon: 'chat' as const, label: 'Language', value: language }] : []),
    ...(money ? [{ icon: 'banknote' as const, label: 'Money', value: `${currencyName(money)} (${money})` }] : []),
    ...(bestMonths.length ? [{ icon: 'sun' as const, label: 'Best time', value: monthsLabel(bestMonths) }] : []),
    { icon: 'clip', label: choice.codes.length > 1 ? 'Your passports' : `${flag(choice.codes[0])} Passport`, value: best ? (best.kind === 'home' ? 'Your country' : ENTRY_KINDS[best.kind].short) : 'Check official sources' },
    { icon: 'shield', label: 'US advisory', value: a ? `${LEVEL_DOT[a.level]} Level ${a.level}` : adv.status === 'loading' ? 'Loading…' : 'See State Dept' },
    ...(ess?.plugs ? [{ icon: 'lightbulb' as const, label: 'Plugs', value: `Type ${ess.plugs}` }] : []),
    ...(ess?.plugs ? [{ icon: 'car' as const, label: 'Drives on the', value: ess.left ? 'Left' : 'Right' }] : []),
  ];

  const sections = [
    {
      id: 'entry',
      heading: `Entry with ${passportLabel}`,
      body: (
        <View style={{ gap: Spacing.three }}>
          <PassportPicker codes={choice.codes} onChange={choice.set} yours={choice.yours} />
          {answers.length ? (
            (best ? [best, ...answers.filter((x) => x.passport !== best.passport)] : answers).map((x, i) => (
              <View key={x.passport} style={{ gap: Spacing.one, opacity: i === 0 ? 1 : 0.75 }}>
                {answers.length > 1 && i === 0 ? (
                  <ThemedText type="small" style={{ color: Accent, fontWeight: '700' }}>
                    Easiest way in
                  </ThemedText>
                ) : null}
                <ThemedText style={{ fontWeight: '700' }}>
                  {answers.length > 1 ? `${flag(x.passport)} ` : ''}
                  {x.kind === 'home' ? 'It’s your own country' : ENTRY_KINDS[x.kind].label}
                </ThemedText>
                {x.rule?.stay ? <ThemedText>Stay: {x.rule.stay}</ThemedText> : null}
                {x.kind !== 'home' ? <ThemedText>{x.rule?.note ?? entryTodo(x)}</ThemedText> : null}
                {x.kind !== 'home' ? <ExtLink label={entryLink(x).label} url={entryLink(x).url} /> : null}
                {x.kind !== 'home' ? (
                  <ThemedText type="small" themeColor="textSecondary">
                    {entrySource(x)}
                  </ThemedText>
                ) : null}
              </View>
            ))
          ) : (
            <ThemedText>We don’t have rules for {c.name} on this passport. Use one of the official sources below.</ThemedText>
          )}
          <Callout kind="note" title="Before you book" text={`For a tourist trip. US passports are checked by us (${ENTRY_CHECKED}); others come from Passport Index data (${ENTRY_MATRIX_DATE}). Many countries want 6 months left on your passport and a blank page. Rules change: confirm with the official source.`} />
          {ENTRY_SOURCES.map((s) => (
            <ExtLink key={s.url} label={s.label} url={s.url} />
          ))}
        </View>
      ),
    },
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
      id: 'money-language',
      heading: 'Money, language and getting by',
      body: (
        <InfoTable
          head={['', '']}
          rows={[
            ...(money ? [['**Money**', `${currencyName(money)} (${money}). [Convert prices](/how-to/currency) · [Cards and cash abroad](/how-to/money-abroad)`]] : []),
            ...(ess?.tipping ? [['**Tipping**', ess.tipping]] : []),
            ...(facts ? [['**Language**', facts.language]] : []),
            ...(ess?.plugs ? [['**Plugs and power**', `Type ${ess.plugs} · ${ess.power}`]] : []),
            ...(ess?.plugs ? [['**Driving**', ess.left ? 'On the left' : 'On the right']] : []),
            ...(ess?.emergency ? [['**Emergency**', ess.emergency]] : []),
          ]}
        />
      ),
    },
    ...(langs.length
      ? [
          {
            id: 'phrases',
            heading: `Say it in ${langs[0].name}`,
            body: (
              <View style={{ gap: Spacing.two }}>
                <PhraseList
                  head={['English', langs[0].name, 'Sounds like']}
                  rows={SHORT_LIST.map((k): PhraseRow | null => {
                    const ph = langs[0].phrases[k];
                    return ph ? { en: PHRASE_ORDER.find((x) => x.key === k)?.en ?? '', say: ph.say, script: ph.script, sounds: ph.sounds } : null;
                  }).filter((r): r is PhraseRow => !!r)}
                />
                <ThemedText type="small" themeColor="textSecondary">
                  {langs[0].tip}
                </ThemedText>
                <PointList items={langs.map((l) => `[All ${l.name} phrases](${phrasesHref(l.id)}): ${PHRASE_ORDER.length} to learn before you go.`)} />
              </View>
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
    ...(code.toUpperCase() !== 'US'
      ? [
          {
            id: 'phone-data',
            heading: 'Phone data',
            body: (
              <View style={{ gap: Spacing.two }}>
                <ThemedText>
                  A travel eSIM for {c.name} usually costs far less than your carrier’s day pass. Check your phone is unlocked, install it on Wi-Fi before you go, and turn off data roaming on your home line.
                </ThemedText>
                <EsimSellerList code={code} source="esim" />
                <PointList items={['[Travel eSIMs compared](/how-to/esim-providers): prices side by side.', '[Phone abroad: roaming vs eSIM](/resources/tools/phone-abroad): what your carrier would charge.']} icon="link" />
              </View>
            ),
          },
        ]
      : []),
    {
      id: 'more',
      heading: 'More for this trip',
      body: (
        <PointList
          items={[
            '[Phones and eSIMs](/how-to/phones-and-esims): staying connected.',
            '[Travel insurance](/how-to/travel-insurance): what a policy covers.',
          ]}
        />
      ),
    },
  ];

  return { glance, sections };
}
