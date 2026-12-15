import { Link } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { ListRow, Stat, StatGrid, Tag } from '@/components/admin-ui';
import { ThemedText } from '@/components/themed-text';
import { Card, ErrorText, Row } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { ago, loadAiUsage, type AiUsage } from '@/lib/admin';

/** Credits are 1/100 of a US cent of Claude cost. */
const usd = (credits: number) => `$${(credits / 10000).toFixed(credits < 10000 ? 3 : 2)}`;

/**
 * Admin → Safety "AI use": who's using the AI most (cost to us over 7 days), how often the limits turned
 * them away and how many off-topic asks the AI declined. Limits are set in Admin → AI; suspend someone from
 * their user page (suspended accounts can't use AI at all).
 */
export function AiHeavyUsers() {
  const [data, setData] = useState<AiUsage | null>(null);
  const { loading, error } = useLoad(() => loadAiUsage(7).then(setData), 'ai-usage');
  const t = data?.today;
  const users = (data?.users ?? []).filter((u) => u.requests > 0 || u.blocked > 0);

  return (
    <Card style={{ gap: Spacing.three }}>
      <View style={{ gap: 2 }}>
        <ThemedText type="smallBold" style={{ fontSize: 16 }}>
          AI use
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          Every AI request is logged and limited (Admin → AI → Limits). Most people use a few cents a week; look for anyone far above the rest, many off-topic asks, or lots of limit hits. Suspending an account turns AI off for it.
        </ThemedText>
      </View>
      <ErrorText message={error} />
      {t ? (
        <StatGrid>
          <Stat label="AI cost today" value={usd(t.cost)} note={data.budget ? `Daily budget ${usd(data.budget)}` : 'No daily budget'} />
          <Stat label="Requests today" value={t.requests} note={`${t.people} ${t.people === 1 ? 'person' : 'people'}`} />
          <Stat label="Off-topic today" value={t.off_topic} note="Declined by the AI" />
          <Stat label="Turned away today" value={t.blocked} note="Hit a limit" />
        </StatGrid>
      ) : null}
      <ThemedText type="small" themeColor="textSecondary">
        {loading ? 'Loading…' : users.length ? 'Heaviest AI users, last 7 days' : 'No AI use in the last 7 days.'}
      </ThemedText>
      <View>
        {users.slice(0, 25).map((u, i) => (
          <ListRow key={u.user_id} last={i === Math.min(users.length, 25) - 1}>
            <View style={{ flex: 1, gap: Spacing.half }}>
              <Row style={{ alignItems: 'center', gap: Spacing.two, flexWrap: 'wrap' }}>
                <Link href={`/admin/users/${u.user_id}`}>
                  <ThemedText type="smallBold" style={{ textDecorationLine: 'underline' }}>
                    {u.name || u.email || 'No name'}
                  </ThemedText>
                </Link>
                {u.plan ? <Tag label={u.plan} /> : null}
                {u.suspended ? <Tag label="Suspended" tone="danger" /> : null}
                {u.off_topic >= 10 ? <Tag label="Many off-topic" tone="danger" /> : null}
                {u.blocked >= 5 ? <Tag label="Hits limits" tone="danger" /> : null}
              </Row>
              <ThemedText type="small" themeColor="textSecondary" numberOfLines={2}>
                {`${usd(u.cost)} cost · ${u.requests} requests (${u.today} today) · ${u.charged.toLocaleString()} credits charged`}
                {u.unpaid ? ` · ${u.unpaid.toLocaleString()} unpaid` : ''}
                {u.off_topic ? ` · ${u.off_topic} off-topic` : ''}
                {u.refused ? ` · ${u.refused} refused` : ''}
                {u.blocked ? ` · turned away ${u.blocked}×` : ''}
                {` · last ${ago(u.last_at)}`}
              </ThemedText>
            </View>
          </ListRow>
        ))}
      </View>
    </Card>
  );
}
