import { Link, Redirect } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Switch, useWindowDimensions, View } from 'react-native';

import { BackLink } from '@/components/hero-top';
import { ThemedText } from '@/components/themed-text';
import { Button, ErrorText, Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useCommPrefs } from '@/lib/comm-prefs';
import { COMM_CATEGORIES, commWants, type CommChannel } from '@/lib/email-templates';
import { disablePush, enablePush, testPush, usePushState } from '@/lib/flight-alerts';
import { usePageMeta } from '@/lib/page-meta';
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
 */
export default function NotificationsSettingsScreen() {
  usePageMeta({ title: 'Notifications and emails' });
  const user = useStore(selectCurrentUser);
  const authReady = useStore(selectAuthReady);
  if (!authReady) return null;
  if (!user) return <Redirect href="/sign-in" />;
  return <NotificationSettings user={user} />;
}

function NotificationSettings({ user }: { user: User }) {
  const theme = useTheme();
  const narrow = useWindowDimensions().width < 560;
  const { prefs, set, missingTable } = useCommPrefs(user.id);
  const [error, setError] = useState<string | null>(null);

  const flip = (cat: (typeof COMM_CATEGORIES)[number]['id'], ch: CommChannel, on: boolean) => {
    setError(null);
    set(cat, ch, on).catch((e: Error) => setError(e.message));
  };

  return (
    <Screen>
      <BackLink parent={{ label: 'Settings', href: '/settings' }} />
      <View style={{ gap: Spacing.one }}>
        <ThemedText type="subtitle">Notifications and emails</ThemedText>
        <ThemedText themeColor="textSecondary">
          Choose what you hear from us and where. Emails go to {user.email ?? 'your account email'}.
        </ThemedText>
      </View>
      {missingTable ? (
        <ThemedText type="small" themeColor="textSecondary">
          These switches need a database update first (email-templates.sql). Until then you get everything.
        </ThemedText>
      ) : null}
      <ErrorText message={error} />

      <View style={[styles.table, { borderColor: theme.backgroundSelected }]}>
        {!narrow ? (
          <View style={[styles.row, styles.headRow, { borderColor: theme.backgroundSelected }]}>
            <View style={{ flex: 1 }} />
            {CHANNELS.map((c) => (
              <ThemedText key={c.id} type="small" themeColor="textSecondary" style={styles.cell}>
                {c.label}
              </ThemedText>
            ))}
          </View>
        ) : null}
        {COMM_CATEGORIES.map((cat, i) => (
          <View
            key={cat.id}
            style={[styles.row, narrow && styles.rowNarrow, i < COMM_CATEGORIES.length - 1 && { borderBottomWidth: StyleSheet.hairlineWidth, borderColor: theme.backgroundSelected }]}>
            <View style={{ flex: narrow ? undefined : 1, gap: 2 }}>
              <ThemedText type="smallBold">{cat.label}</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {cat.text}
                {cat.id === 'fare_deals' || cat.id === 'flight_day' ? (
                  <>
                    {' '}
                    <Link href="/alerts">
                      <ThemedText type="small" style={{ color: Accent }}>
                        Alerts page
                      </ThemedText>
                    </Link>
                  </>
                ) : null}
              </ThemedText>
            </View>
            <View style={styles.switches}>
              {CHANNELS.map((c) => {
                const offered = cat.channels.includes(c.id);
                const on = offered && commWants(prefs, cat.id, c.id);
                return (
                  <View key={c.id} style={[styles.cell, narrow && styles.cellNarrow]}>
                    {narrow ? (
                      <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
                        {c.label}
                      </ThemedText>
                    ) : null}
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
    </Screen>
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
  switches: { flexDirection: 'row', gap: Spacing.three },
  cell: { width: 76, alignItems: 'center', textAlign: 'center' },
  cellNarrow: { flex: 1, width: undefined, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: Spacing.two },
  device: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, borderWidth: 1, borderRadius: 16, padding: Spacing.four },
});
