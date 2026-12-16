import { Link } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { countryByCode, flag } from '@/lib/countries';
import { formatDay } from '@/lib/dates';
import { copyText } from '@/lib/share';
import { maskNumber, passportWarning, SEAT_PREFS, type TravelDocs } from '@/lib/travel-docs';
import { saveTravelDocs, useDocsAccess, useTravelDocs } from '@/lib/travel-docs-api';

import { ThemedText } from './themed-text';

const Warning = '#B45309';

/** A small text action: "Show", "Copy", "Edit". */
export function TextAction({ label, onPress, color = Accent }: { label: string; onPress: () => void; color?: string }) {
  return (
    <Pressable onPress={onPress} hitSlop={8} accessibilityRole="button">
      <ThemedText type="small" style={{ color, fontWeight: '600' }}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

/**
 * A number shown masked ("•••• 4821") with Show and Copy. Hidden again when you leave the page.
 */
export function SecretValue({ value, label }: { value: string; label?: string }) {
  const [shown, setShown] = useState(false);
  const [copied, setCopied] = useState<boolean | null>(null);
  const copy = async () => {
    const ok = await copyText(value);
    setCopied(ok);
    setTimeout(() => setCopied(null), 1600);
  };
  return (
    <View style={styles.secret}>
      <ThemedText style={styles.mono} accessibilityLabel={shown ? `${label ?? 'Number'} ${value}` : `${label ?? 'Number'} hidden`}>
        {shown ? value : maskNumber(value)}
      </ThemedText>
      <TextAction label={shown ? 'Hide' : 'Show'} onPress={() => setShown(!shown)} />
      <TextAction label={copied === true ? 'Copied ✓' : copied === false ? 'Copy failed' : 'Copy'} onPress={copy} />
    </View>
  );
}

/** A plain one-line text input for numbers: no autocorrect, no suggestions. */
export function NumberInput({
  value,
  onChangeText,
  placeholder,
  maxLength = 30,
  label,
  onSubmit,
}: {
  value: string;
  onChangeText: (t: string) => void;
  placeholder?: string;
  maxLength?: number;
  label: string;
  onSubmit?: () => void;
}) {
  const theme = useTheme();
  return (
    <TextInput
      value={value}
      onChangeText={(t) => onChangeText(t.replace(/[^A-Za-z0-9 -]/g, ''))}
      placeholder={placeholder}
      placeholderTextColor={theme.textSecondary}
      autoCapitalize="characters"
      autoCorrect={false}
      autoComplete="off"
      spellCheck={false}
      maxLength={maxLength}
      accessibilityLabel={label}
      onSubmitEditing={onSubmit}
      style={[styles.input, { color: theme.text, borderColor: theme.backgroundSelected, backgroundColor: theme.background }]}
    />
  );
}

/**
 * A loyalty program's member number on a wallet tile: masked with Show/Copy, or a field to add one.
 * Stored with your travel documents (encrypted, private), not in the wallet itself.
 */
export function MemberNumber({ id, name }: { id: string; name: string }) {
  const { docs, loaded } = useTravelDocs();
  const access = useDocsAccess();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState<string | null>(null);
  if (!loaded || !access) return null;
  const current = docs.members[id];

  const save = async (value: string) => {
    setError(null);
    const members = { ...docs.members };
    if (value.trim()) members[id] = value.trim();
    else delete members[id];
    try {
      await saveTravelDocs({ ...docs, members });
      setEditing(false);
    } catch (e) {
      setError((e as Error).message);
    }
  };

  if (editing) {
    return (
      <View style={{ gap: Spacing.one }}>
        <ThemedText type="small" themeColor="textSecondary">
          {name} member number
        </ThemedText>
        <View style={styles.editRow}>
          <View style={{ flex: 1 }}>
            <NumberInput label={`${name} member number`} value={draft} onChangeText={setDraft} placeholder="e.g. AB123456" onSubmit={() => save(draft)} />
          </View>
          <TextAction label="Save" onPress={() => save(draft)} />
          <TextAction label="Cancel" onPress={() => setEditing(false)} />
        </View>
        {error ? (
          <ThemedText type="small" style={{ color: Warning }}>
            {error}
          </ThemedText>
        ) : null}
      </View>
    );
  }
  if (!current) {
    return (
      <TextAction
        label="+ Add member number"
        onPress={() => {
          setDraft('');
          setEditing(true);
        }}
      />
    );
  }
  return (
    <View style={styles.memberRow}>
      <ThemedText type="small" themeColor="textSecondary">
        Member #
      </ThemedText>
      <SecretValue value={current} label={`${name} member number`} />
      <TextAction
        label="Edit"
        onPress={() => {
          setDraft(current);
          setEditing(true);
        }}
      />
    </View>
  );
}

/**
 * On a trip page: your passport runs out before, or within 6 months after, a trip abroad.
 * Only you see it; it reads your own travel documents.
 */
export function PassportNotice({ end, countries, docs }: { end: string | null; countries: string[]; docs?: TravelDocs }) {
  const mine = useTravelDocs();
  const warning = passportWarning(docs ?? mine.docs, end, countries);
  if (!warning) return null;
  const p = warning.passport;
  const country = countryByCode(p.country)?.name ?? p.country;
  const expired = warning.level === 'expired';
  return (
    <View style={[styles.notice, { borderColor: `${Warning}55`, backgroundColor: `${Warning}12` }]}>
      <ThemedText style={{ fontSize: 22, lineHeight: 28 }}>🛂</ThemedText>
      <View style={{ flex: 1, gap: 2 }}>
        <ThemedText type="smallBold">
          {expired ? `Your ${country} passport expires before this trip ends` : `Your ${country} passport has less than 6 months left after this trip`}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {flag(p.country)} It expires {formatDay(p.expires!)}, {p.expires!.slice(0, 4)}. Many countries want it valid until{' '}
          {formatDay(warning.needUntil)}, {warning.needUntil.slice(0, 4)}, 6 months after you leave. Check the entry rules for where you&apos;re going, and renew
          early if you can.
        </ThemedText>
        <Link href="/settings/travel">
          <ThemedText type="small" style={{ color: Accent }}>
            Travel documents →
          </ThemedText>
        </Link>
      </View>
    </View>
  );
}

/** On one of your flights: your seat and meal picks as a reminder. Only you see it; it reads your own travel documents. */
export function SeatMealReminder() {
  const { docs } = useTravelDocs();
  const seat = docs.seat && docs.seat !== 'any' ? SEAT_PREFS.find((s) => s.value === docs.seat)?.label : undefined;
  if (!seat && !docs.meal) return null;
  return (
    <ThemedText type="small" themeColor="textSecondary">
      Your {[seat ? `seat: ${seat}` : '', docs.meal ? `Meal: ${docs.meal}` : ''].filter(Boolean).join(' · ')}. Only you see this. Ask for it with the airline. (
      <Link href="/settings/travel">
        <ThemedText type="small" style={{ color: Accent }}>
          Edit
        </ThemedText>
      </Link>
      )
    </ThemedText>
  );
}

const styles = StyleSheet.create({
  secret: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, flexWrap: 'wrap' },
  mono: { fontVariant: ['tabular-nums'], letterSpacing: 0.5, fontFamily: 'monospace', fontSize: 15 },
  input: { borderWidth: 1, borderRadius: Spacing.two, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two, fontSize: 16, minWidth: 0 },
  editRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  memberRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, flexWrap: 'wrap' },
  notice: { flexDirection: 'row', gap: Spacing.three, borderWidth: 1, borderRadius: 14, padding: Spacing.three, alignItems: 'flex-start' },
});
