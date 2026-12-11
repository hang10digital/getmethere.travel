import { router } from 'expo-router';
import { useState } from 'react';

import { ThemedText } from '@/components/themed-text';
import { Button, Card, ErrorText, Field, Row, Screen } from '@/components/ui';
import { DEMO_USERS } from '@/lib/demo-data';
import { signIn } from '@/lib/store';

export default function SignInScreen() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);

  const submit = (n: string, e: string) => {
    if (!/^\S+@\S+\.\S+$/.test(e.trim())) return setError('Enter a valid email address.');
    signIn(n, e);
    router.replace('/trips');
  };

  return (
    <Screen>
      <ThemedText type="subtitle">Sign in</ThemedText>
      <Card>
        <ThemedText type="small" themeColor="textSecondary">
          Demo mode: no password or email is sent yet. Apple, Google and magic-link sign-in arrive when Supabase is
          connected.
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
        <Button label="Continue" onPress={() => submit(name, email)} />
      </Card>
      <Card>
        <ThemedText type="smallBold">Or try a demo account</ThemedText>
        <Row>
          {DEMO_USERS.map((u) => (
            <Button key={u.id} variant="secondary" label={u.name} onPress={() => submit(u.name, u.email)} />
          ))}
        </Row>
      </Card>
    </Screen>
  );
}
