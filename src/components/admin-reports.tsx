import { Link } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Action, ListRow, Tag } from '@/components/admin-ui';
import { ThemedText } from '@/components/themed-text';
import { Card, ErrorText, Row } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { useTheme } from '@/hooks/use-theme';
import { ago, handleReports, loadReports, type ContentReport } from '@/lib/admin';

const REASON: Record<ContentReport['reason'], string> = {
  spam: 'Spam or selling',
  harassment: 'Bullying or harassment',
  scam: 'Scam or fake account',
  inappropriate: 'Inappropriate',
  other: 'Something else',
};
const KIND: Record<string, string> = { message: 'Message', person: 'Profile', question: 'Question', answer: 'Answer', trip_comment: 'Trip comment' };

/**
 * Admin → Safety "Reports": things travellers reported, grouped by the account they're about. Exceptions only:
 * people already blocked whoever bothered them, and 3+ different reporters pause an account's messaging by
 * itself. Dismiss clears the reports (and the pause); Suspend shuts the account. Admins only see the reported
 * words, never anyone's other messages.
 */
export function AdminReports() {
  const theme = useTheme();
  const [rows, setRows] = useState<ContentReport[]>([]);
  const [round, setRound] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const { loading, error: loadError } = useLoad(() => loadReports('open').then(setRows), `reports:${round}`);

  // One block per reported account, most-reported first.
  const groups = new Map<string, ContentReport[]>();
  for (const r of rows) groups.set(r.target_user ?? r.target_id, [...(groups.get(r.target_user ?? r.target_id) ?? []), r]);
  const ordered = [...groups.values()].sort((a, b) => b[0].reporters - a[0].reporters || b[0].created_at.localeCompare(a[0].created_at));

  const act = (ids: string[], action: 'dismiss' | 'suspend', who: string) => async () => {
    setError(null);
    setNotice(null);
    try {
      const n = await handleReports(ids, action);
      setNotice(action === 'dismiss' ? `Dismissed ${n} ${n === 1 ? 'report' : 'reports'} about ${who}.` : `Suspended ${who}.`);
    } catch (e) {
      setError((e as Error).message);
    }
    setRound((x) => x + 1);
  };

  return (
    <Card style={{ gap: Spacing.three }}>
      <View style={{ gap: 2 }}>
        <ThemedText type="smallBold" style={{ fontSize: 16 }}>
          Reports
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          Messages and profiles travellers reported. Most reporters also block the person, so there&apos;s usually nothing to do. When 3 or more people
          report the same account within 30 days its messaging pauses by itself until you dismiss the reports or suspend it.
        </ThemedText>
      </View>
      <ErrorText message={error ?? loadError} />
      {notice ? (
        <ThemedText type="small" style={{ color: Accent }}>
          {notice}
        </ThemedText>
      ) : null}
      {loading && !rows.length ? (
        <ThemedText type="small" themeColor="textSecondary">
          Loading…
        </ThemedText>
      ) : !ordered.length ? (
        <ThemedText type="small" themeColor="textSecondary">
          No open reports.
        </ThemedText>
      ) : null}
      <View>
        {ordered.map((list, i) => {
          const r = list[0];
          const who = r.target_name || r.target_email || 'this account';
          return (
            <ListRow key={r.target_user ?? r.target_id} last={i === ordered.length - 1}>
              <View style={{ flex: 1, gap: Spacing.two }}>
                <Row style={{ alignItems: 'center', gap: Spacing.two, flexWrap: 'wrap' }}>
                  {r.target_user ? (
                    <Link href={`/admin/users/${r.target_user}`}>
                      <ThemedText type="smallBold" style={{ textDecorationLine: 'underline' }}>
                        {who}
                      </ThemedText>
                    </Link>
                  ) : (
                    <ThemedText type="smallBold">{who}</ThemedText>
                  )}
                  <Tag label={`${r.reporters} ${r.reporters === 1 ? 'person' : 'people'} reported`} tone={r.reporters >= 3 ? 'danger' : undefined} />
                  {r.paused ? <Tag label="Messaging paused" tone="danger" /> : null}
                  {r.suspended ? <Tag label="Suspended" /> : null}
                  <View style={{ flex: 1 }} />
                  <Action label="Dismiss" tone="accent" onPress={act(list.map((x) => x.id), 'dismiss', who)} />
                  {!r.suspended ? <Action label="Suspend" tone="danger" confirm="Tap again to suspend" onPress={act(list.map((x) => x.id), 'suspend', who)} /> : null}
                </Row>
                {list.map((x) => (
                  <View key={x.id} style={{ gap: 4, paddingLeft: Spacing.two, borderLeftWidth: 2, borderColor: theme.backgroundSelected }}>
                    <ThemedText type="small" themeColor="textSecondary">
                      {`${KIND[x.kind] ?? x.kind} · ${REASON[x.reason] ?? x.reason} · by ${x.reporter_name || 'someone'} · ${ago(x.created_at)}`}
                    </ThemedText>
                    {x.excerpt ? (
                      <ThemedText type="small" numberOfLines={6} style={{ fontStyle: 'italic' }}>
                        “{x.excerpt}”
                      </ThemedText>
                    ) : null}
                    {x.note ? <ThemedText type="small">{`Note: ${x.note}`}</ThemedText> : null}
                  </View>
                ))}
              </View>
            </ListRow>
          );
        })}
      </View>
    </Card>
  );
}
