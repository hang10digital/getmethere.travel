import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { LegalText } from '@/components/legal-ui';
import { AuthField, AuthHeading, AuthLayout, AuthLink, AuthNotice } from '@/components/auth-ui';
import { ThemedText } from '@/components/themed-text';
import { Turnstile, TURNSTILE_SITE_KEY } from '@/components/turnstile';
import { Button, ErrorText, Row, Screen, Segmented } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { LIMITS } from '@/lib/limits';
import { EmailInUseError, mode, sendPasswordReset, signIn, signUp } from '@/lib/api';
import { DEMO_USERS } from '@/lib/demo-data';
import { usePageMeta } from '@/lib/page-meta';
import { selectAuthReady, selectCurrentUser, useStore } from '@/lib/store';

type Mode = 'in' | 'new' | 'forgot';

const HEADINGS: Record<Mode, { title: string; sub: string; page: string }> = {
  in: { title: 'Welcome back', sub: 'Sign in to pick up your trips where you left off.', page: 'Sign in' },
  new: { title: 'Create your free account', sub: 'Plan your next trip in minutes. No card needed.', page: 'Create account' },
  forgot: { title: 'Reset your password', sub: 'Enter your email and we’ll send you a link to choose a new one.', page: 'Reset password' },
};

export default function SignInScreen() {
  // Where to go after signing in, e.g. back to an invite link. Only paths on this site.
  const params = useLocalSearchParams<{ next?: string; create?: string }>();
  const next = params.next?.startsWith('/') && !params.next.startsWith('//') ? params.next : '/';
  const invited = /^\/(invite|join)\//.test(next);
  const user = useStore(selectCurrentUser);
  const authReady = useStore(selectAuthReady);
  const [view, setView] = useState<Mode>(params.create === '1' ? 'new' : 'in');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // Cloudflare Turnstile's token (only when EXPO_PUBLIC_TURNSTILE_SITE_KEY is set). Each works once, so the check resets after a try.
  const [captcha, setCaptcha] = useState<string | null>(null);
  const [captchaRound, setCaptchaRound] = useState(0);
  const needsCaptcha = mode === 'supabase' && !!TURNSTILE_SITE_KEY;
  const creating = view === 'new';
  const heading = HEADINGS[view];
  usePageMeta({ title: heading.page });

  if (!authReady) return null;
  if (user) return <Redirect href={next as never} />;

  const switchTo = (v: Mode) => {
    setView(v);
    setError(null);
    setNotice(null);
  };

  const submit = async () => {
    setError(null);
    setNotice(null);
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setError('Enter a valid email address.');
    if (needsCaptcha && !captcha) return setError('Just a second: we’re checking you’re a real person. Try again when the check finishes.');
    if (view === 'forgot') {
      setBusy(true);
      try {
        await sendPasswordReset(email, captcha ?? undefined);
        setNotice(`If ${email.trim()} has an account, a reset link is on its way. Check your inbox (and spam folder).`);
      } catch (err) {
        setError((err as Error).message);
      } finally {
        setBusy(false);
        if (needsCaptcha) setCaptchaRound((n) => n + 1);
      }
      return;
    }
    if (mode === 'supabase' && password.length < 6) return setError('Password must be at least 6 characters.');
    setBusy(true);
    try {
      if (creating) {
        const result = await signUp(name, email, password, params.next ? next : undefined, captcha ?? undefined);
        if (result === 'confirm-email') {
          setNotice('Account created. Check your email and tap the link to confirm it, then sign in here.');
          setView('in');
          return;
        }
      } else {
        await signIn(email, password, captcha ?? undefined);
      }
      router.replace(next as never);
    } catch (err) {
      if (err instanceof EmailInUseError) {
        // Already a member: move them to Sign in with the reason, rather than leaving them on a dead end.
        setView('in');
        // Their likely address is the one they typed without the "+" part.
        setEmail(email.trim().replace(/\+[^@]*@/, '@'));
        setPassword('');
        setNotice(err.message);
        return;
      }
      setError((err as Error).message);
    } finally {
      setBusy(false);
      if (needsCaptcha) setCaptchaRound((n) => n + 1);
    }
  };

  const buttonLabel = busy ? 'Please wait…' : view === 'new' ? 'Create account' : view === 'forgot' ? 'Send reset link' : 'Sign in';

  return (
    <Screen>
      <AuthLayout note={invited ? 'You’ve been invited on a trip' : undefined}>
        {view !== 'forgot' ? (
          <Segmented
            stretch
            accessibilityLabel="Sign in or create an account"
            options={[
              { value: 'in', label: 'Sign in' },
              { value: 'new', label: 'Create account' },
            ]}
            value={view}
            onChange={switchTo}
          />
        ) : null}

        <AuthHeading title={heading.title} sub={heading.sub} />

        {invited && view !== 'forgot' ? (
          <AuthNotice>{creating ? 'Create your account and you’ll join the trip straight away.' : 'Sign in and you’ll join the trip straight away.'}</AuthNotice>
        ) : null}
        {mode === 'demo' ? (
          <ThemedText type="small" themeColor="textSecondary">
            Demo mode: any email and password work.
          </ThemedText>
        ) : null}

        {creating ? (
          <AuthField label="Your name" value={name} onChangeText={setName} placeholder="First and last name" autoComplete="name" maxLength={LIMITS.name} />
        ) : null}
        <AuthField
          label="Email"
          value={email}
          onChangeText={setEmail}
          placeholder="you@example.com"
          autoCapitalize="none"
          keyboardType="email-address"
          autoComplete="email"
          maxLength={LIMITS.email}
          onSubmitEditing={view === 'forgot' ? submit : undefined}
        />
        {view !== 'forgot' ? (
          <AuthField
            label="Password"
            action={view === 'in' ? <AuthLink label="Forgot password?" onPress={() => switchTo('forgot')} /> : undefined}
            value={password}
            onChangeText={setPassword}
            placeholder={creating ? 'At least 6 characters' : 'Your password'}
            secureTextEntry
            autoComplete={creating ? 'new-password' : 'current-password'}
            onSubmitEditing={submit}
          />
        ) : null}

        {/* Cloudflare Turnstile: shows only once EXPO_PUBLIC_TURNSTILE_SITE_KEY is set. */}
        {mode === 'supabase' ? <Turnstile onToken={setCaptcha} resetKey={captchaRound} /> : null}

        <ErrorText message={error} />
        {notice ? <AuthNotice>{notice}</AuthNotice> : null}
        <Button block label={buttonLabel} disabled={busy} onPress={submit} />
        {creating ? (
          <View style={{ alignItems: 'center' }}>
            <LegalText
              type="small"
              secondary
              text="By creating an account you agree to our [[Terms|/legal/terms]] and [[Privacy policy|/legal/privacy]]."
            />
          </View>
        ) : null}

        <View style={{ alignItems: 'center', gap: Spacing.two, marginTop: Spacing.one }}>
          {view === 'forgot' ? (
            <AuthLink label="← Back to sign in" onPress={() => switchTo('in')} />
          ) : (
            <Row style={{ gap: Spacing.one, justifyContent: 'center' }}>
              <ThemedText type="small" themeColor="textSecondary">
                {creating ? 'Already have an account?' : 'New to getmethere.travel?'}
              </ThemedText>
              <AuthLink label={creating ? 'Sign in' : 'Create a free account'} onPress={() => switchTo(creating ? 'in' : 'new')} />
            </Row>
          )}
        </View>

        {mode === 'demo' && view !== 'forgot' ? (
          <View style={{ gap: Spacing.two, marginTop: Spacing.two }}>
            <ThemedText type="smallBold">Or try a demo account</ThemedText>
            <Row>
              {DEMO_USERS.map((u) => (
                <Button
                  key={u.id}
                  variant="secondary"
                  size="sm"
                  label={u.name}
                  onPress={async () => {
                    await signIn(u.email, '');
                    router.replace(next as never);
                  }}
                />
              ))}
            </Row>
          </View>
        ) : null}
      </AuthLayout>
    </Screen>
  );
}
