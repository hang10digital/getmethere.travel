import { Link, type Href } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { learnCover, learnMinutes, type LearnGuide } from '@/lib/rewards-learn';

import { Photo } from './place-card';
import { heading, ThemedText, useHeadingLevel } from './themed-text';
import { Grid } from './ui';

/** How-tos (points or travel) as photo cards: cover, title, one line and the reading time. */
export function LearnTiles({ guides, max = 3, base = '/rewards/learn' }: { guides: LearnGuide[]; max?: number; /** Where each guide's page lives: /rewards/learn (points) or /how-to (travel). */ base?: string }) {
  const theme = useTheme();
  const level = useHeadingLevel();
  return (
    <Grid minWidth={240} max={max} rowGap={Spacing.four}>
      {guides.map((g) => (
        <Link key={g.id} href={`${base}/${g.id}` as Href} asChild>
          <Pressable style={styles.tile}>
            <View style={styles.photo}>
              <Photo id={`learn-${g.id}`} url={learnCover(g, 960)} icon="✈️" height={150} alt={g.title} now />
            </View>
            <View style={{ gap: 2 }}>
              <ThemedText type="smallBold" style={{ fontSize: 16 }} numberOfLines={2} {...heading(level)}>
                {g.title}
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary" numberOfLines={2}>
                {g.blurb}
              </ThemedText>
              <ThemedText type="small" style={{ color: theme.textSecondary, fontSize: 12 }}>
                {learnMinutes(g)} min read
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
