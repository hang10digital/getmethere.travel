import { Link, type Href } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { learnCover } from '@/lib/rewards-learn';
import { NEWS_TAGS, newsCover, newsDate, newsPath, type NewsPost } from '@/lib/news-data';

import { Photo } from './place-card';
import { ThemedText } from './themed-text';
import { Grid } from './ui';

/** A news post's cover URL (Commons, sized like the how-to covers). */
export const newsCoverUrl = (n: NewsPost, width = 960) => learnCover({ cover: newsCover(n) } as Parameters<typeof learnCover>[0], width);

/** News posts as photo cards: cover, date · topic, title, summary. */
export function NewsTiles({ posts, max = 3 }: { posts: NewsPost[]; max?: number }) {
  const theme = useTheme();
  return (
    <Grid minWidth={240} max={max} rowGap={Spacing.four}>
      {posts.map((n) => (
        <Link key={n.id} href={newsPath(n) as Href} asChild>
          <Pressable style={styles.tile} accessibilityLabel={n.title}>
            <View style={styles.photo}>
              <Photo id={`news-${n.id}`} url={newsCoverUrl(n)} icon="📰" height={150} alt={n.title} now />
            </View>
            <View style={{ gap: 2 }}>
              <ThemedText type="small" style={{ color: theme.textSecondary, fontSize: 12, fontWeight: '600' }}>
                {newsDate(n)} · {NEWS_TAGS[n.tags[0]]}
              </ThemedText>
              <ThemedText type="smallBold" style={{ fontSize: 16 }} numberOfLines={2}>
                {n.title}
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary" numberOfLines={3}>
                {n.summary}
              </ThemedText>
            </View>
          </Pressable>
        </Link>
      ))}
    </Grid>
  );
}

const styles = StyleSheet.create({
  tile: { gap: Spacing.two },
  photo: { borderRadius: 14, overflow: 'hidden' },
});
