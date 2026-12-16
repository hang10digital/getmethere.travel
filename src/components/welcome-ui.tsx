import { router, usePathname, type Href } from 'expo-router';
import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui';
import { Accent, AccentTint, Spacing } from '@/constants/theme';
import { saveWelcome } from '@/lib/api';
import { selectCurrentUser, useStore } from '@/lib/store';
import { requestWelcomeEmail } from '@/lib/email-admin';
import { isNewAccount, stepsFilled, useWelcome, WELCOME_STEPS } from '@/lib/welcome';

/** Pages a new account lands on after signing up with nothing else to do: the welcome may open over them. */
const LANDINGS = new Set(['/', '/home', '/trips']);
let opened = false;

/**
 * Opens the first-run welcome once, for a new account that hasn't seen it, when it lands on Home or My travel.
 * Someone who signed up from a Save, + or an invite stays on that page so the action finishes; they get the
 * "Finish setting up" card on Home instead. Never opens twice in one visit (Back from it stays back).
 */
export function WelcomeHost() {
  const user = useStore(selectCurrentUser);
  const pathname = usePathname();
  const { autoOpen } = useWelcome();
  // The welcome email, once (the server checks the account is new and it hasn't gone before).
  useEffect(() => {
    if (user && isNewAccount()) requestWelcomeEmail();
  }, [user]);
  useEffect(() => {
    if (!user || !autoOpen || opened || !LANDINGS.has(pathname)) return;
    // A moment's pause so a resumed action (join-prompt.ts) on this page finishes first.
    const t = setTimeout(() => {
      if (opened) return;
      opened = true;
      router.push(pathname === '/' ? '/welcome' : ({ pathname: '/welcome', params: { next: pathname } } as Href));
    }, 700);
    return () => clearTimeout(t);
  }, [user, autoOpen, pathname]);
  return null;
}

/**
 * "Finish setting up": on Home and My travel for new accounts that skipped the welcome (or haven't opened it
 * yet). Says how many quick steps are left; × hides it for good.
 */
export function WelcomeCard() {
  const user = useStore(selectCurrentUser);
  const { showCard } = useWelcome();
  if (!user || !showCard) return null;
  const filled = stepsFilled(user);
  const left = WELCOME_STEPS.filter((st) => !filled[st]).length;
  if (!left) return null;
  return (
    <View style={[s.card, { backgroundColor: AccentTint }]}>
      <View style={{ flex: 1, minWidth: 200, gap: 2 }}>
        <ThemedText type="smallBold" style={{ fontSize: 17, color: '#0B3B35' }}>
          Finish setting up
        </ThemedText>
        <ThemedText type="small" style={{ color: '#2E5A54' }}>
          {left === 1 ? 'One quick step left' : `${left} quick steps left`}: home airport, dream places and how you like to travel, so deals and ideas fit you.
        </ThemedText>
      </View>
      <View style={s.actions}>
        <Button label="Continue" size="sm" variant="secondary" onPress={() => router.push('/welcome')} />
        <Pressable onPress={() => void saveWelcome('hidden')} hitSlop={10} accessibilityRole="button" accessibilityLabel="Hide this">
          <ThemedText style={{ color: '#2E5A54', fontSize: 20, lineHeight: 22 }}>×</ThemedText>
        </Pressable>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  card: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: Spacing.three, borderRadius: 16, padding: Spacing.four, borderLeftWidth: 4, borderLeftColor: Accent },
  actions: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
});
