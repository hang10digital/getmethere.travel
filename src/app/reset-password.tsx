import { router } from 'expo-router';
import { useState } from 'react';

import { AuthField, AuthHeading, AuthLayout, AuthNotice } from '@/components/auth-ui';
import { Button, ErrorText, Screen } from '@/components/ui';
import { setNewPassword } from '@/lib/api';
import { usePageMeta } from '@/lib/page-meta';
import { selectAuthReady, selectCurrentUser, useStore } from '@/lib/store';

/**
 * Where the "reset your password" email lands. The link signs them in for this one job, so the page just
 * asks for the new password. Someone already signed in can use it to change theirs too.
 */
export default function ResetPasswordScreen() {
  usePageMeta({ title: 'Choose a new password' });
  const user = useStore(selectCurrentUser);
  const authReady = useStore(selectAuthReady);
  const [password, setPassword] = useState('');
  const [again, setAgain] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  if (!authReady) return null;

  if (!user) {
    return (
      <Screen>
        <AuthLayout>
          <AuthHeading title="This link has expired" sub="Reset links work once and only for a short while. Ask for a new one and use the latest email." />
          <Button block label="Send a new link" onPress={() => router.replace('/sign-in')} />
        </AuthLayout>
      </Screen>
    );
  }

  const save = async () => {
    setError(null);
    if (password.length < 6) return setError('Password must be at least 6 characters.');
    if (password !== again) return setError('The two passwords don’t match.');
    setBusy(true);
    try {
      await setNewPassword(password);
      setDone(true);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <AuthLayout>
        <AuthHeading title={done ? 'Password changed' : 'Choose a new password'} sub={done ? 'You’re signed in and ready to go.' : `For ${user.email ?? 'your account'}.`} />
        {done ? (
          <>
            <AuthNotice>Next time, sign in with your new password.</AuthNotice>
            <Button block label="Go to my trips" onPress={() => router.replace('/trips')} />
          </>
        ) : (
          <>
            <AuthField label="New password" value={password} onChangeText={setPassword} placeholder="At least 6 characters" secureTextEntry autoComplete="new-password" />
            <AuthField label="Type it again" value={again} onChangeText={setAgain} placeholder="Same password" secureTextEntry autoComplete="new-password" onSubmitEditing={save} />
            <ErrorText message={error} />
            <Button block label={busy ? 'Please wait…' : 'Save new password'} disabled={busy} onPress={save} />
          </>
        )}
      </AuthLayout>
    </Screen>
  );
}
