import { Link, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Action, AdminNav } from '@/components/admin-ui';
import { ReplyBox, StatusTag, SupportThread } from '@/components/support-ui';
import { ThemedText } from '@/components/themed-text';
import { Card, ErrorText, Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { formatDate } from '@/lib/admin';
import { deleteTicket, loadTicket, replyTicket, setTicketStatus, topicLabel, type SupportMessage, type SupportTicket } from '@/lib/support';

/** One support request: the conversation, a reply box, who sent it, and Close / Reopen / Delete. */
export default function AdminSupportTicket() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [data, setData] = useState<{ ticket: SupportTicket; messages: SupportMessage[] } | null>(null);
  const [version, setVersion] = useState(0);
  const [actionError, setActionError] = useState<string | null>(null);
  const { loading, error } = useLoad(async () => setData(await loadTicket(id)), `${id}-${version}`);
  const reload = () => setVersion((v) => v + 1);
  const t = data?.ticket;

  const run = (fn: () => Promise<void>) => async () => {
    setActionError(null);
    try {
      await fn();
      reload();
    } catch (e) {
      setActionError((e as Error).message);
    }
  };

  return (
    <Screen>
      <AdminNav title={t ? t.subject : 'Support request'} />
      <ErrorText message={error ?? actionError} />
      {!t ? (
        loading ? null : (
          <ThemedText type="small" themeColor="textSecondary">
            This request doesn’t exist any more.
          </ThemedText>
        )
      ) : (
        <View style={styles.columns}>
          <View style={styles.main}>
            <SupportThread messages={data.messages} requester={t.name} viewer="admin" />
            <ReplyBox
              placeholder={`Reply to ${t.name.split(' ')[0]}`}
              onSend={async (body) => {
                await replyTicket(t.id, body);
                reload();
              }}
            />
          </View>
          <Card style={styles.side}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.two }}>
              <StatusTag status={t.status} admin />
              <ThemedText type="small" themeColor="textSecondary">
                #{t.number} · {topicLabel(t.topic)}
              </ThemedText>
            </View>
            <View style={{ gap: 2 }}>
              <ThemedText type="smallBold">{t.name}</ThemedText>
              <ThemedText type="small" themeColor="textSecondary" selectable>
                {t.email}
              </ThemedText>
              {t.user_id ? (
                <Link href={`/admin/users/${t.user_id}`}>
                  <ThemedText type="small" style={{ color: Accent }}>
                    View account
                  </ThemedText>
                </Link>
              ) : (
                <ThemedText type="small" themeColor="textSecondary">
                  No account (follows by private link)
                </ThemedText>
              )}
            </View>
            <View style={{ gap: 2 }}>
              <ThemedText type="small" themeColor="textSecondary">
                Sent {formatDate(t.created_at)}
              </ThemedText>
              {t.page ? (
                <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
                  From {t.page}
                </ThemedText>
              ) : null}
            </View>
            <View style={styles.actions}>
              {t.status === 'closed' ? (
                <Action label="Reopen" tone="accent" onPress={run(() => setTicketStatus(t.id, 'open'))} />
              ) : (
                <Action label="Close" onPress={run(() => setTicketStatus(t.id, 'closed'))} />
              )}
              <Action
                label="Delete"
                tone="danger"
                confirm="Delete for good?"
                onPress={async () => {
                  try {
                    await deleteTicket(t.id);
                    router.replace('/admin/support');
                  } catch (e) {
                    setActionError((e as Error).message);
                  }
                }}
              />
            </View>
          </Card>
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  columns: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.four, alignItems: 'flex-start' },
  main: { flexGrow: 3, flexShrink: 1, flexBasis: 440, gap: Spacing.four },
  side: { flexGrow: 1, flexBasis: 240, gap: Spacing.three },
  actions: { flexDirection: 'row', gap: Spacing.four },
});
