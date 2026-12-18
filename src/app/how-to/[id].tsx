import { JumpMenu } from '@/components/jump-menu';
import { Link, useLocalSearchParams, type Href } from 'expo-router';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { onPhotoText } from '@/components/photo-scrim';
import { ArticleColumns, articleStyles, sectionId, ToolsEnd } from '@/components/article-ui';
import { AmazonNote, GearPicks } from '@/components/gear-picks';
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
import { learnCover, learnCoverPage, learnMinutes } from '@/lib/rewards-learn';
import { howtoById, howtoKind, howtoTab, TRAVEL_HOWTOS } from '@/lib/travel-howtos';
import { SomethingWrong } from '@/components/something-wrong';

/**
 * A travel how-to (insurance, passports, delays, money abroad…), laid out exactly like the points how-tos:
 * cover photo, a quiet line of facts, the reading column with At a glance and a sticky "In this guide",
 * blocks rather than paragraphs. Ends with our tools and more how-tos from the same group.
 */
export default function HowtoScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const g = howtoById(id);
  const narrow = useWindowDimensions().width < 600;
  usePageMeta(
    g
      ? {
          title: `${g.title} · Travel how-to`,
          description: g.blurb,
          image: learnCover(g, 960),
          jsonLd: guideLd({ title: g.title, description: g.blurb, image: learnCover(g, 960), path: `/how-to/${g.id}`, updated: isoDay(g.read ?? g.checked ?? g.updated), section: howtoTab(g.group).label, faqs: faqsIn(g.sections) }),
        }
      : null,
  );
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
  const tab = howtoTab(g.group);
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
        <Photo id={`howto-${g.id}`} url={learnCover(g)} icon="✈️" height={320} alt={g.title} now hero />
        <HeroTop links={[{ label: `← ${tab.label}`, href: tab.href }]} title={g.title} />
        <View style={styles.heroText}>
          <ThemedText style={styles.kicker}>{tab.kicker}</ThemedText>
          <ThemedText {...heading(1)} style={[styles.heroTitle, narrow && styles.heroTitleSmall]} numberOfLines={3}>
            {g.title}
          </ThemedText>
        </View>
        <PhotoCredit credit={g.cover.credit} link={learnCoverPage(g)} />
      </View>
      <ThemedText type="small" themeColor="textSecondary" style={{ marginTop: -Spacing.two }}>
        Checked {g.read ? readDay(g.read) : g.checked} · {learnMinutes(g)} min read
      </ThemedText>
      {g.group === 'gear' ? <AmazonNote /> : null}

      <ArticleColumns
        intro={<ThemedText style={articleStyles.dek}>{g.blurb}</ThemedText>}
        glance={g.glance}
        sections={sections}
        end={
          <>
            <GearPicks pageKey={g.id} />
            <ToolsEnd items={g.tools} />
            {g.sources?.length ? (
              <View style={{ gap: 4 }}>
                <ThemedText type="smallBold">Sources{g.read ? ` (read ${readDay(g.read)})` : ''}</ThemedText>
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
              We check these against official sources (governments, regulators, airlines), but rules change. This is general information, not legal or medical advice. Spotted something out of date?{' '}
              <Link href="/support/contact">
                <ThemedText type="small" style={{ color: Accent }}>
                  Tell us
                </ThemedText>
              </Link>
            </ThemedText>
          </>
        }
      />

      <CitySection title={tab.more} more={{ href: tab.href, label: `All ${tab.label.toLowerCase()}` }}>
        <LearnTiles base="/how-to" guides={[...TRAVEL_HOWTOS.filter((o) => o.id !== g.id && o.group === g.group), ...TRAVEL_HOWTOS.filter((o) => o.group !== g.group && howtoTab(o.group).href === tab.href)].slice(0, 6)} />
      </CitySection>
      <SomethingWrong record={{ kind: howtoKind(g), key: g.id, label: g.title }} />
      <JumpMenu />
    </Screen>
  );
}

/** "2026-12-18" → "18 Dec 2026". */
const readDay = (iso: string) => {
  const d = new Date(`${iso}T12:00:00Z`);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
};

const styles = StyleSheet.create({
  heroText: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: Spacing.four, paddingBottom: Spacing.three, gap: 4 },
  kicker: { color: '#ffffff', fontSize: 13, lineHeight: 16, fontWeight: '700', letterSpacing: 0.6, textTransform: 'uppercase', ...onPhotoText },
  heroTitle: { color: '#ffffff', fontSize: 40, lineHeight: 46, fontWeight: '800', ...onPhotoText },
  heroTitleSmall: { fontSize: 30, lineHeight: 36 },
});
