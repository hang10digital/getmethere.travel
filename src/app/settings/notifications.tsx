import { Link, Redirect, router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Switch, useWindowDimensions, View } from 'react-native';

import { SettingsCard, SettingsShell } from '@/components/settings-shell';
import { ThemedText } from '@/components/themed-text';
import { Button, ErrorText } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useCommPrefs } from '@/lib/comm-prefs';
import { useAlerts } from '@/lib/fare-alerts';
import { COMM_CATEGORIES, commWants, type CommChannel } from '@/lib/email-templates';
import { disablePush, enablePush, testPush, usePushState } from '@/lib/flight-alerts';
import { selectAuthReady, selectCurrentUser, useStore } from '@/lib/store';
import type { User } from '@/lib/types';

const CHANNELS: { id: CommChannel; label: string }[] = [
  { id: 'email', label: 'Email' },
  { id: 'push', label: 'Push' },
  { id: 'bell', label: 'In app' },
];

/**
 * Settings → Notifications: what each person wants to hear from us, and where. One row per category with Email,
 * Push and 🔔 switches. Account emails (password resets, codes, support replies) always come.
 * Every email's unsubscribe link lands on the same switches (api/email.ts?op=unsubscribe).
 * The alerts you make yourself (fare deals, points seats, flight day, price watch) live on their own page, /alerts;
 * a card here points there, and old /settings/notifications#alerts links jump straight to it.
 */
export default function NotificationsSettingsScreen() {
  const user = useStore(selectCurrentUser);
  const authReady = useStore(selectAuthReady);
  if (!authReady) return null;
  if (!user) return <Redirect href="/sign-in" />;
  return <NotificationSettings user={user} />;
}

function NotificationSettings({ user }: { user: User }) {
  const theme = useTheme();
  // Alerts used to sit at the bottom of this tab; links and emails sent before the move still say #alerts.
  useEffect(() => {
    if (typeof window !== 'undefined' && /^#(alerts|flight-day|share)$/.test(window.location.hash)) router.replace(`/alerts${window.location.hash}` as never);
  }, []);
  const narrow = useWindowDimensions().width < 560;
  const { prefs, set, missingTable } = useCommPrefs(user.id);
  const [error, setError] = useState<string | null>(null);

  const flip = (cat: (typeof COMM_CATEGORIES)[number]['id'], ch: CommChannel, on: boolean) => {
    setError(null);
    set(cat, ch, on).catch((e: Error) => setError(e.message));
  };

  return (
    <SettingsShell tab="notifications" intro={`Choose what you hear from us and where. Emails go to ${user.email ?? 'your account email'}.`}>
      <AlertsPointer />
      <SettingsCard title="What we send you">
      {missingTable ? (
        <ThemedText type="small" themeColor="textSecondary">
          These switches need a database update first (email-templates.sql). Until then you get everything.
        </ThemedText>
      ) : null}
      <ErrorText message={error} />

      <View style={[styles.table, { borderColor: theme.backgroundSelected }]}>
        {/* One header row names the columns on every screen; on phones the switches sit under each row's text, lined up with it. */}
        <View style={[styles.row, styles.headRow, { borderColor: theme.backgroundSelected }]}>
          <View style={{ flex: 1 }} />
          <View style={[styles.switches, narrow && styles.switchesNarrow]}>
            {CHANNELS.map((c) => (
              <ThemedText key={c.id} type="small" themeColor="textSecondary" numberOfLines={1} style={[styles.cell, narrow && styles.cellNarrow]}>
                {c.label}
              </ThemedText>
            ))}
          </View>
        </View>
        {COMM_CATEGORIES.map((cat, i) => (
          <View
            key={cat.id}
            style={[styles.row, narrow && styles.rowNarrow, i < COMM_CATEGORIES.length - 1 && { borderBottomWidth: StyleSheet.hairlineWidth, borderColor: theme.backgroundSelected }]}>
            <View style={{ flex: narrow ? undefined : 1, gap: 2 }}>
              <ThemedText type="smallBold">{cat.label}</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {cat.text}
              </ThemedText>
            </View>
            <View style={[styles.switches, narrow && styles.switchesNarrow]}>
              {CHANNELS.map((c) => {
                const offered = cat.channels.includes(c.id);
                const on = offered && commWants(prefs, cat.id, c.id);
                return (
                  <View key={c.id} style={[styles.cell, narrow && styles.cellNarrow]}>
                    {offered ? (
                      <Switch
                        value={on}
                        disabled={!prefs}
                        onValueChange={(v) => flip(cat.id, c.id, v)}
                        trackColor={{ true: Accent, false: theme.backgroundSelected }}
                        accessibilityLabel={`${cat.label}: ${c.label}`}
                      />
                    ) : (
                      <ThemedText type="small" themeColor="textSecondary">
                        –
                      </ThemedText>
                    )}
                  </View>
                );
              })}
            </View>
          </View>
        ))}
      </View>

      <PushDevice user={user} />

      <ThemedText type="small" themeColor="textSecondary">
        Account emails always come: confirming your email, password resets, sign-in codes, and replies to your support messages. Every other email has an unsubscribe link at the bottom that switches
        off just that kind.
      </ThemedText>
      </SettingsCard>
    </SettingsShell>
  );
}

/** A one-line pointer to /alerts: the alerts you set up are managed there, not with these switches. */
function AlertsPointer() {
  const theme = useTheme();
  const { alerts } = useAlerts(true);
  const n = alerts?.filter((a) => !a.paused).length ?? 0;
  return (
    <Link href="/alerts" asChild>
      <Pressable accessibilityRole="link" style={StyleSheet.flatten([styles.pointer, { backgroundColor: theme.backgroundElement }])}>
        <ThemedText style={{ fontSize: 22 }}>🏷️</ThemedText>
        <View style={{ flex: 1, gap: 2, minWidth: 180 }}>
          <ThemedText type="smallBold">Looking for your fare alerts?</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {`Fare deals, points seats, flight day and price watch have their own page.${alerts ? (n ? ` ${n} alert${n === 1 ? '' : 's'} on.` : '') : ''}`}
          </ThemedText>
        </View>
        <ThemedText type="smallBold" style={{ color: Accent }}>
          Your alerts →
        </ThemedText>
      </Pressable>
    </Link>
  );
}

const PUSH_TEXT: Record<string, string> = {
  on: 'On for this device. Turn it on on your phone too.',
  off: 'Push shows notifications on this device even with the site closed.',
  denied: 'Blocked for this site. Allow notifications in your browser settings, then come back.',
  'ios-home-screen': 'On iPhone, add getmethere.travel to your Home Screen first (Share → Add to Home Screen), then open it from there to turn this on.',
  'not-configured': 'Push isn’t switched on for the site yet.',
  unsupported: 'This browser can’t show notifications. Email and the 🔔 still work.',
};

function PushDevice({ user }: { user: User }) {
  const theme = useTheme();
  const [push, recheck] = usePushState();
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const toggle = async () => {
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
  return (
    <View style={[styles.device, { borderColor: theme.backgroundSelected }]}>
      <View style={{ flex: 1, gap: 2 }}>
        <ThemedText type="smallBold">Push on this device</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {push ? PUSH_TEXT[push] : 'Checking…'}
        </ThemedText>
        {note ? (
          <ThemedText type="small" style={{ color: Accent }}>
            {note}
          </ThemedText>
        ) : null}
        <ErrorText message={error} />
      </View>
      {push === 'on' || push === 'off' ? (
        <Button label={busy ? '…' : push === 'on' ? 'Turn off' : 'Turn on'} variant={push === 'on' ? 'secondary' : 'primary'} size="sm" onPress={toggle} disabled={busy} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  table: { borderWidth: 1, borderRadius: 16, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, paddingHorizontal: Spacing.four, paddingVertical: Spacing.three },
  rowNarrow: { flexDirection: 'column', alignItems: 'stretch', gap: Spacing.two },
  headRow: { borderBottomWidth: StyleSheet.hairlineWidth, paddingVertical: Spacing.two },
  switches: { flexDirection: 'row', gap: Spacing.three, flexShrink: 0 },
  cell: { width: 76, alignItems: 'center', textAlign: 'center' },
  cellNarrow: { width: 64 },
  switchesNarrow: { alignSelf: 'flex-end', gap: Spacing.two },
  pointer: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: Spacing.three, borderRadius: 16, padding: Spacing.four },
  device: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, borderWidth: 1, borderRadius: 16, padding: Spacing.four },
});
