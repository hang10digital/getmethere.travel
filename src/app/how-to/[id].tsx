import { Link, useLocalSearchParams } from 'expo-router';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { ArticleColumns, articleStyles, sectionId, ToolsEnd } from '@/components/article-ui';
import { HeroTop, heroUp } from '@/components/hero-top';
import { LearnBlockView } from '@/components/learn-ui';
import { LearnTiles } from '@/components/learn-tiles';
import { PhotoCredit } from '@/components/photo-credit';
import { Photo } from '@/components/place-card';
import { ThemedText } from '@/components/themed-text';
import { Screen } from '@/components/ui';
import { CitySection } from '@/components/city-ui';
import { Accent, Spacing } from '@/constants/theme';
import { usePageMeta } from '@/lib/page-meta';
import { learnCover, learnCoverPage, learnMinutes } from '@/lib/rewards-learn';
import { COMPARE_GROUPS, howtoById, TRAVEL_HOWTOS } from '@/lib/travel-howtos';

/**
 * A travel how-to (insurance, passports, delays, money abroad…), laid out exactly like the points how-tos:
 * cover photo, a quiet line of facts, the reading column with At a glance and a sticky "In this guide",
 * blocks rather than paragraphs. Ends with our tools and more how-tos from the same group.
 */
export default function HowtoScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const g = howtoById(id);
  const narrow = useWindowDimensions().width < 600;
  usePageMeta(g ? { title: `${g.title} · Travel how-to`, description: g.blurb, image: learnCover(g, 960) } : null);
  if (!g) {
    return (
      <Screen>
        <ThemedText themeColor="textSecondary">We don&apos;t have that guide.</ThemedText>
        <Link href="/resources">
          <ThemedText style={{ color: Accent }}>See all travel how-tos →</ThemedText>
        </Link>
      </Screen>
    );
  }
  const compareKind = COMPARE_GROUPS.includes(g.group);
  const sections = g.sections.map((s) => ({
    id: sectionId(s.heading),
    heading: s.heading,
    body: (
      <View style={{ gap: Spacing.three }}>
        {s.blocks.map((b, i) => (
          <LearnBlockView key={i} block={b} />
        ))}
      </View>
    ),
  }));

  return (
    <Screen>
      <View style={heroUp}>
        <Photo id={`howto-${g.id}`} url={learnCover(g)} icon="✈️" height={320} now />
        <HeroTop links={[{ label: compareKind ? '← Compare' : '← How-tos', href: compareKind ? '/resources/compare' : '/resources/how-tos' }]} title={g.title} />
        <View style={styles.heroText}>
          <ThemedText style={styles.kicker}>{g.group === 'compare' ? 'Compare airlines' : g.group === 'services' ? 'Compare' : 'Travel how-to'}</ThemedText>
          <ThemedText style={[styles.heroTitle, narrow && styles.heroTitleSmall]} numberOfLines={3}>
            {g.title}
          </ThemedText>
        </View>
        <PhotoCredit credit={g.cover.credit} link={learnCoverPage(g)} />
      </View>
      <ThemedText type="small" themeColor="textSecondary" style={{ marginTop: -Spacing.two }}>
        Checked {g.checked} · {learnMinutes(g)} min read
      </ThemedText>

      <ArticleColumns
        intro={<ThemedText style={articleStyles.dek}>{g.blurb}</ThemedText>}
        glance={g.glance}
        sections={sections}
        end={
          <>
            <ToolsEnd items={g.tools} />
            <ThemedText type="small" themeColor="textSecondary">
              We check these against official sources (governments, regulators, airlines), but rules change. This is general information, not legal or medical advice. Spotted something out of date?{' '}
              <Link href="/support">
                <ThemedText type="small" style={{ color: Accent }}>
                  Tell us
                </ThemedText>
              </Link>
            </ThemedText>
          </>
        }
      />

      <CitySection title={compareKind ? 'More comparisons' : 'More how-tos'} more={{ href: compareKind ? '/resources/compare' : '/resources/how-tos', label: compareKind ? 'All comparisons' : 'All how-tos' }}>
        <LearnTiles base="/how-to" guides={[...TRAVEL_HOWTOS.filter((o) => o.id !== g.id && o.group === g.group), ...TRAVEL_HOWTOS.filter((o) => o.group !== g.group && COMPARE_GROUPS.includes(o.group) === compareKind)].slice(0, 6)} />
      </CitySection>
    </Screen>
  );
}

const styles = StyleSheet.create({
  heroText: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: Spacing.four, gap: 4 },
  kicker: { color: '#ffffff', fontSize: 13, lineHeight: 16, fontWeight: '700', letterSpacing: 0.6, textTransform: 'uppercase', opacity: 0.9 },
  heroTitle: { color: '#ffffff', fontSize: 40, lineHeight: 46, fontWeight: '800' },
  heroTitleSmall: { fontSize: 30, lineHeight: 36 },
});
