import { Redirect, useLocalSearchParams, type Href } from 'expo-router';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { BackLink } from '@/components/hero-top';
import { ArticleColumns, articleStyles, GlanceBox, PointList, Rich, Steps, ToolsEnd, type ArticleSection } from '@/components/article-ui';
import { CitySection } from '@/components/city-ui';
import { LearnTiles } from '@/components/learn-tiles';
import { LineIcon } from '@/components/line-icon';
import { BestCardTool, StatusTool, TransferTool, ValuesTable, ValueTool, WorthTool } from '@/components/points-tools';
import { heading, ThemedText } from '@/components/themed-text';
import { ToolRail } from '@/components/tools-rail';
import { Screen } from '@/components/ui';
import { PointsUpsell } from '@/components/upgrade-card';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { usePageMeta } from '@/lib/page-meta';
import { usePointsAccess } from '@/lib/plan-gates';
import { POINT_VALUES, STATUS_GOALS } from '@/lib/points';
import { POINTS_TOOLS, pointsToolBySlug, pointsToolHref, type PointsTool } from '@/lib/points-tools';
import { rewardsById } from '@/lib/rewards';
import { learnById, type LearnGuide } from '@/lib/rewards-learn';

/**
 * One points tool on its own page: what it's for, the calculator, how to use it, good to know, and the
 * how-tos that go with it, in the guides' reading layout. The words are open to everyone; the calculator
 * comes with Explorer, Jetsetter and Professional (src/lib/plan-gates.ts, admins too). `?program=<rewards
 * id>` preselects a program, from a program guide.
 */
export default function PointsToolScreen() {
  const { tool: slug, program } = useLocalSearchParams<{ tool: string; program?: string }>();
  const tool = pointsToolBySlug(slug);
  const theme = useTheme();
  const width = useWindowDimensions().width;
  usePageMeta(tool ? { title: `${tool.title} · Points tools`, description: tool.description } : null);
  if (!tool) return <Redirect href="/rewards/tools" />;

  const guides = tool.guides.map(learnById).filter((g): g is LearnGuide => g !== null);
  const sections: ArticleSection[] = [
    { id: 'tool', heading: '', body: <Calculator tool={tool} program={program} /> },
    // Beside the text on wide screens; under the calculator elsewhere, so phones reach the tool first.
    ...(width >= 1000 ? [] : [{ id: 'glance', heading: '', body: <GlanceBox facts={tool.glance} twoUp={width >= 500} /> }]),
    { id: 'how-to-use-it', heading: 'How to use it', body: <Steps items={tool.steps} /> },
    { id: 'good-to-know', heading: 'Good to know', body: <PointList items={tool.tips} icon="info" /> },
  ];
  const others = POINTS_TOOLS.filter((t) => t.slug !== tool.slug).map((t) => ({ href: pointsToolHref(t.slug), icon: t.icon, title: t.title, note: t.note }));

  return (
    <Screen>
      <BackLink parent={{ label: 'Points tools', href: '/rewards/tools' }} title={tool.title} />
      <View style={styles.head}>
        <View style={[styles.disc, width < 600 && styles.discSmall, { backgroundColor: theme.backgroundElement }]}>
          <LineIcon name={tool.icon} color={Accent} size={width < 600 ? 20 : 26} />
        </View>
        <View style={{ gap: 2, flexShrink: 1 }}>
          <ThemedText style={[styles.kicker, { color: theme.textSecondary }]}>Points tool</ThemedText>
          <ThemedText {...heading(1)} type="title" style={width < 600 ? styles.titleSmall : undefined}>
            {tool.title}
          </ThemedText>
        </View>
      </View>

      <ArticleColumns
        intro={<Rich text={tool.intro} style={articleStyles.dek} />}
        glance={width >= 1000 ? tool.glance : undefined}
        sections={sections}
        rail={<ToolRail slug={tool.slug} />}
        end={<ToolsEnd title="More points tools" items={others} />}
      />

      {guides.length ? (
        <CitySection title="Guides to go with it" more={{ href: '/rewards' as Href, label: 'All rewards guides' }}>
          <LearnTiles guides={guides} />
        </CitySection>
      ) : null}
    </Screen>
  );
}

/** The tool itself, or what you'd get with Explorer. Nothing while we check for admin. */
function Calculator({ tool, program }: { tool: PointsTool; program?: string }) {
  const access = usePointsAccess();
  if (access === false) return <PointsUpsell />;
  if (access === null) return null;
  const start = rewardsById(program);
  switch (tool.slug) {
    case 'award-value':
      return <ValueTool start={start} />;
    case 'transfers':
      return <TransferTool start={start?.kind === 'card' ? start.id : undefined} />;
    case 'my-points':
      return <WorthTool start={start && POINT_VALUES[start.id] !== undefined ? start.id : undefined} />;
    case 'status':
      return <StatusTool start={start && STATUS_GOALS[start.id] ? start.id : undefined} />;
    case 'point-values':
      return <ValuesTable />;
    case 'best-card':
      return <BestCardTool />;
  }
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  disc: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  discSmall: { width: 44, height: 44, borderRadius: 22 },
  titleSmall: { fontSize: 32, lineHeight: 38 },
  kicker: { fontSize: 13, lineHeight: 16, fontWeight: '700', letterSpacing: 0.6, textTransform: 'uppercase' },
});
