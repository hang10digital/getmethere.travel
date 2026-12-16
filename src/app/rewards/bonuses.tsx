import { Link } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Callout, InfoTable } from '@/components/article-ui';
import { CardGuideTiles } from '@/components/card-guide-tiles';
import { CitySection } from '@/components/city-ui';
import { RewardsTabs } from '@/components/rewards-tabs';
import { ThemedText } from '@/components/themed-text';
import { Grid, Screen } from '@/components/ui';
import { Accent, AccentTint, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { CARD_GUIDES } from '@/lib/card-guides';
import { CARD_OFFERS, currentOffer, shortDate } from '@/lib/card-offers';
import { usePageMeta } from '@/lib/page-meta';
import { partnerOf } from '@/lib/rewards';
import { BANK_SHORT } from '@/lib/rewards-overviews';
import { BONUS_PATTERNS, BONUSES_CHECKED, bonusesStale, daysLeft, liveBonuses, recentBonuses, type TransferBonus } from '@/lib/transfer-bonuses';

/**
 * Explore → Rewards → Bonuses: transfer bonuses on now (hidden the day after they end), card welcome
 * offers with an end date, bonuses that just ended and how often each comes round. Refreshed in the
 * weekly slot; the page says when it was last checked.
 */
export default function BonusesScreen() {
  usePageMeta({
    title: 'Current transfer bonuses and card offers',
    description: 'Transfer bonuses from Chase, Amex, Capital One, Citi and Bilt that are on right now, with end dates, plus card welcome offers ending soon.',
  });
  const live = liveBonuses();
  const recent = recentBonuses().slice(0, 10);
  const ending = CARD_GUIDES.filter((g) => CARD_OFFERS[g.id]?.ends && currentOffer(g.id)).sort((a, b) => (CARD_OFFERS[a.id]!.ends! < CARD_OFFERS[b.id]!.ends! ? -1 : 1));

  return (
    <Screen>
      <RewardsTabs active="bonuses" intro={`Transfer bonuses on right now, and card offers with a deadline. Checked ${shortDate(BONUSES_CHECKED)}; we check every week.`} />
      {bonusesStale() ? <Callout kind="warn" title="Due a fresh check" text="It’s been more than 10 days since we checked. Ended bonuses are already hidden, but new ones may be missing." /> : null}

      <CitySection title="Transfer bonuses on now" note="Extra points when you move bank points to a partner. A 40% bonus turns 10,000 points into 14,000.">
        {live.length ? (
          <Grid minWidth={260} max={3} rowGap={Spacing.three}>
            {live.map((b) => (
              <BonusCard key={`${b.from}-${b.to}`} b={b} />
            ))}
          </Grid>
        ) : (
          <ThemedText themeColor="textSecondary">No transfer bonuses are on right now. They come round a few times a year; see the history below.</ThemedText>
        )}
      </CitySection>

      <Callout
        kind="tip"
        title="Only move points for a trip you’ve found"
        text="A bonus is only worth it if you’ll use the miles. Find the award seat first, then transfer. Points sitting in an airline program can lose value when it raises prices."
      />

      {ending.length ? (
        <CitySection title="Card offers with a deadline" note="Welcome offers the issuer says end on a set date. Soonest first." more={{ href: '/rewards/cards', label: 'All card offers' }}>
          <CardGuideTiles guides={ending} offers />
        </CitySection>
      ) : null}

      <CitySection title="Recently ended" note="What came round lately: a guide to what to expect.">
        <InfoTable
          head={['From', 'To', 'Bonus', 'Ended']}
          rows={recent.map((b) => [BANK_SHORT[b.from], partnerLabel(b.to), `${b.bonus}%`, shortDate(b.ends)])}
        />
      </CitySection>

      <CitySection title="How often they come round" note="From the bonus history for the most popular pairs.">
        <InfoTable head={['From', 'To', 'Usual bonus', 'How often']} rows={BONUS_PATTERNS.map((p) => [BANK_SHORT[p.from], partnerLabel(p.to), p.usual, p.often])} />
      </CitySection>

      <ThemedText type="small" themeColor="textSecondary">
        Always check the bonus on your bank’s transfer page before you move points: terms, dates and minimum transfers can differ. <Link href="/rewards/transfers"><ThemedText type="small" style={{ color: Accent }}>See every transfer partner →</ThemedText></Link>
      </ThemedText>
    </Screen>
  );
}

function partnerLabel(to: string) {
  const p = partnerOf(to);
  return p.href ? `[${p.name}](${p.href})` : p.name;
}

function BonusCard({ b }: { b: TransferBonus }) {
  const theme = useTheme();
  const left = daysLeft(b);
  const p = partnerOf(b.to);
  return (
    <View style={[styles.card, { borderColor: theme.backgroundSelected }]}>
      <View style={[styles.badge, { backgroundColor: AccentTint }]}>
        <ThemedText type="smallBold" style={{ color: Accent, fontSize: 22 }}>
          +{b.bonus}%
        </ThemedText>
      </View>
      <ThemedText type="smallBold" style={{ fontSize: 17 }}>
        {BANK_SHORT[b.from]} → {p.name}
      </ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        Ends {shortDate(b.ends)} · {left === 0 ? 'last day' : `${left} day${left === 1 ? '' : 's'} left`}
        {b.usual ? ` · usually ${b.usual}` : ''}
      </ThemedText>
      {b.note ? <ThemedText type="small">{b.note}</ThemedText> : null}
      {p.href ? (
        <Link href={p.href as never}>
          <ThemedText type="small" style={{ color: Accent }}>
            What {p.name} is good for →
          </ThemedText>
        </Link>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: 16, padding: Spacing.three, gap: Spacing.one, height: '100%' },
  badge: { alignSelf: 'flex-start', borderRadius: 10, paddingHorizontal: Spacing.three, paddingVertical: Spacing.one, marginBottom: Spacing.one },
});
