import { Link, Redirect } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { Avatar } from '@/components/avatar';
import { ThemedText } from '@/components/themed-text';
import { Button, ErrorText, Grid, Row, Screen } from '@/components/ui';
import { Accent, AccentTint, Spacing } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { useTheme } from '@/hooks/use-theme';
import { LIMITS } from '@/lib/limits';
import { friendLink, inviteByEmail, loadFriends, loadMyTrips, removeFriend, respondFriend } from '@/lib/api';
import { looksLikeEmail, openInviteEmail } from '@/lib/invite-email';
import { copyText, siteUrl } from '@/lib/share';
import { friendLists, selectAuthReady, selectCurrentUser, selectFriendships, selectMyTrips, useStore, type State } from '@/lib/store';
import type { User } from '@/lib/types';

const selectUsers = (s: State) => s.users;

/**
 * Travel friends: the people you actually travel with. Requests to answer, your friends (with how many
 * trips you share), requests you've sent, and ways to bring people in: a personal link or an email.
 */
export default function FriendsScreen() {
  const theme = useTheme();
  const me = useStore(selectCurrentUser);
  const authReady = useStore(selectAuthReady);
  const users = useStore(selectUsers);
  const friendships = useStore(selectFriendships);
  const myTrips = useStore(selectMyTrips);
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { error: loadError } = useLoad(() => Promise.all([loadFriends(), loadMyTrips()]), me?.id ?? '');

  if (!authReady) return null;
  if (!me) return <Redirect href="/sign-in?next=/friends" />;

  const { friends, incoming, outgoing } = friendLists(friendships, me.id);
  const person = (id: string) => users.find((u) => u.id === id);
  const shared = (id: string) => myTrips.filter((t) => t.ownerId === id || t.memberIds.includes(id)).length;

  const run = (action: () => Promise<unknown>) => {
    setError(null);
    action().catch((e: Error) => setError(e.message));
  };

  const invite = () =>
    run(async () => {
      if (!looksLikeEmail(email)) throw new Error('Enter an email address.');
      const r = await inviteByEmail(email);
      if (r.status === 'existing') setSent(`${r.email} is already on Getmethere, so we sent them a travel friend request.`);
      else {
        await openInviteEmail({ to: [r.email], fromName: me.name, code: r.code! });
        setSent(`Invite ready for ${r.email}. When they sign up with that email you'll be travel friends automatically.`);
      }
      setEmail('');
    });

  const copyLink = () =>
    run(async () => {
      const code = await friendLink();
      const ok = await copyText(siteUrl(`/invite/${code}`));
      setCopied(ok);
      if (!ok) throw new Error('Could not copy the link.');
      setTimeout(() => setCopied(false), 2000);
    });

  return (
    <Screen>
      <View style={{ gap: Spacing.one }}>
        <ThemedText type="subtitle">Travel friends</ThemedText>
        <ThemedText themeColor="textSecondary">
          The people you travel with. Once they say yes, you can add each other to trips in one tap.
        </ThemedText>
      </View>
      <ErrorText message={error ?? loadError} />

      {incoming.length > 0 && (
        <View style={{ gap: Spacing.two }}>
          <ThemedText type="smallBold">Requests for you</ThemedText>
          {incoming.map((id) => {
            const p = person(id);
            if (!p) return null;
            return (
              <View key={id} style={[styles.request, { backgroundColor: AccentTint }]}>
                <PersonLink person={p} size={44} />
                <View style={{ flex: 1 }}>
                  <ThemedText type="smallBold" style={{ color: '#0B5D52' }}>
                    {p.name}
                  </ThemedText>
                  <ThemedText type="small" style={{ color: '#0B5D52' }}>
                    wants to be travel friends{p.homeCity ? ` · ${p.homeCity}` : ''}
                  </ThemedText>
                </View>
                <Row style={{ alignItems: 'center' }}>
                  <Button label="Accept" onPress={() => run(() => respondFriend(id, true))} />
                  <Pressable onPress={() => run(() => respondFriend(id, false))} hitSlop={8}>
                    <ThemedText type="small" style={{ color: '#0B5D52' }}>
                      Not now
                    </ThemedText>
                  </Pressable>
                </Row>
              </View>
            );
          })}
        </View>
      )}

      <View style={{ gap: Spacing.three }}>
        <ThemedText type="smallBold">
          {friends.length ? `${friends.length} travel ${friends.length === 1 ? 'friend' : 'friends'}` : 'No travel friends yet'}
        </ThemedText>
        {friends.length ? (
          <Grid minWidth={150} max={6} rowGap={Spacing.four}>
            {friends.map((id) => {
              const p = person(id);
              if (!p) return <View key={id} />;
              const n = shared(id);
              return (
                <View key={id} style={styles.friend}>
                  <PersonLink person={p} size={84} />
                  <ThemedText type="smallBold" numberOfLines={1}>
                    {p.name}
                  </ThemedText>
                  <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
                    {n ? `${n} ${n === 1 ? 'trip' : 'trips'} together` : (p.homeCity ?? ' ')}
                  </ThemedText>
                  <Pressable onPress={() => run(() => removeFriend(id))} hitSlop={6}>
                    <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12, opacity: 0.7 }}>
                      Remove
                    </ThemedText>
                  </Pressable>
                </View>
              );
            })}
          </Grid>
        ) : (
          <ThemedText type="small" themeColor="textSecondary">
            Invite the people you travel with below, or find them on{' '}
            <Link href="/people">
              <ThemedText type="small" style={{ color: Accent }}>
                People
              </ThemedText>
            </Link>{' '}
            and tap &quot;+ Travel friend&quot;.
          </ThemedText>
        )}
      </View>

      <View style={[styles.box, { backgroundColor: theme.backgroundElement }]}>
        <ThemedText type="smallBold">Bring your travel crew</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          Not on Getmethere yet? Invite them by email. When they sign up, you&apos;re connected automatically.
        </ThemedText>
        <Row style={{ alignItems: 'center' }}>
          <View style={[styles.input, { backgroundColor: theme.background, borderColor: theme.backgroundSelected }]}>
            <TextInput
              value={email}
              onChangeText={setEmail}
              onSubmitEditing={invite}
              placeholder="friend@email.com"
              maxLength={LIMITS.email}
              placeholderTextColor={theme.textSecondary}
              autoCapitalize="none"
              keyboardType="email-address"
              style={[styles.inputText, { color: theme.text }]}
              accessibilityLabel="Their email"
            />
          </View>
          <Button label="Invite" onPress={invite} />
          <Pressable onPress={copyLink} hitSlop={8} accessibilityRole="button">
            <ThemedText type="small" style={{ color: Accent, fontWeight: '600' }}>
              {copied ? 'Link copied ✓' : 'or copy your invite link'}
            </ThemedText>
          </Pressable>
        </Row>
        {sent ? (
          <ThemedText type="small" themeColor="textSecondary">
            {sent}
          </ThemedText>
        ) : null}
      </View>

      {outgoing.length > 0 && (
        <View style={{ gap: Spacing.two }}>
          <ThemedText type="smallBold">Waiting for an answer</ThemedText>
          {outgoing.map((id) => {
            const p = person(id);
            if (!p) return null;
            return (
              <View key={id} style={styles.row}>
                <PersonLink person={p} size={36} />
                <ThemedText type="small" style={{ flex: 1 }}>
                  {p.name}
                </ThemedText>
                <Pressable onPress={() => run(() => removeFriend(id))} hitSlop={8}>
                  <ThemedText type="small" themeColor="textSecondary">
                    Cancel request
                  </ThemedText>
                </Pressable>
              </View>
            );
          })}
        </View>
      )}
    </Screen>
  );
}

function PersonLink({ person, size }: { person: User; size: number }) {
  return (
    <Link href={`/people/${person.id}`} asChild>
      <Pressable accessibilityLabel={person.name}>
        <Avatar user={person} size={size} />
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  request: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, padding: Spacing.three, borderRadius: 16, flexWrap: 'wrap' },
  friend: { alignItems: 'center', gap: 4 },
  box: { borderRadius: 16, padding: Spacing.four, gap: Spacing.two },
  input: { flex: 1, minWidth: 220, borderWidth: 1, borderRadius: 999, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two },
  inputText: { fontSize: 15, outlineStyle: 'none' } as object,
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
});
