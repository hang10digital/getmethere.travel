import { Link } from 'expo-router';
import { useState } from 'react';
import { Linking, Platform, Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { countryByCode, flag } from '@/lib/countries';
import { countryPath } from '@/lib/country-guide';
import { entryLink, entryShort, entrySource, entryTodo, needsAction, passportName, type EntryAnswer } from '@/lib/entry-check';

const Warning = '#C98A00';
const SEEN_KEY = 'getmethere-entry-seen';

/** Per trip: the answers they said "Got it" to. The card comes back when something new needs doing. */
function readSeen(tripId: string): string {
  if (Platform.OS !== 'web' || typeof localStorage === 'undefined') return '';
  try {
    return (JSON.parse(localStorage.getItem(SEEN_KEY) ?? '{}') as Record<string, string>)[tripId] ?? '';
  } catch {
    return '';
  }
}
function writeSeen(tripId: string, sig: string) {
  if (Platform.OS !== 'web' || typeof localStorage === 'undefined') return;
  try {
    const all = JSON.parse(localStorage.getItem(SEEN_KEY) ?? '{}') as Record<string, string>;
    all[tripId] = sig;
    localStorage.setItem(SEEN_KEY, JSON.stringify(all));
  } catch {
    // Not saved: it shows again next visit.
  }
}

const signature = (list: EntryAnswer[]) => list.map((a) => `${a.dest}:${a.passport}:${a.kind}`).join(',');

/** One country: what you need, what to do, the official link and where the rule comes from. */
export function EntryRow({ a, showPassport }: { a: EntryAnswer; showPassport?: boolean }) {
  const name = countryByCode(a.dest)?.name ?? a.dest;
  const link = entryLink(a);
  return (
    <View style={{ gap: 2 }}>
      <ThemedText type="smallBold">
        {flag(a.dest)} {name} · {entryShort(a)}
        {showPassport ? <ThemedText type="small" themeColor="textSecondary">{`  (${passportName(a.passport)})`}</ThemedText> : null}
      </ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        {entryTodo(a)}
        {a.rule?.note ? ` ${a.rule.note}` : ''}
      </ThemedText>
      <View style={styles.links}>
        {a.kind !== 'home' ? (
          <Pressable onPress={() => Linking.openURL(link.url)} accessibilityRole="link" hitSlop={4}>
            <ThemedText type="small" style={{ color: Accent, fontWeight: '600' }}>
              {link.label} →
            </ThemedText>
          </Pressable>
        ) : null}
        <Link href={countryPath(a.dest) as never}>
          <ThemedText type="small" style={{ color: Accent }}>
            {name} guide
          </ThemedText>
        </Link>
        <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
          {entrySource(a)}
        </ThemedText>
      </View>
    </View>
  );
}

/**
 * On a trip page, for you only: countries on the trip that need a travel permit, e-visa or visa on your
 * passport (your private nationality, or your saved passports). Visa-free trips show nothing. "Got it" puts it
 * away until something new turns up.
 */
export function EntryNotice({ tripId, answers }: { tripId: string; answers: EntryAnswer[] }) {
  const theme = useTheme();
  const todo = answers.filter((a) => needsAction(a.kind));
  const sig = signature(todo);
  const [seen, setSeen] = useState(() => readSeen(tripId));
  if (!todo.length || seen === sig) return null;
  const dual = new Set(answers.map((a) => a.passport)).size > 1;
  const blocked = todo.some((a) => a.kind === 'visa' || a.kind === 'closed');
  const title = todo.length === 1 ? 'Something to sort before you fly' : `${todo.length} countries on this trip need something before you fly`;
  return (
    <View style={[styles.notice, { borderColor: `${Warning}55`, backgroundColor: `${Warning}12` }]}>
      <ThemedText style={{ fontSize: 22, lineHeight: 28 }}>🛂</ThemedText>
      <View style={{ flex: 1, gap: Spacing.two }}>
        <View style={styles.head}>
          <ThemedText type="smallBold" style={{ flexShrink: 1 }}>
            {title}
          </ThemedText>
          <Pressable
            onPress={() => {
              writeSeen(tripId, sig);
              setSeen(sig);
            }}
            accessibilityRole="button"
            hitSlop={8}>
            <ThemedText type="small" themeColor="textSecondary">
              Got it
            </ThemedText>
          </Pressable>
        </View>
        {todo.map((a) => (
          <EntryRow key={a.dest} a={a} showPassport={dual} />
        ))}
        <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
          For a holiday, on {dual ? 'your easiest passport' : `your ${passportName(todo[0].passport)}`}. Rules change: confirm on the
          official site{blocked ? ' well before you book' : ' before you fly'}. Only you see this.{' '}
          <Link href="/settings">
            <ThemedText type="small" style={{ color: theme.textSecondary, textDecorationLine: 'underline', fontSize: 12 }}>
              Change nationality
            </ThemedText>
          </Link>
        </ThemedText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  notice: { flexDirection: 'row', gap: Spacing.three, borderWidth: 1, borderRadius: 14, padding: Spacing.three, alignItems: 'flex-start' },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: Spacing.three },
  links: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: Spacing.three, rowGap: 2 },
});
