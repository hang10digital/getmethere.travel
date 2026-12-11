import { Redirect, router } from 'expo-router';
import { useState } from 'react';

import { ThemedText } from '@/components/themed-text';
import { Button, Card, ErrorText, Field, Row, Screen } from '@/components/ui';
import { mode, signIn } from '@/lib/api';
import { DEMO_USERS } from '@/lib/demo-data';
import { selectAuthReady, selectCurrentUser, useStore } from '@/lib/store';

export default function SignInScreen() {
  const user = useStore(selectCurrentUser);
  const authReady = useStore(selectAuthReady);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (!authReady) return null;
  if (user) return <Redirect href="/trips" />;

  const submit = async (n: string, e: string) => {
    if (!/^\S+@\S+\.\S+$/.test(e.trim())) return setError('Enter a valid email address.');
    setBusy(true);
    setError(null);
    try {
      const result = await signIn(n, e);
      if (result === 'email-sent') setSentTo(e.trim());
      else router.replace('/trips');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  if (sentTo) {
    return (
      <Screen>
        <ThemedText type="subtitle">Check your email</ThemedText>
        <Card>
          <ThemedText>
            We sent a sign-in link to <ThemedText type="smallBold">{sentTo}</ThemedText>. Open it on this device to
            finish signing in.
          </ThemedText>
          <Button label="Use a different email" variant="secondary" onPress={() => setSentTo(null)} />
        </Card>
      </Screen>
    );
  }

  return (
    <Screen>
      <ThemedText type="subtitle">Sign in</ThemedText>
      <Card>
        <ThemedText type="small" themeColor="textSecondary">
          {mode === 'demo'
            ? 'Demo mode: nothing is sent and no password is needed.'
            : 'No password needed. We will email you a sign-in link. New here? This creates your account.'}
        </ThemedText>
        <Field label="Name" value={name} onChangeText={setName} placeholder="Your name" />
        <Field
          label="Email"
          value={email}
          onChangeText={setEmail}
          placeholder="you@example.com"
          autoCapitalize="none"
          keyboardType="email-address"
          onSubmitEditing={() => submit(name, email)}
        />
        <ErrorText message={error} />
        <Button label={busy ? 'Sending...' : 'Continue'} disabled={busy} onPress={() => submit(name, email)} />
      </Card>
      {mode === 'demo' && (
        <Card>
          <ThemedText type="smallBold">Or try a demo account</ThemedText>
          <Row>
            {DEMO_USERS.map((u) => (
              <Button key={u.id} variant="secondary" label={u.name} onPress={() => submit(u.name, u.email)} />
            ))}
          </Row>
        </Card>
      )}
    </Screen>
  );
}
