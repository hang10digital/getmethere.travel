import { Link } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { IdeaCard, RewardsTile } from '@/components/award-ui';
import { CitySection } from '@/components/city-ui';
import { DealCard, SampleNote } from '@/components/deal-card';
import { HotelTabs } from '@/components/hotel-tabs';
import { CardGrid } from '@/components/place-card';
import { ThemedText } from '@/components/themed-text';
import { Chip, Grid, Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { openPartner } from '@/lib/affiliate';
import { AWARD_IDEAS } from '@/lib/award-ideas';
import { centsPerPoint, SAMPLE_AWARD_STAYS, STAY_VERDICT_TEXT, stayVerdict, type AwardStay } from '@/lib/award-stays';
import { cityKeyOf, citySlug, placeId, placeKeyOf } from '@/lib/discover';
import { townOf, useHomeCity } from '@/lib/hotel-search';
import { stayBooking } from '@/lib/place-booking';
import { centsLabel, pointsLabel } from '@/lib/points';
import { rewardsById, rewardsPrograms, transfersInto, type RewardsProgram } from '@/lib/rewards';
import { selectMyWallet, useStore } from '@/lib/store';
import { currenciesOf, statusIn } from '@/lib/wallet';
import { PointsUpsell } from '@/components/upgrade-card';
import { usePointsAccess } from '@/lib/plan-gates';

const HOTEL_IDEAS = AWARD_IDEAS.filter((i) => i.cabin === 'Hotel');

/**
 * Explore → Hotels → Points: staying on points rather than cash. Sample award stays (home city first),
 * with what each point gets compared with its usual worth; the tricks that stretch hotel points; the
 * hotel programs, yours first; and the card points that move into them.
 */
function HotelPointsScreenBody() {
  const theme = useTheme();
  const wallet = useStore(selectMyWallet);
  const home = useHomeCity();
  const [program, setProgram] = useState<string | null>(null);
  const mineCurrencies = new Set(wallet ? currenciesOf(wallet).map((c) => c.id) : []);
  const hotelPrograms = rewardsPrograms('hotel');
  const yours = hotelPrograms.filter((r) => wallet && statusIn(wallet, r.id));
  const homeKey = cityKeyOf(home) ?? '';
  const nearHome = (s: AwardStay) => !!homeKey && cityKeyOf(s.metro ?? s.city) === homeKey;
  const stays = SAMPLE_AWARD_STAYS.filter((s) => !program || s.program === program).sort(
    (a, b) =>
      Number(nearHome(b)) - Number(nearHome(a)) ||
      Number(!!(wallet && statusIn(wallet, b.program))) - Number(!!(wallet && statusIn(wallet, a.program))) ||
      centsPerPoint(b) - centsPerPoint(a),
  );
  const cards = [...new Map(hotelPrograms.flatMap((h) => transfersInto(h.id).map((t) => [t.from.id, t.from] as const))).values()];

  return (
    <Screen>
      <HotelTabs active="points" intro="Stay on points instead of cash: where hotel points go furthest, the tricks that stretch them, and the programs behind them. Checked December 2026." />

      {yours.length ? (
        <CitySection title="Your hotel programs" note="From your wallet. Stays at these chains earn you points and perks.">
          <Grid minWidth={240} max={3}>
            {yours.map((r) => (
              <RewardsTile key={r.id} r={r} />
            ))}
          </Grid>
        </CitySection>
      ) : null}

      <CitySection
        title={home ? `Award stays, ${townOf(home)} first` : 'Award stays worth a look'}
        note="What a night usually costs in points, and what each point gets you compared with cash.">
        <View style={styles.chips}>
          <Chip label="All programs" selected={!program} onPress={() => setProgram(null)} />
          {hotelPrograms.map((r) => (
            <Chip key={r.id} label={r.name} selected={program === r.id} onPress={() => setProgram(program === r.id ? null : r.id)} />
          ))}
        </View>
        <SampleNote>Samples to show how this works: typical points and cash prices, not live rates. Points prices move with dates (Hyatt’s least), so check yours on the hotel’s site.</SampleNote>
        <CardGrid>
          {stays.map((s) => (
            <AwardStayCard key={s.id} stay={s} mine={!!(wallet && statusIn(wallet, s.program))} />
          ))}
        </CardGrid>
      </CitySection>

      <CitySection title="Ways to stretch hotel points">
        <Grid minWidth={320} max={3} rowGap={Spacing.three}>
          {HOTEL_IDEAS.map((i) => (
            <IdeaCard key={i.id} idea={i} mine={mineCurrencies} />
          ))}
          <Link href="/rewards/tools/award-value" asChild>
            <Pressable style={StyleSheet.flatten([styles.hub, { backgroundColor: theme.backgroundElement }])}>
              <ThemedText type="smallBold" style={{ fontSize: 16 }}>
                Is this stay worth the points? →
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                Put in the cash rate and the points price, and see what each point gets you.
              </ThemedText>
            </Pressable>
          </Link>
        </Grid>
      </CitySection>

      <CitySection title="Hotel programs" more={{ href: '/rewards', label: 'All rewards programs' }}>
        <Grid minWidth={240} max={3}>
          {hotelPrograms.map((r) => (
            <RewardsTile key={r.id} r={r} />
          ))}
        </Grid>
      </CitySection>

      {cards.length ? (
        <CitySection title="Card points that move to hotels" note="Bank points you can move into a hotel program when a stay needs a top-up.">
          <Grid minWidth={240} max={3}>
            {cards.map((r: RewardsProgram) => (
              <RewardsTile key={r.id} r={r} />
            ))}
          </Grid>
        </CitySection>
      ) : null}
      <View />
    </Screen>
  );
}

/** A sample award stay: the hotel, points a night, its usual cash rate, and whether points are a good use. */
function AwardStayCard({ stay: s, mine }: { stay: AwardStay; mine: boolean }) {
  const p = rewardsById(s.program);
  const verdict = stayVerdict(s);
  const booking = stayBooking({ name: s.name, where: `${s.city}, ${s.country}`, placeKey: placeKeyOf(s.name, s.city) });
  const key = placeKeyOf(s.name, s.city);
  return (
    <DealCard
      id={s.id}
      photoOf={s.name}
      place={{ title: s.name, location: s.city, category: 'stay', subtype: 'hotel' }}
      icon="🏨"
      kicker={`${s.city} · ${p?.name ?? s.program}`}
      badge="Sample"
      title={s.name}
      price={`${pointsLabel(s.points)} pts`}
      priceNote="a night"
      facts={[`Cash is often about $${pointsLabel(s.cash)} a night, so ${centsLabel(centsPerPoint(s))} a point`, s.note]}
      extra={
        <ThemedText type="small" style={{ color: verdict === 'cash' ? undefined : Accent, fontWeight: '600' }} themeColor={verdict === 'cash' ? 'textSecondary' : undefined}>
          {STAY_VERDICT_TEXT[verdict]}
          {mine ? ' · You’re a member' : ''}
        </ThemedText>
      }
      book={booking ? { label: 'Cash prices', onPress: () => openPartner(booking.url, 'hotels') } : undefined}
      tripTitle={`${s.city} trip`}
      items={[{ category: 'stay', subtype: 'hotel', title: s.name, day: null, time: null, details: { location: `${s.city}, ${s.country}` } }]}
      save={{ kind: 'place', key, name: s.name, category: 'stay', subtype: 'hotel', location: s.city }}
      heart={{ kind: 'place', key, name: s.name, category: 'stay', subtype: 'hotel', location: s.city }}
      href={{
        pathname: '/places/[city]/[place]',
        params: { city: citySlug(cityKeyOf(s.city) ?? s.city), place: placeId(s.name), name: s.name, cat: 'stay', sub: 'hotel', where: s.city },
      }}
    />
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  hub: { borderRadius: 14, padding: Spacing.three, gap: 4, height: '100%' },
});

/** Points tools come with Explorer and Jetsetter (src/lib/plan-gates.ts); everyone else sees what they'd get. */
export default function HotelPointsScreen() {
  const access = usePointsAccess();
  if (access) return <HotelPointsScreenBody />;
  return (
    <Screen>
      <HotelTabs active="points" intro="Stay on points instead of cash: where hotel points go furthest, the tricks that stretch them, and the programs behind them." />
      {access === false ? <PointsUpsell /> : null}
    </Screen>
  );
}
