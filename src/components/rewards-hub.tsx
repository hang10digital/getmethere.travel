import { Link, type Href } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { RewardsTile } from '@/components/award-ui';
import { CardGuideTiles } from '@/components/card-guide-tiles';
import { CitySection } from '@/components/city-ui';
import { FilterRow, Pill, SearchBox } from '@/components/explore-ui';
import { LearnTiles } from '@/components/learn-tiles';
import { LineIcon } from '@/components/line-icon';
import { ThemedText } from '@/components/themed-text';
import { Grid } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { airlineInfo } from '@/lib/airline-guide';
import { CARD_GUIDES } from '@/lib/card-guides';
import { norm } from '@/lib/geo';
import { POINTS_TOOLS, pointsToolHref } from '@/lib/points-tools';
import { rewardsPrograms, type RewardsKind, type RewardsProgram } from '@/lib/rewards';
import { LEARN } from '@/lib/rewards-learn';
import { ALLIANCE_NAMES, CARDS, type Alliance } from '@/lib/wallet';

export type RewardsScope = 'flights' | 'hotels';

const LABELS: Record<RewardsKind, string> = { airline: 'Airline', hotel: 'Hotel', card: 'Card' };
/** One kind at a time, with the tab's own kind first and picked to start. */
const ORDER: Record<RewardsScope, RewardsKind[]> = { flights: ['airline', 'card', 'hotel'], hotels: ['hotel', 'card', 'airline'] };
const HOW_TOS: Record<RewardsScope, string[]> = {
  flights: ['basics', 'award-seats', 'status', 'worth', 'transfers', 'hotel-points'],
  hotels: ['hotel-points', 'status', 'worth', 'transfers', 'basics', 'award-seats'],
};
const ALLIANCES = Object.keys(ALLIANCE_NAMES) as Alliance[];

/** The alliance of an airline program, from the first airline it belongs to. */
function allianceOf(r: RewardsProgram): Alliance | undefined {
  return r.airlines?.map((c) => airlineInfo(c)?.alliance).find(Boolean);
}

/**
 * The Rewards tab on Explore → Flights and Hotels: every rewards program as a card you can search and
 * filter (airline, hotel, card, alliance), the points tools in one visible row, then the how-tos and
 * card guides. Flights starts on airline and card programs, Hotels on hotel and card programs.
 */
export function RewardsHub({ scope }: { scope: RewardsScope }) {
  const [kind, setKind] = useState<RewardsKind | null>(ORDER[scope][0]);
  const [alliance, setAlliance] = useState<Alliance | null>(null);
  const [query, setQuery] = useState('');
  const q = norm(query);
  const pick = (k: RewardsKind | null) => {
    setKind(k);
    if (k !== 'airline') setAlliance(null);
  };
  const showAlliances = kind === 'airline';
  const programs = rewardsPrograms()
    .filter(
      (r) =>
        (!kind || r.kind === kind) &&
        (!alliance || (r.kind === 'airline' && allianceOf(r) === alliance)) &&
        (!q || [r.name, r.by, r.unit].some((s) => norm(s).includes(q))),
    )
    // With no kind picked, this tab's programs come first.
    .sort((x, y) => ORDER[scope].indexOf(x.kind) - ORDER[scope].indexOf(y.kind));
  const showCards = !alliance;
  const cardGuides = CARD_GUIDES.filter((g) => {
    if (!showCards) return false;
    const c = CARDS.find((x) => x.id === g.id);
    return c && (!q || norm(`${c.issuer} ${c.name}`).includes(q));
  });
  const howTos = HOW_TOS[scope].map((id) => LEARN.find((g) => g.id === id)).filter((g): g is (typeof LEARN)[number] => !!g).slice(0, 6);

  return (
    <>
      <View style={styles.find}>
        <SearchBox value={query} onChange={setQuery} placeholder="Find a program, e.g. AAdvantage, Bonvoy, Chase" />
        <FilterRow>
          <Pill label="All" selected={!kind} onPress={() => pick(null)} />
          {ORDER[scope].map((k) => (
            <Pill key={k} label={LABELS[k]} selected={kind === k} onPress={() => pick(kind === k ? null : k)} />
          ))}
          {showAlliances ? <View style={styles.sep} /> : null}
          {showAlliances
            ? ALLIANCES.map((a) => <Pill key={a} label={ALLIANCE_NAMES[a]} selected={alliance === a} onPress={() => setAlliance(alliance === a ? null : a)} />)
            : null}
        </FilterRow>
      </View>

      <CitySection title={kind ? `${LABELS[kind]} programs` : 'All programs'} note="Tap one for how it earns, what status brings and the good ways to spend it." more={{ href: '/rewards', label: 'All rewards guides' }}>
        {programs.length ? (
          <Grid minWidth={240} max={3}>
            {programs.map((r) => (
              <RewardsTile key={r.id} r={r} />
            ))}
          </Grid>
        ) : (
          <ThemedText themeColor="textSecondary">No programs match. Try another name or clear a filter.</ThemedText>
        )}
      </CitySection>

      <CitySection title="Tools" note="Quick answers before you book with points or move them." more={{ href: '/rewards/tools', label: 'All points tools' }}>
        <Grid minWidth={200} max={5} rowGap={Spacing.three}>
          {POINTS_TOOLS.map((t) => (
            <ToolCard key={t.slug} title={t.title} note={t.note} icon={t.icon} href={pointsToolHref(t.slug) as Href} />
          ))}
        </Grid>
      </CitySection>

      <CitySection title="How-tos" note="Short, visual guides to getting more from your points." more={{ href: '/rewards', label: 'All how-tos' }}>
        <LearnTiles guides={howTos} />
      </CitySection>

      {cardGuides.length ? (
        <CitySection title="Card guides" note="The big travel cards: what they earn, the fee against the credits, and who they suit.">
          <CardGuideTiles guides={cardGuides} />
        </CitySection>
      ) : null}
    </>
  );
}

function ToolCard({ title, note, icon, href }: { title: string; note: string; icon: React.ComponentProps<typeof LineIcon>['name']; href: Href }) {
  const theme = useTheme();
  return (
    <Link href={href} asChild>
      <Pressable style={StyleSheet.flatten([styles.tool, { backgroundColor: theme.backgroundElement }])}>
        <View style={[styles.disc, { backgroundColor: theme.background }]}>
          <LineIcon name={icon} color={Accent} size={20} />
        </View>
        <ThemedText type="smallBold" numberOfLines={2}>
          {title}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary" numberOfLines={3}>
          {note}
        </ThemedText>
      </Pressable>
    </Link>
  );
}

/** A quiet pointer from the Points tabs to the Rewards tab, where the programs, tools and how-tos now live. */
export function RewardsPointer({ scope }: { scope: RewardsScope }) {
  return (
    <Link href={scope === 'flights' ? '/flights/rewards' : '/hotels/rewards'}>
      <ThemedText type="small" style={{ color: Accent }}>
        Programs, calculators and how-tos are on the Rewards tab →
      </ThemedText>
    </Link>
  );
}

const styles = StyleSheet.create({
  find: { gap: Spacing.two },
  sep: { width: 1, backgroundColor: '#8884', marginHorizontal: Spacing.one },
  tool: { borderRadius: 16, padding: Spacing.three, gap: Spacing.one, height: '100%' },
  disc: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', marginBottom: 2 },
});
