import { Link, type Href } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { RewardsTile } from '@/components/award-ui';
import { InfoTable } from '@/components/article-ui';
import { CardGuideTiles } from '@/components/card-guide-tiles';
import { JumpMenu } from '@/components/jump-menu';
import { LookGroup } from '@/components/look-group';
import { CitySection } from '@/components/city-ui';
import { LearnTiles } from '@/components/learn-tiles';
import { LineIcon } from '@/components/line-icon';
import { ThemedText } from '@/components/themed-text';
import { Grid } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { CARD_GUIDES } from '@/lib/card-guides';
import { POINTS_TOOLS, pointsToolHref } from '@/lib/points-tools';
import { fullName, rewardsById, rewardsHref, rewardsPrograms } from '@/lib/rewards';
import { ALLIANCES, BANK_SHORT, banksForAlliance, HOTEL_ROWS } from '@/lib/rewards-overviews';
import { LEARN } from '@/lib/rewards-learn';

export type RewardsScope = 'flights' | 'hotels';

const HOW_TOS: Record<'airline' | 'hotel', string[]> = {
  airline: ['basics', 'award-seats', 'transfers'],
  hotel: ['hotel-points', 'status', 'transfers'],
};

/**
 * Explore → Rewards → Airlines or Hotels: the program guides as cards, then the co-brand cards that
 * earn them, three how-tos and the points tools in one row.
 */
export function ProgramsTab({ kind }: { kind: 'airline' | 'hotel' }) {
  const programs = rewardsPrograms(kind);
  const cards = CARD_GUIDES.filter((g) => g.kind === kind);
  const howTos = HOW_TOS[kind].map((id) => LEARN.find((g) => g.id === id)).filter((g): g is (typeof LEARN)[number] => !!g);
  return (
    <>
      <JumpMenu />
      {/* A headline so you know what the grid is (Mark, 2026-12-16). */}
      <CitySection
        title={kind === 'airline' ? 'Airline rewards programs' : 'Hotel rewards programs'}
        note={kind === 'airline' ? 'Tap a program for how to earn, what status brings and the best ways to spend miles.' : 'Tap a program for status by nights, how far points go and the free-night rules.'}>
        <LookGroup>
          <Grid minWidth={240} max={3}>
            {programs.map((r) => (
              <RewardsTile key={r.id} r={r} />
            ))}
          </Grid>
        </LookGroup>
      </CitySection>
      {kind === 'airline' ? <AlliancesSection /> : <HotelCompareSection />}
      <CitySection
        title={kind === 'airline' ? 'Airline credit cards' : 'Hotel credit cards'}
        note={kind === 'airline' ? 'Free bags, companion seats and lounges with one airline.' : 'Yearly free nights and status with one hotel group.'}
        more={{ href: '/rewards/cards', label: 'Compare all cards' }}>
        <LookGroup>
          <CardGuideTiles guides={cards} />
        </LookGroup>
      </CitySection>
      <CitySection title="How-tos" note="Short, visual guides to getting more from your points." more={{ href: '/rewards/learn', label: 'View all' }}>
        <LearnTiles guides={howTos} />
      </CitySection>
      <ToolsRow />
    </>
  );
}

/** Airline tab: the three alliances, the miles that book them and the bank points that reach those miles. */
function AlliancesSection() {
  return (
    <CitySection title="The three alliances" note="Fly one airline, book with another’s miles: alliance partners share award seats.">
      <InfoTable
        head={['Alliance', 'Airlines you’ll fly', 'Miles that book it well', 'Bank points that get you there']}
        flex={[0.55, 1.4, 1.3, 0.9]}
        rows={ALLIANCES.map((a) => [
          `**${a.name}**`,
          a.members.join(', '),
          a.programs.map(programLabel).join(', '),
          banksForAlliance(a).map((b) => BANK_SHORT[b]).join(', '),
        ])}
        note={ALLIANCES.map((a) => `${a.name}: ${a.note}`).join(' ')}
      />
    </CitySection>
  );
}

/** Hotel tab: the big programs side by side. */
function HotelCompareSection() {
  return (
    <CitySection title="Hotel programs side by side" note="How far points go, the free-night rules, what top status takes and when points expire.">
      <InfoTable
        head={['Program', 'Points go', 'Free nights', 'Top status', 'Points expire']}
        flex={[0.75, 1, 1.5, 1.1, 1]}
        rows={HOTEL_ROWS.map((h) => {
          const r = rewardsById(h.id);
          const top = r?.tiers?.[r.tiers.length - 1];
          return [
            r ? `[${fullName(r)}](${rewardsHref(r.id)})` : h.id,
            h.worth,
            h.free,
            top ? `${top.name}: ${top.needs}` : '–',
            h.expiry,
          ];
        })}
        note="Most programs keep points alive with any earning or spending, including a card purchase. Checked December 2026."
      />
    </CitySection>
  );
}

/** A program's name, linked to its guide when we have one. */
function programLabel(p: string) {
  const r = rewardsById(p);
  return r ? `[${fullName(r)}](${rewardsHref(r.id)})` : p.charAt(0).toUpperCase() + p.slice(1);
}

/** The bank points programs (Chase, Amex, Capital One, Citi, Bilt), for the top of the Cards tab. */
export function BankPrograms() {
  return (
    <LookGroup>
      <Grid minWidth={280} max={3} rowGap={Spacing.two}>
        {rewardsPrograms('card').map((r) => (
          <RewardsTile key={r.id} r={r} />
        ))}
      </Grid>
    </LookGroup>
  );
}

export function ToolsRow() {
  return (
    <CitySection title="Tools" note="Quick answers before you book with points or move them." more={{ href: '/rewards/tools', label: 'View all' }}>
      <Grid minWidth={200} max={5} rowGap={Spacing.three}>
        {POINTS_TOOLS.map((t) => (
          <ToolCard key={t.slug} title={t.title} note={t.note} icon={t.icon} href={pointsToolHref(t.slug) as Href} />
        ))}
      </Grid>
    </CitySection>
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

/** A quiet pointer from the Points tabs to Explore → Rewards, where the programs, tools and how-tos live. */
export function RewardsPointer({ scope }: { scope: RewardsScope }) {
  return (
    <Link href={scope === 'flights' ? '/rewards/airlines' : '/rewards/hotels'}>
      <ThemedText type="small" style={{ color: Accent }}>
        Programs, cards, calculators and how-tos are under Rewards →
      </ThemedText>
    </Link>
  );
}

const styles = StyleSheet.create({
  tool: { borderRadius: 16, padding: Spacing.three, gap: Spacing.one, height: '100%' },
  disc: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', marginBottom: 2 },
});
