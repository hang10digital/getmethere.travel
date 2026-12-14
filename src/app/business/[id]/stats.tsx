import { Link, useLocalSearchParams, type Href } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { BarList, DailyBars, Stat, StatGrid } from '@/components/admin-ui';
import { FilterRow, Pill } from '@/components/explore-ui';
import { ThemedText } from '@/components/themed-text';
import { Button, Card, ErrorText, Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { BUSINESS_PRICE_LABEL, businessStats, useBusinessLoad, useMyBusinesses, type StatsDay } from '@/lib/business';
import { usePageTitle } from '@/lib/nav-trail';
import { selectCurrentUser, useStore } from '@/lib/store';

const RANGES = [
  { days: 7, label: '7 days' },
  { days: 30, label: '30 days' },
  { days: 90, label: '90 days' },
  { days: 365, label: 'Year' },
];
const CLICK_LABELS = { direct_click: 'Book direct', booking_click: 'See prices / Get tickets', website_click: 'Website and email', phone_click: 'Phone' } as const;

/** Stats for one business (Business plan): views, saves, trip adds and taps, day by day. */
export default function BusinessStatsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const user = useStore(selectCurrentUser);
  const mine = useMyBusinesses(user?.id);
  const b = mine.data?.businesses.find((x) => x.id === id);
  const [days, setDays] = useState(30);
  const stats = useBusinessLoad(() => businessStats(id, days), b ? `stats:${id}:${days}` : null);
  usePageTitle(b ? `${b.name} stats` : 'Stats');

  if (!b) {
    return (
      <Screen>
        <ErrorText message={mine.error} />
        {!mine.loading || !user ? (
          <Link href="/business">
            <ThemedText style={{ color: Accent }}>For businesses</ThemedText>
          </Link>
        ) : null}
      </Screen>
    );
  }
  const s = stats.data;
  const t = s?.totals ?? {};
  const series = (key: keyof StatsDay) => (s?.series ?? []).map((d) => ({ day: d.day, value: Number(d[key]) }));

  return (
    <Screen>
      <View style={{ gap: Spacing.one }}>
        <Link href={`/business/${b.id}` as Href}>
          <ThemedText type="small" themeColor="textSecondary">
            ← {b.name}
          </ThemedText>
        </Link>
        <ThemedText type="subtitle">Stats</ThemedText>
        <ThemedText themeColor="textSecondary">How travellers find and use your page. Counted from the day this page started tracking.</ThemedText>
      </View>
      <ErrorText message={stats.error} />

      {s && !s.full ? (
        <>
          <StatGrid>
            <Stat label="Page views, last 30 days" value={t.views ?? 0} />
          </StatGrid>
          <Card style={{ gap: Spacing.two, padding: Spacing.four }}>
            <ThemedText type="smallBold" style={{ fontSize: 17 }}>
              See the whole picture with the Business plan · {BUSINESS_PRICE_LABEL}
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              Views, saves, trip adds and taps on your booking, website and phone links, day by day for up to a year, plus how often
              your Featured spot was shown and tapped.
            </ThemedText>
            <Button label="Coming soon" disabled onPress={() => undefined} />
          </Card>
        </>
      ) : s ? (
        <>
          <FilterRow>
            {RANGES.map((r) => (
              <Pill key={r.days} label={r.label} selected={days === r.days} onPress={() => setDays(r.days)} />
            ))}
          </FilterRow>
          <StatGrid>
            <Stat label="Page views" value={t.views ?? 0} />
            <Stat label="Saves" value={t.saves ?? 0} note={s.all_time ? `${s.all_time.saves.toLocaleString()} all time` : undefined} />
            <Stat label="Added to trips" value={t.trip_adds ?? 0} note={s.all_time ? `In ${s.all_time.trips.toLocaleString()} trips all time` : undefined} />
            <Stat label="Link taps" value={t.clicks ?? 0} note="Booking, website, email, phone" />
          </StatGrid>
          <View style={{ gap: Spacing.five }}>
            <DailyBars data={series('views')} label="Page views" />
            <DailyBars data={series('saves')} label="Saves" />
            <DailyBars data={series('trip_adds')} label="Added to trips" />
            <DailyBars data={series('clicks')} label="Link taps" />
          </View>
          <View style={{ gap: Spacing.two }}>
            <ThemedText type="smallBold">Which links</ThemedText>
            <BarList rows={Object.entries(CLICK_LABELS).map(([k, label]) => ({ label, value: s.clicks_by_kind?.[k as keyof typeof CLICK_LABELS] ?? 0 }))} />
          </View>
          <StatGrid>
            <Stat label="Featured spot shown" value={t.featured_views ?? 0} note="Once per visitor per visit" />
            <Stat label="Featured spot tapped" value={t.featured_clicks ?? 0} />
          </StatGrid>
          <ThemedText type="small" themeColor="textSecondary">
            Saves count travellers who saved your place (hearts). Trip adds count plans added to any trip, private ones too, without
            saying whose. We never share who viewed or saved your page.
          </ThemedText>
        </>
      ) : (
        <ThemedText type="small" themeColor="textSecondary">
          Loading…
        </ThemedText>
      )}
    </Screen>
  );
}
