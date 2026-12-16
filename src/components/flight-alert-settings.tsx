/**
 * Alerts page sections for travel day: "Flight day" (your switches, push on this device, how long to the airport) and
 * "Share my flights" (travel friends in the app, family by email) plus who's sharing with you. See flight-alerts.ts.
 */
import { Link } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Switch, TextInput, View } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { loadFriends } from '@/lib/api';
import {
  disablePush,
  enablePush,
  MAX_FOLLOWERS,
  removeFollower,
  resendInvite,
  shareByEmail,
  shareWithFriend,
  testPush,
  useFlightSettings,
  useFollowers,
  usePushState,
  type FlightAlertSettings,
  type Follower,
} from '@/lib/flight-alerts';
import { MONTHLY_ALLOWANCE, USE_CREDITS } from '@/lib/plans';
import { friendLists, selectFriendships, selectUsers, useStore } from '@/lib/store';
import type { PlanId, User } from '@/lib/types';

import { Avatar } from './avatar';
import { ThemedText } from './themed-text';
import { Button, Chip, ErrorText, Row } from './ui';

const LEAVE_CHOICES = [20, 30, 45, 60, 90];

function Toggle({ title, text, value, onChange, disabled }: { title: string; text?: string; value: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  const theme = useTheme();
  return (
    <View style={[styles.toggleRow, disabled && { opacity: 0.5 }]}>
      <View style={{ flex: 1, gap: 2 }}>
        <ThemedText type="smallBold">{title}</ThemedText>
        {text ? (
          <ThemedText type="small" themeColor="textSecondary">
            {text}
          </ThemedText>
        ) : null}
      </View>
      <Switch value={value} disabled={disabled} onValueChange={onChange} trackColor={{ true: Accent, false: theme.backgroundSelected }} accessibilityLabel={title} />
    </View>
  );
}

export function FlightDaySection({ user }: { user: User }) {
  const theme = useTheme();
  const { settings, save, missingTable } = useFlightSettings(user.id);
  const [push, recheck] = usePushState();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const plan = (user.plan ?? 'free') as PlanId;
  const free = MONTHLY_ALLOWANCE.flight_watch[plan] ?? MONTHLY_ALLOWANCE.flight_watch.free;
  const set = (patch: Partial<FlightAlertSettings>) => save(patch).catch((e: Error) => setError(e.message));
  const off = !settings?.enabled;

  const togglePush = async () => {
    setBusy(true);
    setError(null);
    setNote(null);
    try {
      if (push === 'on') await disablePush();
      else {
        await enablePush(user.id);
        await testPush()
          .then((r) => setNote(r.sent ? 'Sent a test notification to this device.' : null))
          .catch(() => undefined);
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
      recheck();
    }
  };

  const pushText: Record<string, string> = {
    on: 'On for this device. Turn it on on your phone too.',
    off: 'Gate changes and delays pop up on this device, even with the site closed.',
    denied: 'Blocked for this site. Allow notifications in your browser settings, then come back.',
    'ios-home-screen': 'On iPhone, add getmethere.travel to your Home Screen first (Share → Add to Home Screen), then open it from there to turn this on.',
    'not-configured': 'Coming very soon: notifications to your phone or computer.',
    unsupported: 'This browser can’t show notifications. Email and the 🔔 still work.',
  };

  return (
    <View style={{ gap: Spacing.two }} nativeID="flight-day">
      <ThemedText type="smallBold" style={{ fontSize: 17 }}>
        Flight day
      </ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        For flights on your trips with a flight number. A check-in reminder a day before and a nudge when it’s time to leave, then live gate,
        delay and landing updates through the day ({free} flight{free === 1 ? '' : 's'} a month on your plan, then {USE_CREDITS.flight_watch} Travel credits
        each).
      </ThemedText>
      {missingTable ? (
        <ThemedText type="small" themeColor="textSecondary">
          Flight alerts need a database update first: run flight-alerts.sql in the Supabase SQL Editor.
        </ThemedText>
      ) : null}
      {settings ? (
        <View style={[styles.box, { borderColor: theme.backgroundSelected }]}>
          <Toggle title="Flight day alerts" value={settings.enabled} onChange={(v) => set({ enabled: v })} />
          <Toggle title="Check-in reminder" text="24 hours before take-off." value={settings.checkin} disabled={off} onChange={(v) => set({ checkin: v })} />
          <Toggle title="Time to leave" text="When to head to the airport, from the latest departure time." value={settings.leave} disabled={off} onChange={(v) => set({ leave: v })} />
          {settings.leave && !off ? (
            <View style={{ gap: Spacing.one }}>
              <ThemedText type="small" themeColor="textSecondary">
                Getting to the airport takes about
              </ThemedText>
              <Row style={{ gap: Spacing.two }}>
                {LEAVE_CHOICES.map((m) => (
                  <Chip key={m} label={`${m} min`} selected={settings.leave_minutes === m} onPress={() => set({ leave_minutes: m })} />
                ))}
              </Row>
            </View>
          ) : null}
          <Toggle title="Gate changes" value={settings.gate} disabled={off} onChange={(v) => set({ gate: v })} />
          <Toggle title="Delays and cancellations" text="With what you may be owed when it’s bad." value={settings.delay} disabled={off} onChange={(v) => set({ delay: v })} />
          <ThemedText type="small" themeColor="textSecondary">
            Email, push and 🔔 for these are in{' '}
            <Link href="/settings/notifications">
              <ThemedText type="small" style={{ color: Accent }}>
                Notifications and emails
              </ThemedText>
            </Link>
            .
          </ThemedText>
          <View style={styles.toggleRow}>
            <View style={{ flex: 1, gap: 2 }}>
              <ThemedText type="smallBold">Notifications on this device</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {push ? pushText[push] : 'Checking…'}
              </ThemedText>
            </View>
            {push === 'on' || push === 'off' ? (
              <Button label={busy ? '…' : push === 'on' ? 'Turn off' : 'Turn on'} variant={push === 'on' ? 'secondary' : 'primary'} size="sm" onPress={togglePush} disabled={busy || off} />
            ) : null}
          </View>
          {note ? (
            <ThemedText type="small" style={{ color: Accent }}>
              {note}
            </ThemedText>
          ) : null}
          <ErrorText message={error} />
        </View>
      ) : (
        <ThemedText type="small" themeColor="textSecondary">
          Loading…
        </ThemedText>
      )}
    </View>
  );
}

export function ShareFlightsSection({ user }: { user: User }) {
  const theme = useTheme();
  const { mine, following, loaded, missingTable, reload } = useFollowers(user.id);
  const friendships = useStore(selectFriendships);
  const users = useStore(selectUsers);
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [picking, setPicking] = useState(false);
  useEffect(() => {
    void loadFriends();
  }, []);
  const friendIds = friendLists(friendships, user.id).friends;
  const sharedWith = new Set(mine.map((f) => f.follower_id).filter(Boolean));
  const canAdd = friendIds.filter((id) => !sharedWith.has(id));
  const userOf = (id: string | null) => (id ? users.find((u) => u.id === id) : undefined);
  const full = mine.length >= MAX_FOLLOWERS;

  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    setError(null);
    try {
      await fn();
      reload();
    } catch (e) {
      setError((e as Error).message);
      reload();
    } finally {
      setBusy(false);
    }
  };

  const status = (f: Follower) =>
    f.follower_id ? 'Travel friend · 🔔 and notifications' : f.status === 'on' ? 'By email · said yes' : f.status === 'off' ? 'By email · stopped the emails' : 'By email · waiting for them to say yes';

  return (
    <View style={{ gap: Spacing.two }} nativeID="share">
      <ThemedText type="smallBold" style={{ fontSize: 17 }}>
        Share my flights
      </ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        Family and friends hear when your flights take off and land, and if one is delayed or cancelled. They see your flights only, never
        your trips or where you stay. Up to {MAX_FOLLOWERS} people.
      </ThemedText>
      {missingTable ? (
        <ThemedText type="small" themeColor="textSecondary">
          Sharing needs a database update first: run flight-alerts.sql in the Supabase SQL Editor.
        </ThemedText>
      ) : null}

      {loaded && mine.length ? (
        <View style={[styles.box, { borderColor: theme.backgroundSelected }]}>
          {mine.map((f) => {
            const u = userOf(f.follower_id);
            return (
              <View key={f.id} style={styles.person}>
                {u ? <Avatar user={u} size={32} /> : <ThemedText style={styles.mailIcon}>✉️</ThemedText>}
                <View style={{ flex: 1, gap: 2 }}>
                  <ThemedText type="smallBold">{u?.name ?? f.name ?? f.email}</ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    {f.email && (f.name || u) ? `${f.email} · ` : ''}
                    {status(f)}
                  </ThemedText>
                </View>
                {f.email && f.status === 'pending' ? (
                  <Pressable onPress={() => run(() => resendInvite(f.id))} hitSlop={8} disabled={busy}>
                    <ThemedText type="small" style={{ color: Accent }}>
                      Resend
                    </ThemedText>
                  </Pressable>
                ) : null}
                <Pressable onPress={() => run(() => removeFollower(f.id))} hitSlop={8} disabled={busy} accessibilityLabel={`Stop sharing with ${u?.name ?? f.name ?? f.email}`}>
                  <ThemedText type="small" themeColor="textSecondary">
                    Remove
                  </ThemedText>
                </Pressable>
              </View>
            );
          })}
        </View>
      ) : null}

      {!full ? (
        <View style={[styles.box, { borderColor: theme.backgroundSelected }]}>
          <ThemedText type="smallBold">Add someone by email</ThemedText>
          <Row style={{ gap: Spacing.two }}>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="Name (Mum)"
              maxLength={60}
              placeholderTextColor={theme.textSecondary}
              style={[styles.input, { color: theme.text, borderColor: theme.backgroundSelected, flexBasis: 140 }]}
            />
            <TextInput
              value={email}
              onChangeText={setEmail}
              placeholder="their@email.com"
              keyboardType="email-address"
              autoCapitalize="none"
              maxLength={254}
              placeholderTextColor={theme.textSecondary}
              style={[styles.input, { color: theme.text, borderColor: theme.backgroundSelected, flexBasis: 220, flexGrow: 1 }]}
            />
            <Button
              label={busy ? 'Sending…' : 'Send invite'}
              disabled={busy || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())}
              onPress={() =>
                run(async () => {
                  await shareByEmail(user.id, email, name);
                  setEmail('');
                  setName('');
                })
              }
            />
          </Row>
          <ThemedText type="small" themeColor="textSecondary">
            They get one email asking if they’d like updates, and hear nothing more unless they say yes.
          </ThemedText>
          {friendIds.length ? (
            picking ? (
              <View style={{ gap: Spacing.two }}>
                <ThemedText type="smallBold">Or a travel friend</ThemedText>
                {canAdd.length ? (
                  <Row style={{ gap: Spacing.two }}>
                    {canAdd.map((id) => (
                      <Chip key={id} label={userOf(id)?.name ?? 'Friend'} onPress={() => run(() => shareWithFriend(user.id, id))} />
                    ))}
                  </Row>
                ) : (
                  <ThemedText type="small" themeColor="textSecondary">
                    You share with all your travel friends.
                  </ThemedText>
                )}
              </View>
            ) : (
              <Pressable onPress={() => setPicking(true)} hitSlop={6}>
                <ThemedText type="small" style={{ color: Accent }}>
                  Or pick a travel friend
                </ThemedText>
              </Pressable>
            )
          ) : null}
        </View>
      ) : null}
      <ErrorText message={error} />

      {following.length ? (
        <View style={{ gap: Spacing.two }} nativeID="following">
          <ThemedText type="smallBold">Sharing with you</ThemedText>
          {following.map((f) => {
            const u = userOf(f.user_id);
            return (
              <View key={f.id} style={styles.person}>
                {u ? <Avatar user={u} size={32} /> : null}
                <View style={{ flex: 1 }}>
                  <Link href={`/follow/${f.token}` as never}>
                    <ThemedText type="smallBold" style={{ color: Accent }}>
                      {u?.name ?? 'A travel friend'}’s flights
                    </ThemedText>
                  </Link>
                </View>
                <Pressable onPress={() => run(() => removeFollower(f.id))} hitSlop={8}>
                  <ThemedText type="small" themeColor="textSecondary">
                    Stop
                  </ThemedText>
                </Pressable>
              </View>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderWidth: 1, borderRadius: 16, padding: Spacing.three, gap: Spacing.three },
  toggleRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  person: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  mailIcon: { width: 32, textAlign: 'center', fontSize: 20 },
  input: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 15, minWidth: 120 },
});
