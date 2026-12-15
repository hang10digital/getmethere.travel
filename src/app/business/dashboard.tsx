import { Image } from '@/components/image';
import { Link, router, type Href } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { change, Sparkline } from '@/components/biz-charts';
import { BusinessLogo, VerifiedTag } from '@/components/business-ui';
import { ThemedText } from '@/components/themed-text';
import { Button, Card, ErrorText, Grid, Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { businessStats, useBusinessLoad, useMyBusinesses, type Business, type Claim } from '@/lib/business';
import { subtypeOf } from '@/lib/item-types';
import { usePageTitle } from '@/lib/nav-trail';
import { selectCurrentUser, useStore } from '@/lib/store';

/** Your businesses: every place you run, with its last 30 days at a glance, and claims still waiting. */
export default function BusinessDashboardList() {
  usePageTitle('Your businesses');
  const user = useStore(selectCurrentUser);
  const mine = useMyBusinesses(user?.id);
  const businesses = mine.data?.businesses ?? [];
  const claims = mine.data?.claims ?? [];

  return (
    <Screen>
      <View style={styles.top}>
        <View style={{ gap: 4, flex: 1, minWidth: 240 }}>
          <ThemedText type="subtitle">Your businesses</ThemedText>
          <ThemedText themeColor="textSecondary">The places you run on getmethere, with how travellers found them in the last 30 days.</ThemedText>
        </View>
        <Button label="＋ Claim another place" variant="secondary" onPress={() => router.push('/business#find' as Href)} />
      </View>
      <ErrorText message={mine.error} />

      {!user ? (
        <ThemedText themeColor="textSecondary">
          Sign in to see your places.{' '}
          <Link href="/business">
            <ThemedText style={{ color: Accent }}>For businesses</ThemedText>
          </Link>
        </ThemedText>
      ) : mine.loading && !mine.data ? (
        <ThemedText type="small" themeColor="textSecondary">
          Loading…
        </ThemedText>
      ) : !businesses.length && !claims.length ? (
        <Card style={{ gap: Spacing.two, padding: Spacing.four }}>
          <ThemedText type="smallBold" style={{ fontSize: 17 }}>
            No places yet
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            Find your hotel, restaurant or attraction and claim its page. It’s free.
          </ThemedText>
          <Button label="Find your place" onPress={() => router.push('/business#find' as Href)} />
        </Card>
      ) : (
        <>
          <Grid minWidth={320} max={2} rowGap={Spacing.three}>
            {businesses.map((b) => (
              <PlaceRow key={b.id} business={b} />
            ))}
          </Grid>
          {claims.length ? (
            <View style={{ gap: Spacing.three }}>
              <ThemedText type="smallBold" style={{ fontSize: 17 }}>
                Claims
              </ThemedText>
              <Grid minWidth={300} max={3} rowGap={Spacing.three}>
                {claims.map((c) => (
                  <ClaimCard key={c.id} claim={c} />
                ))}
              </Grid>
            </View>
          ) : null}
        </>
      )}
    </Screen>
  );
}

/** One business: cover, logo and name, then 30-day views with change and a trend line, and its actions. */
function PlaceRow({ business: b }: { business: Business }) {
  const theme = useTheme();
  const stats = useBusinessLoad(() => businessStats(b.id, 30), `stats:${b.id}:30`);
  const s = stats.data;
  const views = s?.totals.views ?? 0;
  const delta = s ? change(views, s.previous?.views, s.previous?.complete) : null;
  const weekly: number[] = [];
  const daily = (s?.series ?? []).map((d) => d.views);
  for (let i = daily.length % 3; i < daily.length; i += 3) weekly.push(daily.slice(i, i + 3).reduce((n, x) => n + x, 0));
  const type = subtypeOf(b.category ?? 'activity', b.subtype ?? 'other');
  const cover = b.cover_photo ?? b.photos[0];
  const tone = delta?.up === true ? '#16794C' : delta?.up === false ? '#B4232A' : theme.textSecondary;
  return (
    <View style={[styles.place, { borderColor: theme.backgroundSelected, backgroundColor: theme.background }]}>
      <Link href={`/business/${b.id}` as Href} asChild>
        <Pressable>
          <View style={[styles.cover, { backgroundColor: theme.backgroundElement }]}>
            {cover ? <Image source={{ uri: cover }} style={{ width: '100%', height: '100%' }} contentFit="cover" transition={150} /> : null}
          </View>
        </Pressable>
      </Link>
      <View style={{ padding: Spacing.three, gap: Spacing.three }}>
        <View style={styles.nameRow}>
          <BusinessLogo url={b.logo_url} size={36} />
          <View style={{ flex: 1, minWidth: 0 }}>
            <ThemedText type="smallBold" style={{ fontSize: 17 }} numberOfLines={1}>
              {b.name}
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
              {type.icon} {[type.label, b.location].filter(Boolean).join(' · ')}
            </ThemedText>
          </View>
          {b.status !== 'active' ? (
            <ThemedText type="smallBold" style={{ color: '#D93F3F' }}>
              Paused
            </ThemedText>
          ) : (
            <View style={[styles.planChip, { backgroundColor: b.paid ? `${Accent}1F` : theme.backgroundElement }]}>
              <ThemedText type="smallBold" style={{ color: b.paid ? Accent : theme.textSecondary, fontSize: 12 }}>
                {b.paid ? 'Business' : 'Free'}
              </ThemedText>
            </View>
          )}
        </View>
        <View style={styles.statRow}>
          <View style={{ gap: 2 }}>
            <ThemedText type="small" themeColor="textSecondary">
              Page views, 30 days
            </ThemedText>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: Spacing.two }}>
              <ThemedText style={styles.big}>{s ? views.toLocaleString() : '–'}</ThemedText>
              {delta ? (
                <ThemedText type="smallBold" style={{ color: tone }}>
                  {delta.text}
                </ThemedText>
              ) : null}
            </View>
          </View>
          {weekly.length > 2 ? <Sparkline values={weekly} width={120} height={40} /> : null}
        </View>
        {s?.full ? (
          <ThemedText type="small" themeColor="textSecondary">
            {(s.totals.saves ?? 0).toLocaleString()} saves · {(s.totals.trip_adds ?? 0).toLocaleString()} trip adds · {(s.totals.clicks ?? 0).toLocaleString()} link taps
          </ThemedText>
        ) : null}
        <View style={styles.actions}>
          <Link href={`/business/${b.id}` as Href}>
            <ThemedText type="smallBold" style={{ color: Accent }}>
              Stats →
            </ThemedText>
          </Link>
          <Link href={`/business/${b.id}?tab=edit` as Href}>
            <ThemedText type="smallBold" style={{ color: Accent }}>
              Edit page →
            </ThemedText>
          </Link>
          <View style={{ flex: 1 }} />
          <VerifiedTag />
        </View>
      </View>
    </View>
  );
}

function ClaimCard({ claim: c }: { claim: Claim }) {
  const pending = c.status === 'pending';
  return (
    <Card style={{ gap: 4 }}>
      <ThemedText type="small" themeColor="textSecondary">
        {pending ? 'Claim waiting' : 'Claim not approved'}
      </ThemedText>
      <ThemedText type="smallBold" style={{ fontSize: 17 }} numberOfLines={1}>
        {c.place_name}
      </ThemedText>
      {pending ? (
        <Link href={{ pathname: '/business/claim', params: { claim: c.id } }}>
          <ThemedText type="small" style={{ color: Accent, fontWeight: '600' }}>
            {c.email_verified_at ? 'Email verified. Our team is checking →' : c.work_email ? 'Enter your code or wait for our team →' : 'Verify by email or wait for our team →'}
          </ThemedText>
        </Link>
      ) : (
        <ThemedText type="small" themeColor="textSecondary">
          {c.reason ?? 'Our team couldn’t confirm it. Reply through Help & support if that’s wrong.'}
        </ThemedText>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-end', justifyContent: 'space-between', gap: Spacing.three },
  place: { borderWidth: 1, borderRadius: 20, overflow: 'hidden' },
  cover: { height: 120 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  planChip: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 2 },
  statRow: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: Spacing.three },
  big: { fontSize: 28, lineHeight: 34, fontWeight: '700' },
  actions: { flexDirection: 'row', alignItems: 'center', gap: Spacing.four },
});
