import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { Danger, Spacing } from '@/constants/theme';
import { sendPasswordReset } from '@/lib/api';
import { changeEmail, changePassword, deleteMyAccount, downloadMyData } from '@/lib/account';
import type { User } from '@/lib/types';

import { SettingsCard } from './settings-shell';
import { ThemedText } from './themed-text';
import { CardAction } from './trip-card';
import { Button, ErrorText, Field, Row } from './ui';

type Open = null | 'email' | 'password';

/** Settings → Account: your sign-in email and password. Each opens a small form in place. */
export function SignInCard({ user }: { user: User }) {
  const [open, setOpen] = useState<Open>(null);
  const [email, setEmail] = useState('');
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const show = (o: Open) => {
    setOpen(o);
    setError(null);
    setDone(null);
    setEmail('');
    setCurrent('');
    setNext('');
  };
  const run = async (fn: () => Promise<void>, message: string) => {
    setError(null);
    setBusy(true);
    try {
      await fn();
      setOpen(null);
      setDone(message);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <SettingsCard title="Sign-in and security">
      <View style={{ gap: 2 }}>
        <ThemedText type="small" themeColor="textSecondary">
          Email
        </ThemedText>
        <ThemedText>{user.email || '—'}</ThemedText>
      </View>
      {done ? (
        <ThemedText type="small" style={{ color: '#0f766e' }}>
          {done}
        </ThemedText>
      ) : null}

      {open === 'email' ? (
        <View style={{ gap: Spacing.two }}>
          <Field
            label="New email"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            maxLength={254}
            placeholder="you@example.com"
          />
          <ThemedText type="small" themeColor="textSecondary">
            We&apos;ll send a link to confirm it. Your email stays the same until you click it.
          </ThemedText>
          <ErrorText message={error} />
          <Row style={{ alignItems: 'center' }}>
            <Button label={busy ? 'Sending…' : 'Send confirm link'} size="sm" disabled={busy || !email.trim()} onPress={() => run(() => changeEmail(email), `Check ${email.trim()} for a link to confirm your new email.`)} />
            <CardAction label="Cancel" onPress={() => show(null)} />
          </Row>
        </View>
      ) : open === 'password' ? (
        <View style={{ gap: Spacing.two }}>
          <Field label="Current password" value={current} onChangeText={setCurrent} secureTextEntry autoComplete="current-password" maxLength={72} />
          <Field label="New password" value={next} onChangeText={setNext} secureTextEntry autoComplete="new-password" maxLength={72} placeholder="At least 8 characters" />
          <ErrorText message={error} />
          <Row style={{ alignItems: 'center' }}>
            <Button label={busy ? 'Saving…' : 'Change password'} size="sm" disabled={busy || !current || !next} onPress={() => run(() => changePassword(current, next), 'Password changed ✓')} />
            <CardAction label="Cancel" onPress={() => show(null)} />
          </Row>
          <CardAction
            label="Forgot it? Email me a reset link"
            onPress={() => run(() => sendPasswordReset(user.email ?? ''), `A reset link is on its way to ${user.email}.`)}
          />
        </View>
      ) : (
        <Row style={{ flexWrap: 'wrap' }}>
          <Button label="Change email" variant="secondary" size="sm" onPress={() => show('email')} />
          <Button label="Change password" variant="secondary" size="sm" onPress={() => show('password')} />
        </Row>
      )}
    </SettingsCard>
  );
}

/** Download my data, and Delete my account behind a typed confirmation. */
export function YourDataCard({ user }: { user: User }) {
  const [downloading, setDownloading] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [typed, setTyped] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const matches = !!user.email && typed.trim().toLowerCase() === user.email.toLowerCase();

  return (
    <SettingsCard title="Your data">
      <ThemedText type="small" themeColor="textSecondary">
        Download everything you&apos;ve added as one file: your profile, trips and plans, lists, saves, votes, wallet, family, alerts and travel
        documents.
      </ThemedText>
      <Row>
        <Button
          label={downloading ? 'Getting it ready…' : 'Download my data'}
          variant="secondary"
          size="sm"
          disabled={downloading}
          onPress={async () => {
            setError(null);
            setDownloading(true);
            try {
              await downloadMyData();
            } catch (e) {
              setError((e as Error).message);
            } finally {
              setDownloading(false);
            }
          }}
        />
      </Row>

      <View style={{ gap: Spacing.two, marginTop: Spacing.two }}>
        <ThemedText type="smallBold">Delete my account</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          This can&apos;t be undone. Your profile, trips, lists, saves, votes, wallet, travel documents and Travel credits are deleted. Group trips you
          started stay with the people on them: one of them becomes the owner.
        </ThemedText>
        {confirming ? (
          <>
            <Field
              label={`Type ${user.email ?? 'your email'} to confirm`}
              value={typed}
              onChangeText={setTyped}
              autoCapitalize="none"
              autoComplete="off"
              maxLength={254}
            />
            <Row style={{ alignItems: 'center', flexWrap: 'wrap' }}>
              <Button
                label={busy ? 'Deleting…' : 'Delete my account for good'}
                variant="danger"
                size="sm"
                disabled={busy || !matches}
                onPress={async () => {
                  setError(null);
                  setBusy(true);
                  try {
                    await deleteMyAccount(typed);
                    router.replace('/');
                  } catch (e) {
                    setError((e as Error).message);
                    setBusy(false);
                  }
                }}
              />
              <CardAction label="Keep my account" onPress={() => (setConfirming(false), setTyped(''))} />
            </Row>
          </>
        ) : (
          <Pressable onPress={() => setConfirming(true)} hitSlop={8} accessibilityRole="button" style={{ alignSelf: 'flex-start' }}>
            <ThemedText type="smallBold" style={{ color: Danger }}>
              Delete my account…
            </ThemedText>
          </Pressable>
        )}
      </View>
      <ErrorText message={error} />
    </SettingsCard>
  );
}
