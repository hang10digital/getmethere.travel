import { router, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';

import { InfoTable, PointList } from '@/components/article-ui';
import { ResourcesTabs } from '@/components/resources-tabs';
import { ThemedText } from '@/components/themed-text';
import { ToolPage } from '@/components/tool-page';
import { Chip, Row, Screen } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { countryByCode, flag } from '@/lib/countries';
import { countryHref } from '@/lib/country-links';
import { usePageMeta } from '@/lib/page-meta';
import { PHRASE_LANGUAGES, PHRASE_ORDER, phraseLanguage } from '@/lib/phrases';

/**
 * Resources → Tools → Phrases: a dozen phrases worth learning (hello, thank you, the bill…) for each language,
 * with the native script and a rough pronunciation, a tip on manners, and links to the countries that speak it.
 * ?lang=japanese picks the language (country pages link here).
 */
export default function PhrasesTool() {
  const { lang } = useLocalSearchParams<{ lang?: string }>();
  const l = phraseLanguage(lang) ?? PHRASE_LANGUAGES[0];
  usePageMeta({
    title: `${l.name} phrases for travellers`,
    description: `Hello, thank you, how much and the bill, please: useful ${l.name} phrases with pronunciation, plus phrases in ${PHRASE_LANGUAGES.length} languages for your trip.`,
  });
  const pick = (id: string) => router.setParams({ lang: id });
  const spoken = l.countries.map((c) => countryByCode(c)).filter((c): c is NonNullable<typeof c> => !!c);
  return (
    <Screen>
      <ResourcesTabs active="tools" />
      <ToolPage
        title="Phrases to learn"
        intro="A dozen words go a long way. Hello, thank you and the bill, please in the languages travellers meet most."
        notes={
          <>
            <ThemedText type="smallBold">Where you’ll hear {l.name}</ThemedText>
            <Row style={{ gap: Spacing.two, flexWrap: 'wrap' }}>
              {spoken.map((c) => (
                <Chip key={c.code} label={`${flag(c.code)} ${c.name}`} onPress={() => router.push(countryHref(c.code) as never)} />
              ))}
            </Row>
            <PointList items={['Pronunciations are rough guides for English speakers; the capital letters show the stressed syllable.', 'Can’t get a sound right? Show the phrase written down. A translation app with offline downloads helps for longer conversations.']} />
          </>
        }>
        <Row style={{ gap: Spacing.two, flexWrap: 'wrap' }}>
          {PHRASE_LANGUAGES.map((x) => (
            <Chip key={x.id} label={x.name} selected={x.id === l.id} onPress={() => pick(x.id)} />
          ))}
        </Row>
        <View style={{ gap: Spacing.one }}>
          <ThemedText style={{ fontSize: 22, lineHeight: 28, fontWeight: '800' }}>
            {l.name} <ThemedText themeColor="textSecondary">· {l.native}</ThemedText>
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {l.tip}
          </ThemedText>
        </View>
        <InfoTable
          head={['English', `In ${l.name}`, 'Sounds like']}
          flex={[1, 1.4, 1.2]}
          rows={PHRASE_ORDER.map(({ key, en }) => {
            const ph = l.phrases[key];
            if (!ph) return null;
            const said = `**${ph.say}**${ph.script && ph.script !== ph.say ? ` · ${ph.script}` : ''}`;
            return [en, said, ph.note ? `${ph.sounds} · ${ph.note}` : ph.sounds];
          }).filter((r): r is string[] => !!r)}
        />
      </ToolPage>
    </Screen>
  );
}
