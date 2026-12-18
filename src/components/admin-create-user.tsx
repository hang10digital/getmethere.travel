import { router } from 'expo-router';
import { useState } from 'react';
import { Platform, TextInput, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Button, Card, Chip, ChipRow, ErrorText, Field, Segmented } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { createUser, type NewUserResult } from '@/lib/admin';
import { LIMITS } from '@/lib/limits';
import { PLANS } from '@/lib/plans';
import type { PlanId } from '@/lib/types';

type How = 'invite' | 'password';

/** 14 easy-to-read characters (no 0/O, 1/l/I). */
function makePassword() {
  const chars = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = new Uint32Array(14);
  globalThis.crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => chars[b % chars.length]).join('');
}

async function copy(text: string) {
  if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.clipboard) await navigator.clipboard.writeText(text);
}

/** Admin → Users → Create user: make an account with a password, or email them an invite to pick their own. */
export function CreateUserPanel({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const theme = useTheme();
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [plan, setPlan] = useState<PlanId>('free');
  const [how, setHow] = useState<How>('invite');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<(NewUserResult & { email: string; password?: string }) | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  const create = async () => {
    setError(null);
    if (!/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(email.trim())) return setError('Type a full email address.');
    if (how === 'password' && password.length < 8) return setError('Passwords need at least 8 characters.');
    setBusy(true);
    try {
      const r = await createUser({ email: email.trim(), name: name.trim() || undefined, plan, password: how === 'password' ? password : undefined });
      setDone({ ...r, email: email.trim().toLowerCase(), password: how === 'password' ? password : undefined });
      onCreated();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const again = () => {
    setDone(null);
    setEmail('');
    setName('');
    setPassword('');
    setCopied(null);
  };

  const copyButton = (label: string, text: string) => (
    <Button
      size="sm"
      variant="secondary"
      label={copied === text ? 'Copied' : label}
      onPress={() => copy(text).then(() => setCopied(text), () => setError('Copying didn’t work. Select the text instead.'))}
    />
  );

  if (done) {
    return (
      <Card style={{ gap: Spacing.three }}>
        <ThemedText type="smallBold">Account made for {done.email}</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {done.password
            ? 'Their email is already confirmed. Give them the password below; they can change it in Settings.'
            : done.emailed
              ? 'They’ve been emailed an invite. The link signs them in and asks them to choose a password.'
              : 'Send them this link. It signs them in once and asks them to choose a password.'}
        </ThemedText>
        {done.notes.map((n) => (
          <ThemedText key={n} type="small" themeColor="textSecondary">
            {n}
          </ThemedText>
        ))}
        {done.password ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.two, flexWrap: 'wrap' }}>
            <ThemedText selectable style={{ fontFamily: Platform.OS === 'web' ? 'monospace' : undefined }}>
              {done.password}
            </ThemedText>
            {copyButton('Copy password', done.password)}
          </View>
        ) : null}
        {done.link ? (
          <View style={{ gap: Spacing.two }}>
            <ThemedText type="small" selectable numberOfLines={2} themeColor="textSecondary">
              {done.link}
            </ThemedText>
            <View style={{ flexDirection: 'row' }}>{copyButton('Copy invite link', done.link)}</View>
          </View>
        ) : null}
        <ErrorText message={error} />
        <View style={{ flexDirection: 'row', gap: Spacing.two, flexWrap: 'wrap' }}>
          <Button label="Open their page" onPress={() => router.push(`/admin/users/${done.id}`)} />
          <Button label="Make another" variant="secondary" onPress={again} />
          <Button label="Done" variant="tertiary" onPress={onClose} />
        </View>
      </Card>
    );
  }

  return (
    <Card style={{ gap: Spacing.three }}>
      <ThemedText type="smallBold">Create a user</ThemedText>
      <View style={{ flexDirection: 'row', gap: Spacing.three, flexWrap: 'wrap' }}>
        <Field label="Email" value={email} onChangeText={setEmail} placeholder="jess@example.com" autoCapitalize="none" autoComplete="off" keyboardType="email-address" maxLength={254} />
        <Field label="Name (optional)" value={name} onChangeText={setName} placeholder="Jess Morgan" maxLength={LIMITS.name} />
      </View>
      <View style={{ gap: Spacing.two }}>
        <ThemedText type="smallBold">Plan</ThemedText>
        <ChipRow>
          {PLANS.map((p) => (
            <Chip key={p.id} label={p.name} selected={plan === p.id} onPress={() => setPlan(p.id)} />
          ))}
        </ChipRow>
      </View>
      <View style={{ gap: Spacing.two }}>
        <ThemedText type="smallBold">How they get in</ThemedText>
        <Segmented<How>
          options={[
            { value: 'invite', label: 'Email an invite' },
            { value: 'password', label: 'Set a password' },
          ]}
          value={how}
          onChange={setHow}
          accessibilityLabel="How they get in"
        />
        <ThemedText type="small" themeColor="textSecondary">
          {how === 'invite'
            ? 'They get an email with a link to choose their own password.'
            : 'No email goes out. Their email counts as confirmed, so pass the password on yourself.'}
        </ThemedText>
        {how === 'password' ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.two, flexWrap: 'wrap' }}>
            <TextInput
              value={password}
              onChangeText={setPassword}
              placeholder="At least 8 characters"
              placeholderTextColor={theme.textSecondary}
              autoCapitalize="none"
              autoComplete="off"
              maxLength={72}
              accessibilityLabel="Password"
              style={{
                color: theme.text,
                borderWidth: 1,
                borderRadius: 10,
                borderColor: theme.backgroundSelected,
                backgroundColor: theme.background,
                paddingHorizontal: Spacing.three,
                paddingVertical: Spacing.two,
                minWidth: 220,
                fontSize: 15,
              }}
            />
            <Button size="sm" variant="secondary" label="Make one up" onPress={() => setPassword(makePassword())} />
          </View>
        ) : null}
      </View>
      <ThemedText type="small" themeColor="textSecondary">
        Accounts you make are trusted straight away: their votes count, and their welcome credits unlock the first time they sign in.
      </ThemedText>
      <ErrorText message={error} />
      <View style={{ flexDirection: 'row', gap: Spacing.two }}>
        <Button label={busy ? 'Making it…' : 'Create user'} disabled={busy} onPress={create} />
        <Button label="Cancel" variant="secondary" onPress={onClose} />
      </View>
    </Card>
  );
}
