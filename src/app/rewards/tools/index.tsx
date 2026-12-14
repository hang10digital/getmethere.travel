import { Link, useLocalSearchParams, type Href } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { CitySection } from '@/components/city-ui';
import { LearnTiles } from '@/components/learn-tiles';
import { LineIcon } from '@/components/line-icon';
import { ThemedText } from '@/components/themed-text';
import { Grid, Screen } from '@/components/ui';
import { PointsUpsell } from '@/components/upgrade-card';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { usePageMeta } from '@/lib/page-meta';
import { usePointsAccess } from '@/lib/plan-gates';
import { POINTS_TOOLS, pointsToolHref, type PointsTool } from '@/lib/points-tools';
import { learnById, type LearnGuide } from '@/lib/rewards-learn';

/**
 * The points tools hub: a card for each tool, each opening its own page. Open to everyone; the
 * calculators on the tool pages come with Explorer, Jetsetter and Professional. An old
 * `?program=<rewards id>` link carries on to the tools that use it.
 */
export default function PointsToolsHub() {
  const { program } = useLocalSearchParams<{ program?: string }>();
  const access = usePointsAccess();
  usePageMeta({
    title: 'Points tools and calculators',
    description: 'Free-to-read points tools: is this award worth it, a transfer calculator for card points, what your points are worth, a status calculator and our point values chart.',
  });
  const guides = ['basics', 'worth', 'transfers'].map(learnById).filter((g): g is LearnGuide => g !== null);
  return (
    <Screen>
      <Link href="/rewards">
        <ThemedText type="small" themeColor="textSecondary">
          ← Rewards
        </ThemedText>
      </Link>
      <View style={{ gap: Spacing.one, maxWidth: 720 }}>
        <ThemedText type="title">Points tools</ThemedText>
        <ThemedText themeColor="textSecondary">Quick answers before you book with points or move them. Each tool has its own page, with how to use it and the guides that go with it.</ThemedText>
      </View>
      <Grid minWidth={300} max={3} rowGap={Spacing.three}>
        {POINTS_TOOLS.map((t) => (
          <ToolTile key={t.slug} tool={t} program={t.takes ? program : undefined} />
        ))}
      </Grid>
      {access === false ? <PointsUpsell /> : null}
      <CitySection title="Guides to go with them" more={{ href: '/rewards', label: 'All rewards guides' }}>
        <LearnTiles guides={guides} />
      </CitySection>
    </Screen>
  );
}

function ToolTile({ tool, program }: { tool: PointsTool; program?: string }) {
  const theme = useTheme();
  return (
    <Link href={pointsToolHref(tool.slug, program) as Href} asChild>
      <Pressable style={StyleSheet.flatten([styles.tile, { backgroundColor: theme.backgroundElement }])}>
        <View style={[styles.disc, { backgroundColor: theme.background }]}>
          <LineIcon name={tool.icon} color={Accent} size={22} />
        </View>
        <ThemedText type="smallBold" style={{ fontSize: 18 }}>
          {tool.title}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary" style={{ flexGrow: 1 }}>
          {tool.note}
        </ThemedText>
        <ThemedText type="smallBold" style={{ color: Accent }}>
          Open the tool →
        </ThemedText>
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  tile: { borderRadius: 16, padding: Spacing.four, gap: Spacing.two, height: '100%' },
  disc: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', marginBottom: Spacing.one },
});
