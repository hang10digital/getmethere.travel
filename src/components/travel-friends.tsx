import { Link } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { Avatar } from '@/components/avatar';
import { FriendButton } from '@/components/friend-button';
import { PersonRow } from '@/components/person-row';
import { MessageButton } from '@/components/messages-ui';
import { ThemedText } from '@/components/themed-text';
import { Button, Grid } from '@/components/ui';
import { Accent, AccentTint, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { friendLink, inviteByEmail, removeFriend, respondFriend } from '@/lib/api';
import { looksLikeEmail, openInviteEmail } from '@/lib/invite-email';
import { LIMITS } from '@/lib/limits';
import { copyText, siteUrl } from '@/lib/share';
import type { Trip, User } from '@/lib/types';

const INK = '#0B5D52';

/**
 * The Travel friends tab of People: requests to answer, your friends (with how many trips you share),
 * ways to bring people in (email or a personal link), people you follow each other with who could be
 * travel friends, and requests you've sent.
 */
export function TravelFriends({
  me,
  people,
  friends,
  incoming,
  outgoing,
  mutuals,
  myTrips,
  onError,
}: {
  me: User;
  people: (ids: string[]) => User[];
  friends: string[];
  incoming: string[];
  outgoing: string[];
  /** People you follow who follow you back. */
  mutuals: string[];
  myTrips: Trip[];
  onError: (message: string | null) => void;
}) {
  const shared = (id: string) => myTrips.filter((t) => t.ownerId === id || t.memberIds.includes(id)).length;
  const list = people(friends).sort((a, b) => shared(b.id) - shared(a.id) || a.name.localeCompare(b.name));
  const taken = new Set([...friends, ...incoming, ...outgoing]);
  const maybe = people(mutuals.filter((id) => !taken.has(id)));
  const run = (action: () => Promise<unknown>) => {
    onError(null);
    action().catch((e: Error) => onError(e.message));
  };

  return (
    <View style={{ gap: Spacing.five }}>
      {incoming.length ? (
        <View style={{ gap: Spacing.two }}>
          <Heading title="Requests for you" count={incoming.length} />
          {people(incoming).map((p) => (
            <View key={p.id} style={[styles.request, { backgroundColor: AccentTint }]}>
              <Link href={`/people/${p.id}`} asChild>
                <Pressable style={styles.requestWho} accessibilityLabel={p.name}>
                  <Avatar user={p} size={48} />
                  <View style={{ flex: 1, gap: 2 }}>
                    <ThemedText type="smallBold" style={{ color: INK }} numberOfLines={1}>
                      {p.name}
                    </ThemedText>
                    <ThemedText type="small" style={{ color: INK }} numberOfLines={1}>
                      Wants to be travel friends{p.homeCity ? ` · ${p.homeCity}` : ''}
                    </ThemedText>
                  </View>
                </Pressable>
              </Link>
              <View style={styles.requestActions}>
                <Button label="Accept" onPress={() => run(() => respondFriend(p.id, true))} />
                <Pressable onPress={() => run(() => respondFriend(p.id, false))} hitSlop={8} accessibilityRole="button">
                  <ThemedText type="small" style={{ color: INK }}>
                    Not now
                  </ThemedText>
                </Pressable>
              </View>
            </View>
          ))}
        </View>
      ) : null}

      <View style={{ gap: Spacing.three }}>
        <Heading
          title={list.length ? 'Your travel friends' : 'No travel friends yet'}
          count={list.length || undefined}
          note={
            list.length
              ? 'The people you actually travel with. Add them to a trip in one tap.'
              : "Following each other isn't the same: travel friends say yes to a request, then you can add each other to trips in one tap."
          }
        />
        {list.length ? (
          <Grid minWidth={150} max={5} gap={Spacing.three} rowGap={Spacing.three}>
            {list.map((p) => (
              <FriendTile key={p.id} person={p} trips={shared(p.id)} onRemove={() => run(() => removeFriend(p.id))} />
            ))}
          </Grid>
        ) : null}
      </View>

      <InviteBox me={me} onError={onError} />

      {maybe.length ? (
        <View style={{ gap: Spacing.one }}>
          <Heading title="You follow each other" note="Travel with any of them? Send a request." />
          {maybe.map((p) => (
            <PersonRow key={p.id} person={p} action={<FriendButton userId={p.id} onError={(m) => onError(m)} />} />
          ))}
        </View>
      ) : null}

      {outgoing.length ? (
        <View style={{ gap: Spacing.one }}>
          <Heading title="Waiting for an answer" count={outgoing.length} />
          {people(outgoing).map((p) => (
            <PersonRow key={p.id} person={p} note="Request sent" action={<FriendButton userId={p.id} onError={(m) => onError(m)} />} />
          ))}
        </View>
      ) : null}
    </View>
  );
}

function Heading({ title, count, note }: { title: string; count?: number; note?: string }) {
  return (
    <View style={{ gap: 2 }}>
      <View style={styles.headingRow}>
        <ThemedText type="smallBold" style={styles.heading}>
          {title}
        </ThemedText>
        {count ? (
          <ThemedText type="smallBold" themeColor="textSecondary" style={styles.heading}>
            {count}
          </ThemedText>
        ) : null}
      </View>
      {note ? (
        <ThemedText type="small" themeColor="textSecondary">
          {note}
        </ThemedText>
      ) : null}
    </View>
  );
}

/** A friend as a small card: big photo, name, trips together. Remove asks once before it happens. */
function FriendTile({ person, trips, onRemove }: { person: User; trips: number; onRemove: () => void }) {
  const theme = useTheme();
  const [confirm, setConfirm] = useState(false);
  return (
    <View style={[styles.tile, { backgroundColor: theme.backgroundElement }]}>
      <Link href={`/people/${person.id}`} asChild>
        <Pressable style={styles.tileLink} accessibilityLabel={person.name}>
          <Avatar user={person} size={76} />
          <ThemedText type="smallBold" numberOfLines={1} style={{ marginTop: Spacing.two }}>
            {person.name}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
            {trips ? `${trips} ${trips === 1 ? 'trip' : 'trips'} together` : (person.homeCity ?? 'Travel friend')}
          </ThemedText>
        </Pressable>
      </Link>
      {confirm ? null : <MessageButton userId={person.id} compact />}
      {confirm ? (
        <View style={styles.confirm}>
          <Pressable onPress={onRemove} hitSlop={6} accessibilityRole="button">
            <ThemedText type="small" style={{ color: '#D93F3F', fontWeight: '600', fontSize: 12 }}>
              Remove
            </ThemedText>
          </Pressable>
          <Pressable onPress={() => setConfirm(false)} hitSlop={6} accessibilityRole="button">
            <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
              Keep
            </ThemedText>
          </Pressable>
        </View>
      ) : (
        <Pressable onPress={() => setConfirm(true)} hitSlop={6} accessibilityRole="button" accessibilityLabel={`Remove ${person.name}`}>
          <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12, opacity: 0.7 }}>
            Remove
          </ThemedText>
        </Pressable>
      )}
    </View>
  );
}

/** Invite by email (they're connected when they sign up) or copy a personal invite link. */
export function InviteBox({ me, onError }: { me: User; onError: (message: string | null) => void }) {
  const theme = useTheme();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [link, setLink] = useState<string | null>(null);
  const run = (action: () => Promise<unknown>) => {
    onError(null);
    action().catch((e: Error) => onError(e.message));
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
      const url = siteUrl(`/invite/${code}`);
      setLink(url);
      // If the browser blocks copying, the link is still shown below to copy by hand.
      setCopied(await copyText(url));
    });

  return (
    <View style={[styles.box, { backgroundColor: theme.backgroundElement }]}>
      <View style={{ gap: 2 }}>
        <ThemedText type="smallBold" style={styles.heading}>
          Bring your travel crew
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          Not on Getmethere yet? Invite them by email. When they sign up, you&apos;re travel friends automatically.
        </ThemedText>
      </View>
      <View style={styles.inviteRow}>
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
      </View>
      <Pressable onPress={copyLink} hitSlop={8} accessibilityRole="button" style={{ alignSelf: 'flex-start' }}>
        <ThemedText type="small" style={{ color: Accent, fontWeight: '600' }}>
          {copied ? 'Link copied ✓' : 'Or copy your invite link to send anywhere'}
        </ThemedText>
      </Pressable>
      {link ? (
        <View style={{ gap: 2 }}>
          <ThemedText type="small" selectable style={{ fontWeight: '600' }}>
            {link}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {copied ? '' : 'Copy it from here. '}
            Send it by text, WhatsApp or anywhere. Anyone who opens it and signs up, or signs in, becomes your travel
            friend. It&apos;s your own link, so share it with as many people as you like.
          </ThemedText>
        </View>
      ) : null}
      {sent ? (
        <ThemedText type="small" themeColor="textSecondary">
          {sent}
        </ThemedText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  heading: { fontSize: 18 },
  headingRow: { flexDirection: 'row', alignItems: 'baseline', gap: Spacing.two },
  request: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, padding: Spacing.three, borderRadius: 16, flexWrap: 'wrap' },
  requestWho: { flex: 1, minWidth: 200, flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  requestActions: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  tile: { borderRadius: 18, paddingVertical: Spacing.four, paddingHorizontal: Spacing.three, alignItems: 'center', gap: Spacing.two },
  tileLink: { alignItems: 'center', gap: 2, alignSelf: 'stretch' },
  confirm: { flexDirection: 'row', gap: Spacing.three },
  box: { borderRadius: 18, padding: Spacing.four, gap: Spacing.three },
  inviteRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, flexWrap: 'wrap' },
  input: { flex: 1, minWidth: 200, borderWidth: 1, borderRadius: 999, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two },
  inputText: { fontSize: 15, outlineStyle: 'none' } as object,
});
