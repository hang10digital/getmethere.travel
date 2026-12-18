import { Link, useLocalSearchParams, type Href } from 'expo-router';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { onPhotoText } from '@/components/photo-scrim';
import { ArticleColumns, articleStyles, sectionId, ToolsEnd } from '@/components/article-ui';
import { HeroTop, heroUp } from '@/components/hero-top';
import { LearnBlockView } from '@/components/learn-ui';
import { LearnTiles } from '@/components/learn-tiles';
import { PhotoCredit } from '@/components/photo-credit';
import { Photo } from '@/components/place-card';
import { heading, ThemedText } from '@/components/themed-text';
import { Screen } from '@/components/ui';
import { CitySection } from '@/components/city-ui';
import { Accent, Spacing } from '@/constants/theme';
import { faqsIn, guideLd, isoDay, usePageMeta } from '@/lib/page-meta';
import { LEARN, learnById, learnCover, learnCoverPage, learnMinutes } from '@/lib/rewards-learn';

/**
 * A points how-to, laid out like the city guides: a cover photo, a quiet line of facts, the text in a
 * reading column with At a glance and a sticky "In this guide" beside it, and the guide built from
 * cards, steps, tables and tips rather than paragraphs. Ends with our tools and the other how-tos.
 */
export default function LearnScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const g = learnById(id);
  const narrow = useWindowDimensions().width < 600;
  usePageMeta(
    g
      ? {
          title: `${g.title} · Points how-to`,
          description: g.blurb,
          image: learnCover(g, 960),
          jsonLd: guideLd({ title: g.title, description: g.blurb, image: learnCover(g, 960), path: `/rewards/learn/${g.id}`, updated: isoDay(g.updated), section: 'Points and miles', faqs: faqsIn(g.sections) }),
        }
      : null,
  );
  if (!g) {
    return (
      <Screen>
        <ThemedText themeColor="textSecondary">We don&apos;t have that guide.</ThemedText>
        <Link href="/rewards">
          <ThemedText style={{ color: Accent }}>See all rewards guides →</ThemedText>
        </Link>
      </Screen>
    );
  }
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
        <Photo id={`learn-${g.id}`} url={learnCover(g)} icon="✈️" height={320} alt={g.title} now hero />
        <HeroTop links={[{ label: '← How-tos', href: '/rewards/learn' }]} title={g.title} />
        <View style={styles.heroText}>
          <ThemedText style={styles.kicker}>Points how-to</ThemedText>
          <ThemedText {...heading(1)} style={[styles.heroTitle, narrow && styles.heroTitleSmall]} numberOfLines={3}>
            {g.title}
          </ThemedText>
        </View>
        <PhotoCredit credit={g.cover.credit} link={learnCoverPage(g)} />
      </View>
      <ThemedText type="small" themeColor="textSecondary" style={{ marginTop: -Spacing.two }}>
        Updated {g.updated} · {learnMinutes(g)} min read
      </ThemedText>

      <ArticleColumns
        intro={<ThemedText style={articleStyles.dek}>{g.blurb}</ThemedText>}
        glance={g.glance}
        sections={sections}
        end={
          <>
            <ToolsEnd items={g.tools} />
            {g.sources?.length ? (
              <View style={{ gap: 4 }}>
                <ThemedText type="smallBold">Sources</ThemedText>
                {g.sources.map((s) => (
                  <Link key={s.url} href={s.url as Href} target="_blank">
                    <ThemedText type="small" style={{ color: Accent }}>
                      {s.label} ↗
                    </ThemedText>
                  </Link>
                ))}
              </View>
            ) : null}
            <ThemedText type="small" themeColor="textSecondary">
              We check these guides against the programs&apos; own pages, but programs change often. Spotted something out of date?{' '}
              <Link href="/support/contact">
                <ThemedText type="small" style={{ color: Accent }}>
                  Tell us
                </ThemedText>
              </Link>
            </ThemedText>
          </>
        }
      />

      <CitySection title="More points how-tos" more={{ href: '/rewards/learn', label: 'View all' }}>
        <LearnTiles guides={[...LEARN.filter((o) => o.id !== g.id && o.section === g.section), ...LEARN.filter((o) => o.section !== g.section)].slice(0, 6)} />
      </CitySection>
    </Screen>
  );
}

const styles = StyleSheet.create({
  heroText: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: Spacing.four, paddingBottom: Spacing.three, gap: 4 },
  kicker: { color: '#ffffff', fontSize: 13, lineHeight: 16, fontWeight: '700', letterSpacing: 0.6, textTransform: 'uppercase', ...onPhotoText },
  heroTitle: { color: '#ffffff', fontSize: 40, lineHeight: 46, fontWeight: '800', ...onPhotoText },
  heroTitleSmall: { fontSize: 30, lineHeight: 36 },
});
