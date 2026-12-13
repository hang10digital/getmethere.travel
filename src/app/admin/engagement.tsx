import { useState } from 'react';

import { MostLoved } from '@/components/admin-most-loved';
import { AdminNav, Stat, StatGrid } from '@/components/admin-ui';
import { ErrorText, Screen } from '@/components/ui';
import { useLoad } from '@/hooks/use-load';
import { loadStats, type AdminStats } from '@/lib/admin';

/** All-time content and engagement totals, plus what people love most. The business numbers live on Overview. */
export default function AdminEngagement() {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const { error } = useLoad(() => loadStats().then(setStats), 'stats');

  return (
    <Screen>
      <AdminNav title="Engagement" intro="All-time totals for trips and content, and what people save, vote for and copy most." />
      <ErrorText message={error} />
      {stats && (
        <>
          <StatGrid>
            <Stat label="Trips" value={stats.trips} note={`+${stats.trips_7d} this week · ${stats.items.toLocaleString()} items`} />
            <Stat label="Public trips" value={stats.public_trips} note={`${stats.featured_trips} featured · ${stats.hidden_trips} hidden`} />
            <Stat label="Saved trips" value={stats.likes} note={`${stats.copies} copies · ${stats.shared_trips} trips with co-planners`} />
          </StatGrid>
          <MostLoved />
        </>
      )}
    </Screen>
  );
}
