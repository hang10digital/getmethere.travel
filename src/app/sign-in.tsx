import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { ThemedText } from '@/components/themed-text';
import { Turnstile, TURNSTILE_SITE_KEY } from '@/components/turnstile';
import { Button, Card, ErrorText, Field, Row, Screen, Segmented } from '@/components/ui';
import { LIMITS } from '@/lib/limits';
import { mode, signIn, signUp } from '@/lib/api';
import { DEMO_USERS } from '@/lib/demo-data';
import { selectAuthReady, selectCurrentUser, useStore } from '@/lib/store';

export default function SignInScreen() {
  // Where to go after signing in, e.g. back to an invite link. Only paths on this site.
  const params = useLocalSearchParams<{ next?: string; create?: string }>();
  const next = params.next?.startsWith('/') && !params.next.startsWith('//') ? params.next : '/home';
  const user = useStore(selectCurrentUser);
  const authReady = useStore(selectAuthReady);
  const [creating, setCreating] = useState(params.create === '1');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // Cloudflare Turnstile's token (when it's switched on). Each one works once, so the check resets after a try.
  const [captcha, setCaptcha] = useState<string | null>(null);
  const [captchaRound, setCaptchaRound] = useState(0);
  const needsCaptcha = mode === 'supabase' && !!TURNSTILE_SITE_KEY;

  if (!authReady) return null;
  if (user) return <Redirect href={next as never} />;

  const submit = async () => {
    setError(null);
    setNotice(null);
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setError('Enter a valid email address.');
    if (mode === 'supabase' && password.length < 6) return setError('Password must be at least 6 characters.');
    if (needsCaptcha && !captcha) return setError('Just a second: we’re checking you’re a real person. Try again when the check below finishes.');
    setBusy(true);
    try {
      if (creating) {
        const result = await signUp(name, email, password, params.next ? next : undefined, captcha ?? undefined);
        if (result === 'confirm-email') {
          setNotice('Account created. Check your email and tap the link to confirm it, then sign in. Saving, voting and commenting need a confirmed email.');
          setCreating(false);
          return;
        }
      } else {
        await signIn(email, password, captcha ?? undefined);
      }
      router.replace(next as never);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
      if (needsCaptcha) setCaptchaRound((n) => n + 1);
    }
  };

  return (
    <Screen>
      <ThemedText type="subtitle">{creating ? 'Create your account' : 'Sign in'}</ThemedText>
      <Card>
        <Segmented
          options={[{ value: 'in', label: 'Sign in' }, { value: 'new', label: 'Create account' }]}
          value={creating ? 'new' : 'in'}
          onChange={(v) => setCreating(v === 'new')}
        />
        {mode === 'demo' && (
          <ThemedText type="small" themeColor="textSecondary">
            Demo mode: any email and password work.
          </ThemedText>
        )}
        {creating && <Field label="Name" value={name} onChangeText={setName} placeholder="Your name" maxLength={LIMITS.name} />}
        <Field
          label="Email"
          value={email}
          onChangeText={setEmail}
          placeholder="you@example.com"
          autoCapitalize="none"
          keyboardType="email-address"
          autoComplete="email"
          maxLength={LIMITS.email}
        />
        <Field
          label="Password"
          value={password}
          onChangeText={setPassword}
          placeholder={creating ? 'At least 6 characters' : 'Your password'}
          secureTextEntry
          autoComplete={creating ? 'new-password' : 'current-password'}
          onSubmitEditing={submit}
        />
        {mode === 'supabase' ? <Turnstile onToken={setCaptcha} resetKey={captchaRound} /> : null}
        <ErrorText message={error} />
        {notice && <ThemedText type="small">{notice}</ThemedText>}
        <Button
          label={busy ? 'Please wait...' : creating ? 'Create account' : 'Sign in'}
          disabled={busy}
          onPress={submit}
        />
      </Card>
      {mode === 'demo' && (
        <Card>
          <ThemedText type="smallBold">Or try a demo account</ThemedText>
          <Row>
            {DEMO_USERS.map((u) => (
              <Button
                key={u.id}
                variant="secondary"
                label={u.name}
                onPress={async () => {
                  await signIn(u.email, '');
                  router.replace(next as never);
                }}
              />
            ))}
          </Row>
        </Card>
      )}
    </Screen>
  );
}
