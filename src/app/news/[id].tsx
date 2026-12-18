import { Link, useLocalSearchParams, type Href } from 'expo-router';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { onPhotoText } from '@/components/photo-scrim';
import { ArticleColumns, Callout, Rich, ToolCards } from '@/components/article-ui';
import { LearnBlockView } from '@/components/learn-ui';
import { CitySection } from '@/components/city-ui';
import { HeroTop, heroUp } from '@/components/hero-top';
import { NewsTiles, newsCoverUrl } from '@/components/news-ui';
import { PhotoCredit } from '@/components/photo-credit';
import { Photo } from '@/components/place-card';
import { heading, ThemedText } from '@/components/themed-text';
import { Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { NEWS, NEWS_TAGS, newsById, newsCover, newsDate, newsPath } from '@/lib/news-data';
import { articleLd, isoDay, usePageMeta } from '@/lib/page-meta';

/** One news post: cover, date and topic, the story in short paragraphs, what to do, sources, then more news. */
export default function NewsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const n = newsById(id);
  const narrow = useWindowDimensions().width < 600;
  usePageMeta(
    n
      ? {
          title: `${n.title} · Travel news`,
          description: n.summary,
          image: newsCoverUrl(n),
          jsonLd: { ...articleLd({ title: n.title, description: n.summary, image: newsCoverUrl(n), path: `/news/${n.id}`, updated: isoDay(n.date) }), '@type': 'NewsArticle', ...(isoDay(n.date) ? { datePublished: isoDay(n.date) } : {}) },
        }
      : null,
  );
  if (!n) {
    return (
      <Screen>
        <ThemedText themeColor="textSecondary">We don&apos;t have that story.</ThemedText>
        <Link href="/resources/news">
          <ThemedText style={{ color: Accent }}>See all travel news →</ThemedText>
        </Link>
      </Screen>
    );
  }
  const cover = newsCover(n);
  return (
    <Screen>
      <View style={heroUp}>
        <Photo id={`news-${n.id}`} url={newsCoverUrl(n, 1280)} icon="📰" height={260} alt={n.title} now hero />
        <HeroTop links={[{ label: '← Resources', href: '/resources/news' }]} title={n.title} />
        <View style={styles.heroText}>
          <ThemedText style={styles.kicker}>
            Travel news · {n.tags.map((t) => NEWS_TAGS[t]).join(' · ')}
          </ThemedText>
          <ThemedText {...heading(1)} style={[styles.heroTitle, narrow && styles.heroTitleSmall]} numberOfLines={3}>
            {n.title}
          </ThemedText>
        </View>
        <PhotoCredit credit={cover.credit} link={`https://commons.wikimedia.org/wiki/File:${encodeURIComponent(cover.file)}`} />
      </View>

      <ArticleColumns
        intro={
          <View style={{ gap: Spacing.three }}>
            <ThemedText type="small" themeColor="textSecondary">
              {newsDate(n)}
            </ThemedText>
            <ThemedText style={styles.dek}>{n.summary}</ThemedText>
          </View>
        }
        glance={[
          { icon: 'calendar', label: 'Reported', value: newsDate(n) },
          { icon: 'clock', label: 'Applies', value: n.when },
          { icon: 'users', label: 'Affects', value: n.who },
          { icon: 'tag', label: 'Topic', value: n.tags.map((t) => NEWS_TAGS[t]).join(', ') },
        ]}
        sections={[
          { id: 'what-happened', heading: 'What happened', body: n.body.map((p, i) => <Rich key={i} text={p} />) },
          { id: 'background', heading: 'Background', body: n.background.map((p, i) => <Rich key={i} text={p} />) },
          { id: 'who-it-affects', heading: 'Who it affects', body: n.affects.map((p, i) => <Rich key={i} text={p} />) },
          {
            id: 'what-to-do',
            heading: 'What to do',
            body: (
              <>
                {n.action ? <Callout kind="tip" title="In short" text={n.action} /> : null}
                <LearnBlockView block={{ kind: 'checklist', items: n.steps }} />
                {n.more ? <ToolCards items={[{ href: n.more.href, icon: 'lightbulb', title: n.more.label, note: 'Our guide goes deeper.' }]} max={1} /> : null}
              </>
            ),
          },
          {
            id: 'sources',
            heading: 'Sources',
            body: (
              <View style={{ gap: 4 }}>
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
            ),
          },
        ]}
        rail={<LatestNews skip={n.id} />}
      />

      <CitySection title="More on this topic" more={{ href: '/resources/news', label: 'View all' }}>
        <NewsTiles posts={[...NEWS.filter((o) => o.id !== n.id && n.tags.some((t) => o.tags.includes(t))), ...NEWS.filter((o) => o.id !== n.id && !n.tags.some((t) => o.tags.includes(t)))].slice(0, 3)} />
      </CitySection>
    </Screen>
  );
}

/** The rail under the glance box: the newest posts as plain links. */
function LatestNews({ skip }: { skip: string }) {
  return (
    <View style={styles.rail}>
      <ThemedText type="smallBold" themeColor="textSecondary" style={styles.railHead}>
        LATEST NEWS
      </ThemedText>
      {NEWS.filter((o) => o.id !== skip)
        .slice(0, 6)
        .map((o) => (
          <Link key={o.id} href={newsPath(o) as Href}>
            <View style={{ gap: 2 }}>
              <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
                {newsDate(o)}
              </ThemedText>
              <ThemedText type="smallBold">{o.title}</ThemedText>
            </View>
          </Link>
        ))}
      <Link href="/resources/news">
        <ThemedText type="small" style={{ color: Accent }}>
          All travel news →
        </ThemedText>
      </Link>
    </View>
  );
}

const styles = StyleSheet.create({
  rail: { gap: Spacing.three, marginTop: Spacing.four },
  railHead: { fontSize: 12, letterSpacing: 0.8 },
  heroText: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: Spacing.four, paddingBottom: Spacing.three, gap: 4 },
  kicker: { color: '#ffffff', fontSize: 13, lineHeight: 16, fontWeight: '700', letterSpacing: 0.6, textTransform: 'uppercase', ...onPhotoText },
  heroTitle: { color: '#ffffff', fontSize: 36, lineHeight: 42, fontWeight: '800', ...onPhotoText },
  heroTitleSmall: { fontSize: 28, lineHeight: 34 },
  dek: { fontSize: 20, lineHeight: 30, fontWeight: '500' },
});
