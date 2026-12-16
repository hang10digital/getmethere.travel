import { Link } from 'expo-router';
import { useState } from 'react';
import { Linking, Platform, Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { countryByCode, flag } from '@/lib/countries';
import { countryPath } from '@/lib/country-guide';
import { applyBy, entryLink, entryShort, entrySource, entryTodo, needsAction, passportName, type EntryAnswer } from '@/lib/entry-check';
import { IDP_LINKS, type IdpAnswer } from '@/lib/driving-rules';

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

/** A small link-style action. */
function Act({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" hitSlop={6}>
      <ThemedText type="small" style={{ color: Accent, fontWeight: '700' }}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

const fmtDay = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });

/**
 * On a trip page, for you only: what to sort before you fly. Countries that need a travel permit, e-visa or
 * visa on your passport (with an apply-by date and "Add to To do"), a yellow fever certificate, an International
 * Driving Permit for a rental car, and a trusted traveller membership running out. Nothing to do shows nothing.
 * "Got it" puts it away until something new turns up.
 */
export function EntryNotice({
  tripId,
  start,
  answers,
  idp = [],
  yellowFever = [],
  ktn,
  today,
  onAddTodo,
}: {
  tripId: string;
  start?: string | null;
  answers: EntryAnswer[];
  idp?: IdpAnswer[];
  yellowFever?: string[];
  /** A trusted traveller membership that runs out before the trip ends. */
  ktn?: { label: string; expires: string } | null;
  today: string;
  onAddTodo?: (title: string, due?: string) => Promise<void>;
}) {
  const theme = useTheme();
  const todo = answers.filter((a) => needsAction(a.kind));
  const sig = [signature(todo), idp.map((i) => `${i.dest}:${i.need}`).join(','), yellowFever.join(','), ktn?.expires ?? ''].join('|');
  const [seen, setSeen] = useState(() => readSeen(tripId));
  const [added, setAdded] = useState<string[]>([]);
  const count = todo.length + idp.length + yellowFever.length + (ktn ? 1 : 0);
  if (!count || seen === sig) return null;
  const dual = new Set(answers.map((a) => a.passport)).size > 1;
  const add = (title: string, due?: string) =>
    onAddTodo
      ? () => {
          setAdded((a) => [...a, title]);
          void onAddTodo(title, due).catch(() => setAdded((a) => a.filter((x) => x !== title)));
        }
      : undefined;
  const todoAction = (title: string, due?: string) => {
    if (added.includes(title)) {
      return (
        <ThemedText type="small" style={{ color: Accent }}>
          ✓ Added to To do
        </ThemedText>
      );
    }
    const press = add(title, due);
    return press ? <Act label="+ Add to To do" onPress={press} /> : null;
  };
  return (
    <View style={[styles.notice, { borderColor: `${Warning}55`, backgroundColor: `${Warning}12` }]}>
      <ThemedText style={{ fontSize: 22, lineHeight: 28 }}>🛂</ThemedText>
      <View style={{ flex: 1, gap: Spacing.three }}>
        <View style={styles.head}>
          <ThemedText type="smallBold" style={{ flexShrink: 1 }}>
            {count === 1 ? 'Something to sort before you fly' : `${count} things to sort before you fly`}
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
        {todo.map((a) => {
          const by = applyBy(a, start);
          const name = countryByCode(a.dest)?.name ?? a.dest;
          const what = a.kind === 'eta' ? 'travel permit' : a.kind === 'evisa' ? 'e-visa' : 'visa';
          return (
            <View key={a.dest} style={{ gap: 2 }}>
              <EntryRow a={a} showPassport={dual} />
              {by ? (
                <View style={styles.links}>
                  <ThemedText type="small" style={{ color: by <= today ? Warning : theme.text, fontWeight: '700' }}>
                    {by <= today ? 'Apply now' : `Apply by ${fmtDay(by)}`}
                  </ThemedText>
                  {todoAction(`Apply for ${name} ${what}`, by > today ? by : undefined)}
                </View>
              ) : null}
            </View>
          );
        })}
        {yellowFever.map((c) => (
          <View key={`yf-${c}`} style={{ gap: 2 }}>
            <ThemedText type="smallBold">
              {flag(c)} {countryByCode(c)?.name ?? c} · Yellow fever certificate
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              Every arriving traveller must show proof of yellow fever vaccination (the yellow card). Get the jab at least 10 days before you arrive; it
              lasts for life. Also ask a travel clinic about malaria tablets and other vaccines.
            </ThemedText>
            <View style={styles.links}>
              <Link href={'/how-to/health-entry-rules' as never}>
                <ThemedText type="small" style={{ color: Accent }}>
                  Health entry rules
                </ThemedText>
              </Link>
              {todoAction(`Yellow fever vaccine for ${countryByCode(c)?.name ?? c}`)}
            </View>
          </View>
        ))}
        {idp.map((i) => (
          <View key={`idp-${i.dest}`} style={{ gap: 2 }}>
            <ThemedText type="smallBold">
              {flag(i.dest)} {countryByCode(i.dest)?.name ?? i.dest} ·{' '}
              {i.need === 'required' ? 'International Driving Permit needed' : i.need === 'recommended' ? 'International Driving Permit advised' : 'Your licence isn’t valid'}
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              You have a rental car there. {i.note} Get it in the country that issued your licence, before you go, and carry it with your licence.
            </ThemedText>
            <View style={styles.links}>
              {i.need !== 'not-valid'
                ? IDP_LINKS.filter((l) => (i.licence === 'GB' ? l.url.includes('gov.uk') : i.licence === 'US' ? l.url.includes('aaa') : false)).map((l) => (
                    <Pressable key={l.url} onPress={() => Linking.openURL(l.url)} accessibilityRole="link" hitSlop={4}>
                      <ThemedText type="small" style={{ color: Accent, fontWeight: '600' }}>
                        {l.label} →
                      </ThemedText>
                    </Pressable>
                  ))
                : null}
              {i.need !== 'not-valid' ? todoAction(`Get an International Driving Permit (${countryByCode(i.dest)?.name ?? i.dest})`) : null}
            </View>
          </View>
        ))}
        {ktn ? (
          <View style={{ gap: 2 }}>
            <ThemedText type="smallBold">🛃 Your {ktn.label} runs out {ktn.expires < today ? 'before this trip' : `on ${fmtDay(ktn.expires)}`}</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              Renewing can take months, but you can usually keep using it while a renewal applied for before it expires is pending. Renew now.
            </ThemedText>
          </View>
        ) : null}
        <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
          {todo.length ? `Entry is for a holiday, on ${dual ? 'your easiest passport' : `your ${passportName(todo[0].passport)}`}. ` : ''}Rules change: confirm on the official
          sites before you fly. Only you see this.{' '}
          <Link href="/settings/travel">
            <ThemedText type="small" style={{ color: theme.textSecondary, textDecorationLine: 'underline', fontSize: 12 }}>
              Your private details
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
