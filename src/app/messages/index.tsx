import { Link, Redirect } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { Avatar } from '@/components/avatar';
import { LineIcon } from '@/components/line-icon';
import { goToChat, Sheet } from '@/components/messages-ui';
import { ThemedText } from '@/components/themed-text';
import { Button, ErrorText, Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { useTheme } from '@/hooks/use-theme';
import { loadFriends, loadPeople } from '@/lib/api';
import { inboxWhen, useInbox, type Conversation } from '@/lib/messages';
import { usePageMeta } from '@/lib/page-meta';
import { formatTime } from '@/lib/prefs';
import { friendLists, selectAuthReady, selectCurrentUser, selectFriendships, useStore, type State } from '@/lib/store';
import type { User } from '@/lib/types';

const clock = (iso: string) => {
  const d = new Date(iso);
  return formatTime(`${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`);
};
const selectUsers = (s: State) => s.users;

/**
 * Messages: your conversations with travel friends, newest first. Messages are friends-only and free on every
 * plan; "New message" lists your travel friends.
 */
export default function MessagesScreen() {
  const me = useStore(selectCurrentUser);
  const authReady = useStore(selectAuthReady);
  const users = useStore(selectUsers);
  const friendships = useStore(selectFriendships);
  const theme = useTheme();
  usePageMeta({ title: 'Messages' });
  const { inbox, missingTable } = useInbox(me?.id);
  const [picking, setPicking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const friends = friendLists(friendships, me?.id ?? null).friends;
  const people = [...new Set([...(inbox ?? []).map((c) => c.otherId), ...friends])];
  useLoad(() => Promise.all([loadFriends(), people.length ? loadPeople(people.filter((id) => !users.some((u) => u.id === id))) : null]), `${me?.id}:${people.join(',')}`);
  if (!authReady) return null;
  if (!me) return <Redirect href="/sign-in" />;

  const person = (id: string): User => users.find((u) => u.id === id) ?? ({ id, name: 'Travel friend' } as User);
  const friendUsers = friends.map(person).sort((a, b) => a.name.localeCompare(b.name));
  const start = async (id: string) => {
    setPicking(false);
    setError(null);
    try {
      await goToChat(id);
    } catch (e) {
      setError((e as Error).message);
    }
  };

  return (
    <Screen>
      <View style={styles.head}>
        <ThemedText type="subtitle" style={{ fontSize: 30, lineHeight: 36 }}>
          Messages
        </ThemedText>
        {friends.length ? <Button label="New message" icon="+" size="sm" onPress={() => setPicking(true)} /> : null}
      </View>
      <ErrorText message={error} />
      {missingTable ? (
        <ThemedText type="small" themeColor="textSecondary">
          Messages need a database update first: run friend-messages.sql in the Supabase SQL Editor.
        </ThemedText>
      ) : null}

      {inbox === null ? null : inbox.length ? (
        <View>
          {inbox.map((c, i) => (
            <InboxRow key={c.threadId} c={c} person={person(c.otherId)} last={i === inbox.length - 1} />
          ))}
        </View>
      ) : (
        <View style={[styles.empty, { backgroundColor: theme.backgroundElement }]}>
          <LineIcon name="chat" color={Accent} size={30} />
          <ThemedText type="smallBold" style={{ fontSize: 16 }}>
            Message your travel friends
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary" style={{ textAlign: 'center', maxWidth: 420 }}>
            Swap tips, plan the next trip, or just say hi. Only travel friends can message each other, so no one else can reach you here.
          </ThemedText>
          {friendUsers.length ? (
            <View style={styles.faces}>
              {friendUsers.slice(0, 8).map((f) => (
                <Pressable key={f.id} onPress={() => void start(f.id)} style={styles.face} accessibilityRole="button" accessibilityLabel={`Message ${f.name}`}>
                  <Avatar user={f} size={52} />
                  <ThemedText type="small" numberOfLines={1} style={{ maxWidth: 72, textAlign: 'center' }}>
                    {f.name.split(' ')[0]}
                  </ThemedText>
                </Pressable>
              ))}
            </View>
          ) : (
            <Link href="/people?tab=friends" asChild>
              <Pressable hitSlop={8} accessibilityRole="link">
                <ThemedText type="smallBold" style={{ color: Accent }}>
                  Find travel friends
                </ThemedText>
              </Pressable>
            </Link>
          )}
        </View>
      )}

      {picking ? <FriendPicker friends={friendUsers} onPick={start} onClose={() => setPicking(false)} /> : null}
    </Screen>
  );
}

function InboxRow({ c, person, last }: { c: Conversation; person: User; last: boolean }) {
  const theme = useTheme();
  const unread = c.unread > 0;
  return (
    <Link href={`/messages/${c.threadId}`} asChild>
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={`${person.name}${unread ? `, ${c.unread} unread` : ''}`}
        style={StyleSheet.flatten([styles.row, !last && { borderBottomWidth: 1, borderBottomColor: theme.backgroundSelected }])}>
        <Avatar user={person} size={48} />
        <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
          <View style={styles.rowTop}>
            <ThemedText numberOfLines={1} style={{ flexShrink: 1, fontSize: 16, fontWeight: unread ? '700' : '600' }}>
              {person.name}
            </ThemedText>
            {c.muted ? (
              <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 11 }}>
                Muted
              </ThemedText>
            ) : null}
            <ThemedText type="small" themeColor={unread ? undefined : 'textSecondary'} style={[{ marginLeft: 'auto', fontSize: 12 }, unread && { color: Accent, fontWeight: '600' }]}>
              {inboxWhen(c.lastAt, clock)}
            </ThemedText>
          </View>
          <View style={styles.rowTop}>
            <ThemedText type="small" themeColor={unread ? undefined : 'textSecondary'} numberOfLines={1} style={[{ flex: 1, fontSize: 14 }, unread && { fontWeight: '600' }]}>
              {c.fromMe ? 'You: ' : ''}
              {c.preview}
            </ThemedText>
            {unread ? (
              <View style={styles.badge}>
                <ThemedText style={styles.badgeText}>{c.unread > 9 ? '9+' : c.unread}</ThemedText>
              </View>
            ) : null}
          </View>
        </View>
      </Pressable>
    </Link>
  );
}

/** New message: pick a travel friend (with a find box once there are more than 8). */
function FriendPicker({ friends, onPick, onClose }: { friends: User[]; onPick: (id: string) => void; onClose: () => void }) {
  const theme = useTheme();
  const [q, setQ] = useState('');
  const shown = friends.filter((f) => !q.trim() || f.name.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <Sheet title="New message" onClose={onClose}>
      {friends.length > 8 ? (
        <TextInput
          value={q}
          onChangeText={setQ}
          placeholder="Find a travel friend"
          placeholderTextColor={theme.textSecondary}
          autoFocus
          style={[styles.find, { color: theme.text, borderColor: theme.backgroundSelected }]}
        />
      ) : null}
      <View>
        {shown.map((f) => (
          <Pressable key={f.id} onPress={() => onPick(f.id)} accessibilityRole="button" style={({ pressed }) => [styles.pick, pressed && { backgroundColor: theme.backgroundElement }]}>
            <Avatar user={f} size={36} />
            <View style={{ flex: 1, minWidth: 0 }}>
              <ThemedText numberOfLines={1} style={{ fontSize: 15, fontWeight: '600' }}>
                {f.name}
              </ThemedText>
              {f.homeCity ? (
                <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
                  {f.homeCity}
                </ThemedText>
              ) : null}
            </View>
          </Pressable>
        ))}
        {!shown.length ? (
          <ThemedText type="small" themeColor="textSecondary">
            No travel friend by that name.
          </ThemedText>
        ) : null}
      </View>
      <ThemedText type="small" themeColor="textSecondary">
        Only travel friends can message each other.
      </ThemedText>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.two, flexWrap: 'wrap' },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, paddingVertical: Spacing.three },
  rowTop: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  badge: { minWidth: 20, height: 20, borderRadius: 10, paddingHorizontal: 6, backgroundColor: Accent, alignItems: 'center', justifyContent: 'center' },
  badgeText: { color: '#ffffff', fontSize: 11, lineHeight: 13, fontWeight: '700' },
  empty: { alignItems: 'center', gap: Spacing.two, padding: Spacing.five, borderRadius: 18 },
  faces: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: Spacing.three, marginTop: Spacing.two },
  face: { alignItems: 'center', gap: 4 },
  pick: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, paddingVertical: Spacing.two, paddingHorizontal: Spacing.one, borderRadius: 12 },
  find: { borderWidth: 1, borderRadius: 999, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two, fontSize: 15, outlineStyle: 'none' } as object,
});
