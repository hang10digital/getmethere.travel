/**
 * "Something wrong?": a quiet link at the foot of lounge, airport, airline, hotel, place, city and country
 * pages. It opens a short form: what's wrong (a field from data-trust.ts FIELDS), what's right, and an
 * optional source link, whose tier is shown as they type (source-tiers.ts). Sending it opens an Admin →
 * Support ticket and moves the record to the front of the re-check queue (data-health.sql); the weekly
 * re-check applies the fix itself when a trusted page confirms it, and thanks them.
 *
 * Also shows any fix a source already confirmed, as a small dated note, until it's folded into the data.
 */
import { usePathname } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { FIELDS, fixesFor, type DataRef } from '@/lib/data-trust';
import { sendReport, useDataStatusVersion } from '@/lib/data-status';
import { hostOf, tierNote } from '@/lib/source-tiers';
import { selectCurrentUser, useStore } from '@/lib/store';

import { ItemSheet } from './itinerary-views';
import { ThemedText } from './themed-text';
import { Button, Chip, ErrorText, Field } from './ui';

const OTHER = 'Something else';
const NO_VALUE = /closed|stopped/i;

/** The link and its form. Put it at the end of the page's main column. */
export function SomethingWrong({ record, style }: { record: DataRef | null | undefined; style?: object }) {
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  useDataStatusVersion();
  if (!record) return null;
  const fixes = fixesFor(record.kind, record.key);
  return (
    <View style={[styles.wrap, style]}>
      {fixes.length ? (
        <View style={[styles.fixes, { backgroundColor: theme.backgroundElement }]}>
          {fixes.slice(0, 3).map((f, i) => (
            <ThemedText key={i} type="small" themeColor="textSecondary">
              Updated {shortDay(f.at)} from a traveller’s report: <ThemedText type="small">{f.field}</ThemedText> is now “{f.value}”
              {f.source ? ` (checked on ${hostOf(f.source)?.host ?? 'the source'})` : ''}.
            </ThemedText>
          ))}
        </View>
      ) : null}
      <Pressable onPress={() => setOpen(true)} accessibilityRole="button" hitSlop={8} style={({ pressed }) => [styles.link, pressed ? { opacity: 1 } : null]}>
        <ThemedText type="small" themeColor="textSecondary" style={styles.linkText}>
          Something wrong?
        </ThemedText>
      </Pressable>
      {open ? <ReportSheet record={record} onClose={() => setOpen(false)} /> : null}
    </View>
  );
}

function shortDay(iso: string) {
  const d = new Date(`${iso}T12:00:00Z`);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
}

function ReportSheet({ record, onClose }: { record: DataRef; onClose: () => void }) {
  const theme = useTheme();
  const page = usePathname();
  const user = useStore(selectCurrentUser);
  const [field, setField] = useState<string | null>(null);
  const [value, setValue] = useState('');
  const [source, setSource] = useState('');
  const [note, setNote] = useState('');
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState<{ ticket: number | null } | null>(null);
  const fields = [...FIELDS[record.kind], OTHER];
  const needsValue = !!field && !NO_VALUE.test(field);
  const link = source.trim();
  const linkOk = !link || !!hostOf(link);

  const submit = async () => {
    if (!field) return setError('Pick what’s wrong first.');
    if (needsValue && !value.trim() && !note.trim()) return setError('Tell us what’s right, or add a note.');
    if (!linkOk) return setError('The source should be a web link.');
    setBusy(true);
    setError(null);
    try {
      const res = await sendReport({
        ...record,
        page,
        field: field === OTHER ? 'Something else' : field,
        value: needsValue ? value.trim() || undefined : undefined,
        sourceUrl: link ? (/^https?:\/\//i.test(link) ? link : `https://${link}`) : undefined,
        note: note.trim() || undefined,
        email: user ? undefined : email.trim() || undefined,
      });
      setSent(res);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'That didn’t send. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <ItemSheet onClose={onClose} panel={{ maxWidth: 520, backgroundColor: theme.background }}>
      {sent ? (
        <View style={styles.form}>
          <ThemedText type="subtitle" style={styles.title}>
            Thanks, that helps
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            We’ll check it against the official page. If it’s confirmed, the page updates on its own
            {user ? ' and we’ll let you know.' : '.'}
            {sent.ticket ? ` Your reference is #${sent.ticket}.` : ''}
          </ThemedText>
          <Button label="Done" onPress={onClose} />
        </View>
      ) : (
        <View style={styles.form}>
          <View>
            <ThemedText type="subtitle" style={styles.title}>
              Something wrong?
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {record.label}
            </ThemedText>
          </View>
          <View style={styles.block}>
            <ThemedText type="smallBold">What’s wrong?</ThemedText>
            <View style={styles.chips}>
              {fields.map((f) => (
                <Chip key={f} label={f} selected={field === f} onPress={() => setField(f)} />
              ))}
            </View>
          </View>
          {needsValue ? (
            <Field label="What’s right?" value={value} onChangeText={setValue} maxLength={300} placeholder={placeholderFor(field)} />
          ) : null}
          {field ? (
            <>
              <View style={styles.block}>
                <Field
                  label="Where did you see it? (optional)"
                  value={source}
                  onChangeText={setSource}
                  maxLength={600}
                  placeholder="https://… the official page is best"
                  autoCapitalize="none"
                  keyboardType="url"
                />
                {link && linkOk ? (
                  <ThemedText type="small" themeColor="textSecondary">
                    {tierNote(link)}
                  </ThemedText>
                ) : null}
              </View>
              <Field label="Anything else? (optional)" value={note} onChangeText={setNote} maxLength={1000} multiline />
              {!user ? (
                <Field
                  label="Your email, if you’d like a reply (optional)"
                  value={email}
                  onChangeText={setEmail}
                  maxLength={254}
                  autoCapitalize="none"
                  keyboardType="email-address"
                />
              ) : null}
            </>
          ) : null}
          <ErrorText message={error} />
          <View style={styles.actions}>
            <Button label={busy ? 'Sending…' : 'Send'} onPress={submit} disabled={busy || !field} />
            <Button label="Cancel" variant="tertiary" onPress={onClose} />
          </View>
        </View>
      )}
    </ItemSheet>
  );
}

function placeholderFor(field: string | null): string {
  if (!field) return '';
  if (/terminal/i.test(field)) return 'e.g. Terminal 3';
  if (/hours/i.test(field)) return 'e.g. 5am–11pm daily';
  if (/where/i.test(field)) return 'e.g. Concourse B, near gate B12';
  if (/fee|price|cost|bonus/i.test(field)) return 'e.g. $95 a year';
  if (/date/i.test(field)) return 'e.g. 12–15 March 2027';
  return 'What it should say';
}

const styles = StyleSheet.create({
  wrap: { marginTop: Spacing.four, gap: Spacing.two, alignItems: 'flex-start' },
  fixes: { borderRadius: 12, padding: Spacing.two, gap: 4, alignSelf: 'stretch' },
  link: { opacity: 0.85, paddingVertical: 2 },
  linkText: { textDecorationLine: 'underline', fontSize: 13 },
  form: { gap: Spacing.three },
  title: { fontSize: 22, lineHeight: 28 },
  block: { gap: Spacing.two },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  actions: { flexDirection: 'row', gap: Spacing.two, alignItems: 'center' },
});
