import { Link, useLocalSearchParams, type Href } from 'expo-router';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { Callout, Rich, ToolCards } from '@/components/article-ui';
import { CitySection } from '@/components/city-ui';
import { HeroTop, heroUp } from '@/components/hero-top';
import { NewsTiles, newsCoverUrl } from '@/components/news-ui';
import { PhotoCredit } from '@/components/photo-credit';
import { Photo } from '@/components/place-card';
import { ThemedText } from '@/components/themed-text';
import { Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { NEWS, NEWS_TAGS, newsById, newsCover, newsDate } from '@/lib/news-data';
import { usePageMeta } from '@/lib/page-meta';

/** One news post: cover, date and topic, the story in short paragraphs, what to do, sources, then more news. */
export default function NewsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const n = newsById(id);
  const narrow = useWindowDimensions().width < 600;
  usePageMeta(n ? { title: `${n.title} · Travel news`, description: n.summary, image: newsCoverUrl(n) } : null);
  if (!n) {
    return (
      <Screen>
        <ThemedText themeColor="textSecondary">We don&apos;t have that story.</ThemedText>
        <Link href="/resources?show=news">
          <ThemedText style={{ color: Accent }}>See all travel news →</ThemedText>
        </Link>
      </Screen>
    );
  }
  const cover = newsCover(n);
  return (
    <Screen>
      <View style={heroUp}>
        <Photo id={`news-${n.id}`} url={newsCoverUrl(n, 1280)} icon="📰" height={260} now />
        <HeroTop links={[{ label: '← Resources', href: '/resources?show=news' }]} title={n.title} />
        <View style={styles.heroText}>
          <ThemedText style={styles.kicker}>
            Travel news · {n.tags.map((t) => NEWS_TAGS[t]).join(' · ')}
          </ThemedText>
          <ThemedText style={[styles.heroTitle, narrow && styles.heroTitleSmall]} numberOfLines={3}>
            {n.title}
          </ThemedText>
        </View>
        <PhotoCredit credit={cover.credit} link={`https://commons.wikimedia.org/wiki/File:${encodeURIComponent(cover.file)}`} />
      </View>

      <View style={styles.column}>
        <ThemedText type="small" themeColor="textSecondary">
          {newsDate(n)}
        </ThemedText>
        <ThemedText style={styles.dek}>{n.summary}</ThemedText>
        {n.body.map((p, i) => (
          <Rich key={i} text={p} />
        ))}
        {n.action ? <Callout kind="tip" title="What to do" text={n.action} /> : null}
        {n.more ? <ToolCards items={[{ href: n.more.href, icon: 'lightbulb', title: n.more.label, note: 'Our guide goes deeper.' }]} max={1} /> : null}
        <View style={{ gap: 4 }}>
          <ThemedText type="smallBold">Sources</ThemedText>
          {n.sources.map((s) => (
            <Link key={s.url} href={s.url as Href} target="_blank">
              <ThemedText type="small" style={{ color: Accent }}>
                {s.label} ↗
              </ThemedText>
            </Link>
          ))}
          <ThemedText type="small" themeColor="textSecondary" style={{ marginTop: Spacing.two }}>
            Written by getmethere from the sources above. Things change after we publish, so check with the airline or government before you travel.
          </ThemedText>
        </View>
      </View>

      <CitySection title="More travel news" more={{ href: '/resources?show=news', label: 'All news' }}>
        <NewsTiles posts={NEWS.filter((o) => o.id !== n.id).slice(0, 3)} />
      </CitySection>
    </Screen>
  );
}

const styles = StyleSheet.create({
  heroText: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: Spacing.four, gap: 4 },
  kicker: { color: '#ffffff', fontSize: 13, lineHeight: 16, fontWeight: '700', letterSpacing: 0.6, textTransform: 'uppercase', opacity: 0.9 },
  heroTitle: { color: '#ffffff', fontSize: 36, lineHeight: 42, fontWeight: '800' },
  heroTitleSmall: { fontSize: 28, lineHeight: 34 },
  column: { maxWidth: 720, gap: Spacing.three },
  dek: { fontSize: 20, lineHeight: 30, fontWeight: '500' },
});
