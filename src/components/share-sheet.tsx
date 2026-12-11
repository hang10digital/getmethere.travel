import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { AccentTint, MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { getInviteCode, inviteMember, removeMember, updateTrip } from '@/lib/api';
import { canNativeShare, copyText, nativeShare, siteUrl } from '@/lib/share';
import { selectCurrentUser, useStore } from '@/lib/store';
import type { Trip, User, Visibility } from '@/lib/types';

import { ThemedText } from './themed-text';
import { Button, Chip, ErrorText, Field, Row } from './ui';

const VISIBILITY: { value: Visibility; label: string; hint: string }[] = [
  { value: 'private', label: 'Private', hint: 'Only the people planning it can see it.' },
  { value: 'unlisted', label: 'Link only', hint: 'Anyone with the view link can look, but not edit.' },
  { value: 'public', label: 'Public', hint: 'Shown on Explore for anyone to see and copy.' },
];

/** Initial-letter avatars for the people planning a trip. Green ring = has the trip open right now. */
export function PlannerAvatars({ people, online, size = 30 }: { people: User[]; online: string[]; size?: number }) {
  const theme = useTheme();
  return (
    <View style={styles.avatars}>
      {people.map((p, i) => {
        const here = online.includes(p.name.split(' ')[0]);
        return (
          <View
            key={p.id}
            accessibilityLabel={`${p.name}${here ? ', here now' : ''}`}
            style={[
              styles.avatar,
              {
                width: size,
                height: size,
                borderRadius: size / 2,
                marginLeft: i === 0 ? 0 : -8,
                borderColor: here ? '#22C55E' : theme.background,
                backgroundColor: ['#0E9F8B', '#F08A5D', '#4F7CAC', '#9B6FCF', '#E9B949'][i % 5],
              },
            ]}>
            <ThemedText style={[styles.avatarText, { fontSize: size * 0.42 }]}>{p.name.slice(0, 1).toUpperCase()}</ThemedText>
          </View>
        );
      })}
    </View>
  );
}

/** Everything about sharing a trip: invite co-planners by link or email, see who's planning, and the view link. */
export function ShareSheet({
  trip,
  people,
  online,
  visible,
  onClose,
}: {
  trip: Trip;
  people: User[];
  online: string[];
  visible: boolean;
  onClose: () => void;
}) {
  const theme = useTheme();
  const user = useStore(selectCurrentUser);
  const isOwner = user?.id === trip.ownerId;
  const [code, setCode] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!visible || code) return;
    getInviteCode(trip.id)
      .then(setCode)
      .catch((e: Error) => setError(e.message));
  }, [visible, code, trip.id]);

  const inviteUrl = code ? siteUrl(`/join/${code}`) : '';
  const viewUrl = siteUrl(`/trips/${trip.id}`);

  const copy = async (what: 'invite' | 'view', url: string) => {
    const ok = await copyText(url);
    setCopied(ok ? what : null);
    if (!ok) setError('Could not copy. Select the link and copy it yourself.');
    setTimeout(() => setCopied(null), 2000);
  };

  const run = (action: () => Promise<unknown>) => {
    setError(null);
    action().catch((e: Error) => setError(e.message));
  };

  const invite = () =>
    run(async () => {
      await inviteMember(trip.id, email);
      setEmail('');
    });

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close" />
      <View style={styles.wrap} pointerEvents="box-none">
        <ScrollView style={[styles.sheet, { backgroundColor: theme.background }]} contentContainerStyle={styles.content}>
          <View style={styles.header}>
            <ThemedText type="subtitle" style={{ fontSize: 24 }}>
              Plan together
            </ThemedText>
            <Pressable onPress={onClose} hitSlop={10} accessibilityLabel="Close">
              <ThemedText themeColor="textSecondary" style={{ fontSize: 22 }}>
                ✕
              </ThemedText>
            </Pressable>
          </View>

          <View style={[styles.box, { backgroundColor: AccentTint }]}>
            <ThemedText type="smallBold" style={{ color: '#0B5D52' }}>
              Invite link
            </ThemedText>
            <ThemedText type="small" style={{ color: '#0B5D52' }}>
              Text or email this link. Anyone who opens it can join and add to the trip.
            </ThemedText>
            <ThemedText type="small" selectable numberOfLines={1} style={styles.link}>
              {inviteUrl || 'Making a link...'}
            </ThemedText>
            <Row>
              <Button label={copied === 'invite' ? 'Copied!' : 'Copy invite link'} disabled={!code} onPress={() => copy('invite', inviteUrl)} />
              {canNativeShare() && code ? (
                <Button
                  label="Share..."
                  variant="secondary"
                  onPress={() => nativeShare(trip.title, `Help me plan "${trip.title}" on Getmethere:`, inviteUrl)}
                />
              ) : null}
            </Row>
            <Pressable
              onPress={() => run(async () => setCode(await getInviteCode(trip.id, true)))}
              hitSlop={6}
              style={{ alignSelf: 'flex-start' }}>
              <ThemedText type="small" style={{ color: '#0B5D52', textDecorationLine: 'underline' }}>
                Make a new link (the old one stops working)
              </ThemedText>
            </Pressable>
          </View>

          <View style={{ gap: Spacing.two }}>
            <ThemedText type="smallBold">Who&apos;s planning</ThemedText>
            {people.map((p) => {
              const here = online.includes(p.name.split(' ')[0]);
              const self = p.id === user?.id;
              return (
                <View key={p.id} style={styles.person}>
                  <PlannerAvatars people={[p]} online={online} size={34} />
                  <View style={{ flex: 1 }}>
                    <ThemedText type="small">
                      {p.name}
                      {self ? ' (you)' : ''}
                    </ThemedText>
                    <ThemedText type="small" themeColor="textSecondary">
                      {p.id === trip.ownerId ? 'Owner' : 'Co-planner'}
                      {here ? ' · here now' : ''}
                    </ThemedText>
                  </View>
                  {p.id !== trip.ownerId && (isOwner || self) ? (
                    <Pressable
                      hitSlop={8}
                      onPress={() =>
                        run(async () => {
                          await removeMember(trip.id, p.id);
                          if (self) {
                            onClose();
                            router.replace('/trips');
                          }
                        })
                      }>
                      <ThemedText type="small" themeColor="textSecondary">
                        {self ? 'Leave trip' : 'Remove'}
                      </ThemedText>
                    </Pressable>
                  ) : null}
                </View>
              );
            })}
            {isOwner && (
              <Row>
                <Field
                  label="Or add someone who already has an account"
                  value={email}
                  onChangeText={setEmail}
                  placeholder="their email"
                  autoCapitalize="none"
                  keyboardType="email-address"
                  onSubmitEditing={invite}
                />
                <Button label="Add" variant="secondary" onPress={invite} />
              </Row>
            )}
          </View>

          <View style={[styles.divider, { backgroundColor: theme.backgroundSelected }]} />

          <View style={{ gap: Spacing.two }}>
            <ThemedText type="smallBold">Show it to others (view only)</ThemedText>
            {isOwner ? (
              <Row>
                {VISIBILITY.map((v) => (
                  <Chip
                    key={v.value}
                    label={v.label}
                    selected={trip.visibility === v.value}
                    onPress={() => run(() => updateTrip(trip.id, { visibility: v.value }))}
                  />
                ))}
              </Row>
            ) : null}
            <ThemedText type="small" themeColor="textSecondary">
              {VISIBILITY.find((v) => v.value === trip.visibility)?.hint}
            </ThemedText>
            {trip.visibility !== 'private' ? (
              <Button label={copied === 'view' ? 'Copied!' : 'Copy view link'} variant="secondary" onPress={() => copy('view', viewUrl)} />
            ) : null}
          </View>

          <ErrorText message={error} />
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.45)' },
  wrap: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: Spacing.three },
  sheet: { width: '100%', maxWidth: MaxContentWidth - 160, maxHeight: '92%', flexGrow: 0, borderRadius: 20 },
  content: { padding: Spacing.four, gap: Spacing.four },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  box: { borderRadius: 16, padding: Spacing.three, gap: Spacing.two },
  link: { backgroundColor: '#ffffff', color: '#11181C', borderRadius: 8, paddingHorizontal: Spacing.two, paddingVertical: Spacing.one + 2 },
  person: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  divider: { height: 1 },
  avatars: { flexDirection: 'row', alignItems: 'center' },
  avatar: { alignItems: 'center', justifyContent: 'center', borderWidth: 2 },
  avatarText: { color: '#ffffff', fontWeight: '700' },
});
