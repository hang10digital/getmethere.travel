import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Avatar } from '@/components/avatar';
import { heading, ThemedText } from '@/components/themed-text';
import { TripCover } from '@/components/trip-cover';
import { Button, ErrorText, Row, Screen } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { acceptFriendInvite, previewFriendInvite, type FriendInvitePreview } from '@/lib/api';
import { forgetInvite, pendingInvite, rememberInvite } from '@/lib/pending-invite';
import { friendStatus, selectAuthReady, selectCurrentUser, selectFriendships, useStore } from '@/lib/store';

/**
 * Where an emailed invite (or someone's personal invite link) lands: who invited you and to which trip.
 * Accepting makes you travel friends and, for a trip invite, puts you on the trip.
 */
export default function InviteScreen() {
  const { code } = useLocalSearchParams<{ code: string }>();
  const user = useStore(selectCurrentUser);
  const authReady = useStore(selectAuthReady);
  const friendships = useStore(selectFriendships);
  const [preview, setPreview] = useState<FriendInvitePreview | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  useLoad(async () => setPreview(await previewFriendInvite(code)), `${code}:${authReady}`);
  // Signed out: remember the invite on this device so it still counts once they've created an account.
  const signedOutWithInvite = authReady && !user && !!preview;
  useEffect(() => {
    if (signedOutWithInvite) rememberInvite(code);
  }, [signedOutWithInvite, code]);

  const accept = async () => {
    setBusy(true);
    setError(null);
    try {
      const tripId = await acceptFriendInvite(code);
      forgetInvite();
      router.replace(tripId ? `/trips/${tripId}` : '/people?tab=friends');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  // Back from creating an account (or signing in) for this invite: accept it for them, no second tap.
  const comingBack = authReady && !!user && !!preview && user.id !== preview.inviterId && pendingInvite() === code;
  useEffect(() => {
    if (!comingBack) return;
    const t = setTimeout(() => void accept(), 0);
    return () => clearTimeout(t);
    // accept is recreated each render; running once per arrival is what we want.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [comingBack]);

  if (preview === undefined || !authReady) return null;
  if (!preview) {
    return (
      <Screen>
        <ThemedText type="subtitle">This invite has expired</ThemedText>
        <ThemedText themeColor="textSecondary">Ask whoever sent it for a new one.</ThemedText>
      </Screen>
    );
  }
  if (user && user.id === preview.inviterId) return <Redirect href={preview.tripId ? `/trips/${preview.tripId}` : '/people?tab=friends'} />;

  const here = `/invite/${code}`;
  const first = preview.inviterName.split(' ')[0];
  const already = user ? friendStatus(friendships, user.id, preview.inviterId) === 'friends' : false;

  const inviter = { id: preview.inviterId, name: preview.inviterName, avatarUrl: preview.inviterAvatar };
  return (
    <Screen>
      <View style={styles.who}>
        <Avatar user={inviter} size={56} />
        <View style={{ flex: 1 }}>
          <ThemedText type="smallBold" style={{ fontSize: 18 }}>
            {preview.tripId
              ? `${first} invited you on a trip`
              : already
                ? `You and ${first} are travel friends`
                : `${first} wants to be travel friends`}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {preview.tripId
              ? 'Join to see the plan, add ideas, and say if you’re coming.'
              : already
                ? 'You can add each other to trips in one tap and plan together.'
                : user
                  ? 'Travel friends can add each other to trips and plan together.'
                  : `Create a free account and you’ll be travel friends with ${first} straight away, so you can add each other to trips and plan together.`}
          </ThemedText>
        </View>
      </View>
      {preview.tripId ? (
        <TripCover trip={{ id: preview.tripId, coverUrl: preview.coverUrl, coverEmoji: preview.coverEmoji ?? '✈️' }} height={300}>
          <View style={styles.overlay}>
            <ThemedText {...heading(1)} style={styles.title}>{preview.tripTitle}</ThemedText>
          </View>
        </TripCover>
      ) : null}
      {user ? (
        <View style={{ alignSelf: 'flex-start' }}>
          <Button
            label={busy ? 'Joining...' : preview.tripId ? 'Join the trip' : already ? 'Open travel friends' : `Be travel friends with ${first}`}
            disabled={busy}
            onPress={already && !preview.tripId ? () => router.replace('/people?tab=friends') : accept}
          />
        </View>
      ) : (
        <Row>
          <Button label="Create an account" onPress={() => router.push(`/sign-in?create=1&next=${encodeURIComponent(here)}`)} />
          <Button label="I have an account" variant="secondary" onPress={() => router.push(`/sign-in?next=${encodeURIComponent(here)}`)} />
        </Row>
      )}
      <ErrorText message={error} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  who: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  overlay: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: Spacing.four },
  title: { color: '#ffffff', fontSize: 32, lineHeight: 38, fontWeight: '800' },
});
