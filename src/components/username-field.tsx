import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { useDebounced } from '@/hooks/use-debounced';
import { useTheme } from '@/hooks/use-theme';
import { handleAvailable } from '@/lib/api';
import { cleanHandle, HANDLE_MAX, handleProblem, profilePath } from '@/lib/profile';
import { siteUrl } from '@/lib/share';

import { ThemedText } from './themed-text';
import { CharCount } from './ui';

export type UsernameStatus = 'empty' | 'invalid' | 'checking' | 'taken' | 'ok';

const RED = '#D93F3F';

/**
 * Your username, which is also your profile link (getmethere.travel/u/<username>). Cleans what you type
 * (lowercase letters, numbers and _), checks the rules as you type and asks the database whether it's free
 * a moment after you stop. `onStatus` tells the form whether it can save.
 */
export function UsernameField({
  userId,
  current,
  value,
  onChange,
  suggested,
  onStatus,
}: {
  userId: string;
  /** The username saved now: always "available" to you. */
  current: string;
  value: string;
  onChange: (v: string) => void;
  suggested: string;
  onStatus: (s: UsernameStatus) => void;
}) {
  const theme = useTheme();
  const [check, setCheck] = useState<{ handle: string; taken: boolean } | null>(null);
  const settled = useDebounced(value, 400);
  const problem = value ? handleProblem(value) : null;

  useEffect(() => {
    let live = true;
    if (!settled || handleProblem(settled) || settled === current) return;
    handleAvailable(settled).then(
      (ok) => live && setCheck({ handle: settled, taken: !ok }),
      () => live && setCheck({ handle: settled, taken: false }),
    );
    return () => {
      live = false;
    };
  }, [settled, current]);

  const status: UsernameStatus = !value
    ? 'empty'
    : problem
      ? 'invalid'
      : value === current
        ? 'ok'
        : check?.handle === value
          ? check.taken
            ? 'taken'
            : 'ok'
          : 'checking';
  useEffect(() => onStatus(status), [status, onStatus]);

  const link = siteUrl(profilePath({ id: userId, username: status === 'ok' ? value : undefined })).replace(/^https?:\/\//, '');
  const bad = status === 'invalid' || status === 'taken';
  const line =
    status === 'invalid'
      ? problem
      : status === 'taken'
        ? `@${value} is taken. Try another.`
        : status === 'checking'
          ? 'Checking…'
          : status === 'ok'
            ? value === current
              ? link
              : `Available · ${link}`
            : 'Lowercase letters, numbers and _ only.';

  return (
    <View style={styles.field}>
      <View style={styles.head}>
        <ThemedText type="smallBold">Username</ThemedText>
        <CharCount value={value} max={HANDLE_MAX} />
      </View>
      <View style={[styles.box, { borderColor: bad ? RED : theme.backgroundSelected, backgroundColor: theme.background }]}>
        <ThemedText themeColor="textSecondary">@</ThemedText>
        <TextInput
          value={value}
          onChangeText={(t) => onChange(cleanHandle(t))}
          placeholder={suggested}
          placeholderTextColor={theme.textSecondary}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="username"
          maxLength={HANDLE_MAX}
          style={[styles.input, { color: theme.text }]}
          accessibilityLabel="Username"
        />
        {status === 'ok' && value !== current ? <ThemedText style={{ color: Accent }}>✓</ThemedText> : null}
      </View>
      <View style={styles.under}>
        <ThemedText type="small" numberOfLines={1} style={{ flexShrink: 1, color: bad ? RED : status === 'ok' && value !== current ? Accent : theme.textSecondary }}>
          {line}
        </ThemedText>
        {!value ? (
          <Pressable onPress={() => onChange(suggested)} hitSlop={6}>
            <ThemedText type="small" style={{ color: Accent }}>
              Use @{suggested}
            </ThemedText>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: Spacing.one, maxWidth: 420 },
  box: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: Spacing.two, paddingHorizontal: Spacing.three, gap: 2 },
  input: { flex: 1, paddingVertical: Spacing.two, fontSize: 16, outlineStyle: 'none' } as object,
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  under: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, minHeight: 18 },
});
