import { Image } from '@/components/image';
import { LinearGradient } from 'expo-linear-gradient';
import { Link, type Href } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { newsCoverUrl } from '@/components/news-ui';
import { NEWS_TAGS, newsDate, newsPath, type NewsPost } from '@/lib/news-data';
import { learnCover, learnMinutes } from '@/lib/rewards-learn';
import { COMPARE_GROUPS, compareTopicOf, HOWTO_GROUPS, howtoPath, type TravelHowto } from '@/lib/travel-howtos';

import { ThemedText } from './themed-text';

// How-to and news cards, apart from home-feed.tsx: they bring all the how-to, rewards and news articles
// with them, which pages with only a slider (Flights, Hotels, Rewards...) shouldn't download.

/** A travel how-to as a card, same shape as GuideCard: photo, "Before you go · 4 min read", title, blurb. */
export function HowtoCard({ howto }: { howto: TravelHowto }) {
  const group = COMPARE_GROUPS.includes(howto.group) ? `Compare ${compareTopicOf(howto).title.toLowerCase()}` : (HOWTO_GROUPS.find((g) => g.id === howto.group)?.title ?? 'How-to');
  return (
    <Link href={howtoPath(howto) as Href} asChild>
      <Pressable style={{ gap: Spacing.two }} accessibilityLabel={howto.title}>
        <View style={styles.guidePhoto}>
          <LinearGradient colors={['#0f4a44', '#0E9F8B']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
          <Image source={{ uri: learnCover(howto, 960) }} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} />
        </View>
        <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12, lineHeight: 16, fontWeight: '600' }}>
          {group} · {learnMinutes(howto)} min read
        </ThemedText>
        <ThemedText type="smallBold" style={{ fontSize: 17, lineHeight: 22 }} numberOfLines={1}>
          {howto.title}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary" numberOfLines={2}>
          {howto.blurb}
        </ThemedText>
      </Pressable>
    </Link>
  );
}

/** A travel news post on the Home "Travel news" shelf. */
export function NewsCard({ post }: { post: NewsPost }) {
  return (
    <Link href={newsPath(post) as Href} asChild>
      <Pressable style={{ gap: Spacing.two }} accessibilityLabel={post.title}>
        <View style={styles.guidePhoto}>
          <LinearGradient colors={['#1d2a30', '#3a4f5a']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
          <Image source={{ uri: newsCoverUrl(post) }} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} />
        </View>
        <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12, lineHeight: 16, fontWeight: '600' }}>
          {newsDate(post)} · {NEWS_TAGS[post.tags[0]]}
        </ThemedText>
        <ThemedText type="smallBold" style={{ fontSize: 17, lineHeight: 22 }} numberOfLines={2}>
          {post.title}
        </ThemedText>
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  guidePhoto: { height: 170, borderRadius: 16, overflow: 'hidden' },
});
