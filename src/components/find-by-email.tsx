import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { PersonRow } from '@/components/person-row';
import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { findPersonByEmail, inviteByEmail } from '@/lib/api';
import { openInviteEmail } from '@/lib/invite-email';
import { selectUsers, useStore } from '@/lib/store';
import type { User } from '@/lib/types';

type State = { kind: 'idle' } | { kind: 'busy' } | { kind: 'found'; id: string } | { kind: 'none' } | { kind: 'sent'; text: string };

/**
 * Typing a full email in People search: a button looks up whether a traveller has that exact address (nothing
 * but their profile comes back, never the email, and Private profiles aren't found). If no one does, it offers
 * "Invite them", the usual friend invite by email. The lookup only runs on a tap, never while typing.
 */
export function FindByEmail({ email, me, onError }: { email: string; me: User; onError: (m: string | null) => void }) {
  const theme = useTheme();
  const [state, setState] = useState<State>({ kind: 'idle' });
  const addr = email.trim().toLowerCase();
  useEffect(() => setState({ kind: 'idle' }), [addr]);
  const users = useStore(selectUsers);
  const found = state.kind === 'found' ? users.find((u) => u.id === state.id) : undefined;

  const look = async () => {
    onError(null);
    setState({ kind: 'busy' });
    try {
      const id = await findPersonByEmail(addr);
      setState(id ? { kind: 'found', id } : { kind: 'none' });
    } catch (e) {
      setState({ kind: 'idle' });
      onError((e as Error).message);
    }
  };
  const invite = async () => {
    onError(null);
    try {
      const r = await inviteByEmail(addr);
      if (r.status === 'existing') setState({ kind: 'sent', text: `We sent them a travel friend request.` });
      else {
        await openInviteEmail({ to: [r.email], fromName: me.name, code: r.code! });
        setState({ kind: 'sent', text: `Invite ready for ${r.email}. When they sign up with that email you'll be travel friends automatically.` });
      }
    } catch (e) {
      onError((e as Error).message);
    }
  };

  return (
    <View style={{ gap: Spacing.two, padding: Spacing.three, borderRadius: 12, backgroundColor: theme.backgroundElement }}>
      {state.kind === 'found' && found ? (
        <>
          <ThemedText type="smallBold">Found them</ThemedText>
          <PersonRow person={found} onError={onError} />
        </>
      ) : state.kind === 'none' ? (
        <>
          <ThemedText type="smallBold">No one on Getmethere has {addr}</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            They may not have an account yet, or they keep their profile private. Invite them, and when they sign up with that email you&apos;ll be travel friends.
          </ThemedText>
          <View style={{ alignSelf: 'flex-start' }}>
            <Button label="Invite them" onPress={invite} />
          </View>
        </>
      ) : state.kind === 'sent' ? (
        <ThemedText type="small">{state.text}</ThemedText>
      ) : (
        <>
          <ThemedText type="small" themeColor="textSecondary">
            Looking for someone by email? We only match the full address, and never show anyone&apos;s email.
          </ThemedText>
          <View style={{ alignSelf: 'flex-start' }}>
            <Button label={state.kind === 'busy' ? 'Looking…' : `Find ${addr}`} onPress={look} disabled={state.kind === 'busy'} />
          </View>
        </>
      )}
    </View>
  );
}
