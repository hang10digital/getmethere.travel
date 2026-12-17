import { Link } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AiHeavyUsers } from '@/components/admin-ai-heavy-users';
import { AdminReports } from '@/components/admin-reports';
import { AdminSharedInboxes } from '@/components/admin-shared-inboxes';
import { AdminQaHidden } from '@/components/admin-qa-hidden';
import { Action, AdminNav, ListRow, Stat, StatGrid, Tag } from '@/components/admin-ui';
import { ThemedText } from '@/components/themed-text';
import { Card, ErrorText, Row, Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { useTheme } from '@/hooks/use-theme';
import { ago, loadFlaggedAccounts, removeVotes, trustAccounts, type FlaggedAccount, type FlagReason } from '@/lib/admin';

const REASON: Record<FlagReason, { label: string; hint: string }> = {
  burst: { label: 'Vote burst', hint: 'One of 5+ new accounts voting on the same thing on the same day' },
  fast: { label: 'Very fast', hint: '100+ votes in a day in its first week' },
  network: { label: 'Busy network', hint: 'Its network made several new accounts this week' },
  held: { label: 'Held', hint: 'Its votes are held back from scores' },
};

/**
 * Fake accounts and vote bursts. Nothing here needs checking daily: new accounts' votes already wait a
 * week before they count, and busy networks are held automatically. This is the cleanup tool for the
 * rare burst that gets through: pick accounts, remove their votes and suspend them in one go.
 */
export default function AdminSafety() {
  const theme = useTheme();
  const [rows, setRows] = useState<FlaggedAccount[]>([]);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [round, setRound] = useState(0);
  const { loading, error: loadError } = useLoad(() => loadFlaggedAccounts().then((r) => (setRows(r), setPicked(new Set()))), `safety:${round}`);

  const run = (fn: () => Promise<string | void>) => async () => {
    setError(null);
    setNotice(null);
    try {
      const msg = await fn();
      if (msg) setNotice(msg);
    } catch (e) {
      setError((e as Error).message);
    }
    setRound((n) => n + 1);
  };
  const toggle = (id: string) =>
    setPicked((p) => {
      const next = new Set(p);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const ids = [...picked];
  const allPicked = rows.length > 0 && rows.every((r) => picked.has(r.user_id));
  const waiting = rows.filter((r) => !r.counted).length;
  const votes7 = rows.reduce((n, r) => n + r.votes_7d, 0);

  return (
    <Screen>
      <AdminNav
        title="Safety"
        intro="Reports from travellers, fake accounts, vote bursts and heavy AI use. New accounts' votes don't move scores until the account is a week old with some activity of its own, and networks making lots of accounts are held automatically, so this is only for cleaning up the rare burst."
      />
      <AdminReports />
      <ErrorText message={error ?? loadError} />
      {notice ? <ThemedText type="small" style={{ color: Accent }}>{notice}</ThemedText> : null}
      <StatGrid>
        <Stat label="Flagged accounts" value={rows.length} note="Last 7 to 30 days" />
        <Stat label="Votes held back" value={waiting} note="Accounts whose votes don't count yet" />
        <Stat label="Their votes this week" value={votes7} />
      </StatGrid>

      {rows.length ? (
        <Card>
          <Row style={{ alignItems: 'center', gap: Spacing.three, flexWrap: 'wrap' }}>
            <Action label={allPicked ? 'Clear selection' : 'Select all'} onPress={() => setPicked(allPicked ? new Set() : new Set(rows.map((r) => r.user_id)))} />
            <ThemedText type="small" themeColor="textSecondary">
              {ids.length ? `${ids.length} selected` : 'Pick accounts to act on several at once'}
            </ThemedText>
            <View style={{ flex: 1 }} />
            <Action
              label={`Trust${ids.length ? ` ${ids.length}` : ''}`}
              tone="accent"
              disabled={!ids.length}
              onPress={run(async () => {
                await trustAccounts(ids, true);
                return `Trusted ${ids.length} ${ids.length === 1 ? 'account' : 'accounts'}: their votes count now.`;
              })}
            />
            <Action
              label={`Remove votes and suspend${ids.length ? ` ${ids.length}` : ''}`}
              tone="danger"
              confirm="Tap again to remove and suspend"
              disabled={!ids.length}
              onPress={run(async () => {
                const n = await removeVotes(ids, true);
                return `Removed ${n} ${n === 1 ? 'vote' : 'votes'} and suspended ${ids.length} ${ids.length === 1 ? 'account' : 'accounts'}.`;
              })}
            />
          </Row>
        </Card>
      ) : null}

      <ThemedText type="small" themeColor="textSecondary">
        {loading ? 'Loading…' : rows.length ? `${rows.length} ${rows.length === 1 ? 'account' : 'accounts'} worth a look` : 'Nothing looks off right now.'}
      </ThemedText>
      <View>
        {rows.map((r, i) => {
          const on = picked.has(r.user_id);
          return (
            <ListRow key={r.user_id} last={i === rows.length - 1}>
              <Pressable
                onPress={() => toggle(r.user_id)}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: on }}
                accessibilityLabel={`Select ${r.name || r.email}`}
                style={[styles.box, { borderColor: on ? Accent : theme.textSecondary, backgroundColor: on ? Accent : 'transparent' }]}>
                {on ? <ThemedText style={styles.tick}>✓</ThemedText> : null}
              </Pressable>
              <View style={{ flex: 1, gap: Spacing.half }}>
                <View style={styles.titleRow}>
                  <Link href={`/admin/users/${r.user_id}`}>
                    <ThemedText type="smallBold" style={{ textDecorationLine: 'underline' }}>
                      {r.name || 'No name'}
                    </ThemedText>
                  </Link>
                  {r.reasons.map((why) => (
                    <Tag key={why} label={REASON[why]?.label ?? why} tone={why === 'held' ? undefined : 'danger'} />
                  ))}
                  {r.counted ? <Tag label="Votes count" tone="accent" /> : null}
                </View>
                <ThemedText type="small" themeColor="textSecondary" numberOfLines={2}>
                  {`${r.email} · joined ${ago(r.created_at)} · ${r.votes_7d} votes this week (${r.votes_all} in all)`}
                  {r.network_accounts ? ` · ${r.network_accounts} new accounts on its network` : ''}
                  {` · ${r.reasons.map((w) => REASON[w]?.hint).filter(Boolean).join('; ')}`}
                </ThemedText>
              </View>
              <Row style={{ gap: Spacing.three, alignItems: 'center' }}>
                <Action label="Trust" tone="accent" onPress={run(async () => void (await trustAccounts([r.user_id], true)))} />
                {r.status !== 'held' ? <Action label="Hold" onPress={run(async () => void (await trustAccounts([r.user_id], false)))} /> : null}
                <Action
                  label="Remove votes"
                  tone="danger"
                  confirm="Tap again: remove and suspend"
                  onPress={run(async () => {
                    const n = await removeVotes([r.user_id], true);
                    return `Removed ${n} ${n === 1 ? 'vote' : 'votes'} and suspended ${r.name || r.email}.`;
                  })}
                />
              </Row>
            </ListRow>
          );
        })}
      </View>

      <AdminQaHidden />
      <AdminSharedInboxes />
      <AiHeavyUsers />
    </Screen>
  );
}

const styles = StyleSheet.create({
  box: { width: 22, height: 22, borderRadius: 6, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  tick: { color: '#ffffff', fontSize: 13, lineHeight: 16, fontWeight: '700' },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, flexWrap: 'wrap' },
});
