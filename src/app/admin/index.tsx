import { useState } from 'react';
import { View } from 'react-native';

import { MostLoved } from '@/components/admin-most-loved';
import { AdminNav, BarList, DailyBars, Stat, StatGrid } from '@/components/admin-ui';
import { ThemedText } from '@/components/themed-text';
import { Card, ErrorText, Screen } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { loadStats, type AdminStats } from '@/lib/admin';
import { PLANS } from '@/lib/plans';

/** Admin overview: headline numbers, daily signups and new trips, and the plan mix. */
export default function AdminOverview() {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const { error } = useLoad(() => loadStats().then(setStats), 'stats');
  const pct = (n: number, of: number) => (of ? `${Math.round((n / of) * 100)}%` : '0%');
  const paid = stats ? PLANS.filter((p) => p.id !== 'free').reduce((n, p) => n + (stats.plans[p.id] ?? 0), 0) : 0;
  const revenue = stats ? PLANS.reduce((n, p) => n + p.pricePerYear * (stats.plans[p.id] ?? 0), 0) : 0;

  return (
    <Screen>
      <AdminNav title="Overview" />
      <ErrorText message={error} />
      {stats && (
        <>
          <StatGrid>
            <Stat label="Users" value={stats.users} note={`+${stats.users_7d} this week · +${stats.users_30d} in 30 days`} />
            <Stat label="Signed in this week" value={stats.active_7d} note={`${pct(stats.active_7d, stats.users)} of users`} />
            <Stat label="Paid users" value={paid} note={`${pct(paid, stats.users)} · $${revenue.toLocaleString()}/yr at list price`} />
            <Stat label="Trips" value={stats.trips} note={`+${stats.trips_7d} this week · ${stats.items.toLocaleString()} items`} />
            <Stat label="Public trips" value={stats.public_trips} note={`${stats.featured_trips} featured · ${stats.hidden_trips} hidden`} />
            <Stat label="Likes" value={stats.likes} note={`${stats.copies} copies · ${stats.shared_trips} trips with co-planners`} />
          </StatGrid>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.three }}>
            <Card style={{ flexGrow: 1, flexBasis: 320 }}>
              <DailyBars label="New users per day" data={stats.signups.map((d) => ({ day: d.day, value: d.users }))} />
            </Card>
            <Card style={{ flexGrow: 1, flexBasis: 320 }}>
              <DailyBars label="New trips per day" data={stats.signups.map((d) => ({ day: d.day, value: d.trips }))} />
            </Card>
          </View>
          <Card>
            <ThemedText type="smallBold">Plans</ThemedText>
            <BarList
              rows={PLANS.map((p) => ({
                label: p.name,
                note: p.pricePerYear ? `$${p.pricePerYear}/yr` : undefined,
                value: stats.plans[p.id] ?? 0,
              }))}
            />
            {stats.suspended ? (
              <ThemedText type="small" themeColor="textSecondary">
                {stats.suspended} suspended {stats.suspended === 1 ? 'account' : 'accounts'}
              </ThemedText>
            ) : null}
          </Card>
          <MostLoved />
        </>
      )}
    </Screen>
  );
}
