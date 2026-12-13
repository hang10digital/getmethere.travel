import { Link, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { Action } from '@/components/admin-ui';
import { ReplyBox, StatusTag, SupportThread } from '@/components/support-ui';
import { ThemedText } from '@/components/themed-text';
import { Card, ErrorText, Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { formatDate } from '@/lib/admin';
import { selectAuthReady, useStore } from '@/lib/store';
import { loadTicket, replyTicket, setTicketStatus, topicLabel, type SupportMessage, type SupportTicket } from '@/lib/support';

/** One of your support requests: the conversation with support, a reply box, and Close / Reopen. */
export default function SupportTicketScreen() {
  const { id, key } = useLocalSearchParams<{ id: string; key?: string }>();
  const authReady = useStore(selectAuthReady);
  const [data, setData] = useState<{ ticket: SupportTicket; messages: SupportMessage[] } | null>(null);
  const [version, setVersion] = useState(0);
  const reload = () => setVersion((v) => v + 1);
  const { loading, error } = useLoad(async () => setData(await loadTicket(id, key)), `${id}-${key ?? ''}-${version}-${authReady}`);

  if (!authReady) return null;
  const t = data?.ticket;

  return (
    <Screen>
      <Link href="/support" asChild>
        <Pressable hitSlop={8}>
          <ThemedText type="small" themeColor="textSecondary">
            ← Help & support
          </ThemedText>
        </Pressable>
      </Link>
      <ErrorText message={error} />
      {!t ? (
        loading ? null : (
          <Card>
            <ThemedText type="smallBold">We can’t find that request</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              Sign in with the account you sent it from, or use the private link from your confirmation.
            </ThemedText>
          </Card>
        )
      ) : (
        <View style={{ gap: Spacing.four, maxWidth: 760 }}>
          <View style={{ gap: Spacing.one }}>
            <ThemedText type="subtitle">{t.subject}</ThemedText>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.two, flexWrap: 'wrap' }}>
              <StatusTag status={t.status} />
              <ThemedText type="small" themeColor="textSecondary">
                #{t.number} · {topicLabel(t.topic)} · sent {formatDate(t.created_at)}
              </ThemedText>
            </View>
          </View>
          {key ? (
            <ThemedText type="small" themeColor="textSecondary">
              This is your private link to this request. Bookmark it to come back for our reply.
            </ThemedText>
          ) : null}
          <SupportThread messages={data.messages} requester={t.name} viewer="user" />
          {t.status === 'closed' ? (
            <Card>
              <ThemedText type="small" themeColor="textSecondary">
                This request is closed. Need more help with it?
              </ThemedText>
              <Pressable hitSlop={8} onPress={async () => (await setTicketStatus(t.id, 'open', key), reload())}>
                <ThemedText type="smallBold" style={{ color: Accent }}>
                  Reopen
                </ThemedText>
              </Pressable>
            </Card>
          ) : (
            <ReplyBox
              placeholder={t.status === 'answered' ? 'Reply to support' : 'Add more detail'}
              label="Send"
              onSend={async (body) => {
                await replyTicket(t.id, body, key);
                reload();
              }}
              extra={
                <Action
                  label="Mark as solved"
                  onPress={async () => {
                    await setTicketStatus(t.id, 'closed', key);
                    reload();
                  }}
                />
              }
            />
          )}
        </View>
      )}
    </Screen>
  );
}
