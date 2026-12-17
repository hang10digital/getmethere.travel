import { useState } from 'react';
import { Linking, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { cleanHandle, PAY_APPS, payLink, type PayHandles } from '@/lib/pay-links';

import { ThemedText } from './themed-text';
import { Button } from './ui';

/** "Pay with Venmo · PayPal · Wise" under a payment you owe, for the apps the person you owe has set up. */
export function PayWith({ handles, amount, currency, note }: { handles: PayHandles | undefined; amount: number; currency: string; note: string }) {
  const options = PAY_APPS.map((a) => ({ app: a, href: handles?.[a.key] ? payLink(a.key, handles[a.key]!, amount, currency, note) : null })).filter((o) => o.href);
  if (!options.length) return null;
  return (
    <View style={styles.links}>
      <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
        Pay with
      </ThemedText>
      {options.map((o) => (
        <Pressable key={o.app.key} onPress={() => Linking.openURL(o.href!)} hitSlop={6} accessibilityRole="link" accessibilityLabel={`Pay with ${o.app.label}`}>
          <ThemedText type="small" style={{ color: Accent, fontWeight: '700', fontSize: 12 }}>
            {o.app.label}
          </ThemedText>
        </Pressable>
      ))}
      <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
        (opens the app; mark it paid here once sent)
      </ThemedText>
    </View>
  );
}

/** Your own Venmo, PayPal and Wise usernames, so friends settling up with you get one-tap payment links. */
export function PayHandlesEditor({ mine, onSave, onError, startOpen }: { mine: PayHandles | undefined; onSave: (next: PayHandles) => Promise<void>; onError: (message: string | null) => void; /** Settings: always show the fields (no Cancel). */ startOpen?: boolean }) {
  const theme = useTheme();
  const [open, setOpen] = useState(!!startOpen);
  const [saved, setSaved] = useState(false);
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const have = PAY_APPS.filter((a) => mine?.[a.key]).map((a) => a.label);
  const value = (k: keyof PayHandles) => draft[k] ?? mine?.[k] ?? '';

  const save = async () => {
    const next: PayHandles = {};
    for (const a of PAY_APPS) {
      const raw = value(a.key).trim();
      if (!raw) continue;
      const clean = cleanHandle(a.key, raw);
      if (!clean) return onError(`That doesn’t look like a ${a.label} username.`);
      next[a.key] = clean;
    }
    setBusy(true);
    try {
      await onSave(next);
      onError(null);
      setDraft({});
      setSaved(true);
      if (!startOpen) setOpen(false);
    } catch (e) {
      onError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  if (!open) {
    return (
      <Pressable onPress={() => setOpen(true)} accessibilityRole="button" hitSlop={6}>
        <ThemedText type="small" style={{ color: Accent, fontWeight: '600' }}>
          {have.length ? `Your payment links: ${have.join(', ')} · change` : 'Add your Venmo, PayPal or Wise so friends can pay you in one tap'}
        </ThemedText>
      </Pressable>
    );
  }
  return (
    <View style={[styles.editor, { borderColor: theme.backgroundSelected }]}>
      {startOpen ? null : <ThemedText type="smallBold">Your payment links</ThemedText>}
      <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
        Only people you share a trip with can see these. Usernames only: never your account or card numbers.
      </ThemedText>
      {PAY_APPS.map((a) => (
        <View key={a.key} style={{ gap: 2 }}>
          <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
            {a.label} · {a.hint}
          </ThemedText>
          <TextInput
            value={value(a.key)}
            onChangeText={(t) => {
              setSaved(false);
              setDraft((d) => ({ ...d, [a.key]: t }));
            }}
            placeholder={a.placeholder}
            placeholderTextColor={theme.textSecondary}
            autoCapitalize="none"
            autoCorrect={false}
            maxLength={80}
            accessibilityLabel={`${a.label} username`}
            style={[styles.input, { color: theme.text, borderColor: theme.backgroundSelected }]}
          />
        </View>
      ))}
      <View style={{ flexDirection: 'row', gap: Spacing.two }}>
        <Button label={busy ? 'Saving…' : 'Save'} size="sm" disabled={busy} onPress={save} />
        {startOpen ? null : <Button label="Cancel" size="sm" variant="tertiary" onPress={() => { setDraft({}); setOpen(false); }} />}
        {saved && startOpen ? (
          <ThemedText type="small" style={{ alignSelf: 'center', color: Accent }}>
            ✓ Saved
          </ThemedText>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  links: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: Spacing.two, rowGap: 2 },
  editor: { borderWidth: 1, borderRadius: 14, padding: Spacing.three, gap: Spacing.two },
  input: { borderWidth: 1, borderRadius: 10, paddingHorizontal: Spacing.two, paddingVertical: 8, fontSize: 14 },
});
