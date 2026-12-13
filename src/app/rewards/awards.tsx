import { Link } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { CitySection } from '@/components/city-ui';
import { ThemedText } from '@/components/themed-text';
import { Grid, Screen } from '@/components/ui';
import { MarkLogo } from '@/components/wallet-ui';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { AWARD_IDEAS, AWARD_TOOLS, openExternal, type AwardIdea } from '@/lib/award-ideas';
import { fullName, rewardsById, rewardsHref, rewardsMark, transfersInto } from '@/lib/rewards';
import { selectMyWallet, useStore } from '@/lib/store';
import { currenciesOf } from '@/lib/wallet';

/**
 * Points deals: the award trips that tend to give the most for your points, and the tools that find
 * the actual seats. Ideas first, each with the program that books it and the card points that move in
 * (the reader's own cards marked).
 */
export default function AwardDealsScreen() {
  const wallet = useStore(selectMyWallet);
  const mine = new Set(wallet ? currenciesOf(wallet).map((c) => c.id) : []);
  return (
    <Screen>
      <Link href="/rewards">
        <ThemedText type="small" themeColor="textSecondary">
          ← Rewards
        </ThemedText>
      </Link>
      <View style={{ gap: Spacing.one }}>
        <ThemedText type="title">Points deals</ThemedText>
        <ThemedText themeColor="textSecondary" style={{ maxWidth: 760 }}>
          The trips where points go furthest, checked December 2026. Award seats come and go, so search for your dates before you move any points.
        </ThemedText>
      </View>

      <CitySection title="Find award seats" note="These tools search many programs at once for real seats on your dates.">
        <Grid minWidth={240} max={3} rowGap={Spacing.three}>
          {AWARD_TOOLS.map((t) => (
            <ToolTile key={t.id} name={t.name} note={t.note} url={t.url} />
          ))}
        </Grid>
      </CitySection>

      <CitySection title="Where points go furthest">
        <Grid minWidth={320} max={3} rowGap={Spacing.three}>
          {AWARD_IDEAS.map((i) => (
            <IdeaCard key={i.id} idea={i} mine={mine} />
          ))}
        </Grid>
      </CitySection>

      <View style={styles.links}>
        <Link href="/rewards/tools">
          <ThemedText type="small" style={{ color: Accent }}>
            Points tools →
          </ThemedText>
        </Link>
        <Link href="/rewards/learn/award-seats">
          <ThemedText type="small" style={{ color: Accent }}>
            How to find award seats →
          </ThemedText>
        </Link>
        <Link href="/flights">
          <ThemedText type="small" style={{ color: Accent }}>
            Cash flight deals →
          </ThemedText>
        </Link>
      </View>
    </Screen>
  );
}

function IdeaCard({ idea, mine }: { idea: AwardIdea; mine: Set<string> }) {
  const theme = useTheme();
  const p = rewardsById(idea.program);
  const into = transfersInto(idea.program);
  const yours = into.filter((t) => mine.has(t.from.id));
  return (
    <View style={[styles.card, { borderColor: theme.backgroundSelected }]}>
      <View style={styles.head}>
        <ThemedText type="small" themeColor="textSecondary" style={{ flex: 1 }}>
          {idea.route}
        </ThemedText>
        <View style={[styles.tag, { backgroundColor: theme.backgroundElement }]}>
          <ThemedText type="small">{idea.cabin}</ThemedText>
        </View>
      </View>
      <ThemedText type="smallBold" style={{ fontSize: 17, lineHeight: 23 }}>
        {idea.title}
      </ThemedText>
      {idea.price ? (
        <ThemedText type="smallBold" style={{ color: Accent }}>
          {idea.price}
        </ThemedText>
      ) : null}
      <ThemedText type="small" style={{ lineHeight: 20 }}>
        {idea.why}
      </ThemedText>
      {idea.tip ? (
        <ThemedText type="small" themeColor="textSecondary" style={{ lineHeight: 20 }}>
          {idea.tip}
        </ThemedText>
      ) : null}
      <View style={{ flex: 1 }} />
      {into.length ? (
        <ThemedText type="small" themeColor="textSecondary" numberOfLines={2}>
          {yours.length ? (
            <ThemedText type="small" style={{ color: Accent, fontWeight: '700' }}>
              {`Your ${yours.map((t) => t.from.name).join(', ')} ${yours.length > 1 ? 'move' : 'moves'} here. `}
            </ThemedText>
          ) : null}
          {`Points from ${into.map((t) => `${shortBank(t.from.id)} ${t.ratio}`).join(' · ')}`}
        </ThemedText>
      ) : null}
      {p ? (
        <Link href={rewardsHref(p.id)} asChild>
          <Pressable style={styles.program}>
            <MarkLogo mark={rewardsMark(p)} size={24} />
            <ThemedText type="small" style={{ color: Accent, flex: 1 }} numberOfLines={1}>
              {fullName(p)} guide →
            </ThemedText>
          </Pressable>
        </Link>
      ) : null}
    </View>
  );
}

function ToolTile({ name, note, url }: { name: string; note: string; url: string }) {
  const theme = useTheme();
  return (
    <Pressable accessibilityRole="link" onPress={() => openExternal(url)} style={[styles.tool, { borderColor: theme.backgroundSelected }]}>
      <ThemedText type="smallBold" style={{ fontSize: 16 }}>
        {name} ↗
      </ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        {note}
      </ThemedText>
    </Pressable>
  );
}

const SHORT: Record<string, string> = { 'amex-mr': 'Amex', 'chase-ur': 'Chase', 'capital-one-miles': 'Capital One', 'citi-ty': 'Citi', 'bilt-points': 'Bilt' };
const shortBank = (id: string) => SHORT[id] ?? id;

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: 16, padding: Spacing.three, gap: Spacing.two, height: '100%' },
  head: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  tag: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 },
  program: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, marginTop: Spacing.one },
  tool: { borderWidth: 1, borderRadius: 14, padding: Spacing.three, gap: 4, height: '100%' },
  links: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.three },
});
