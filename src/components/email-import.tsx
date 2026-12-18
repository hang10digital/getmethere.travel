import { Link } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { ItemRow } from '@/components/item-row';
import { ThemedText } from '@/components/themed-text';
import { LineIcon, type LineIconName } from '@/components/line-icon';
import { Button, Card, ErrorText, Row } from '@/components/ui';
import { Accent, Fonts, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatDay } from '@/lib/dates';
import {
  addFromImport,
  dismissImport,
  EMAIL_IMPORT_PLANS,
  emailItemCost,
  emailItemInput,
  pendingIndexes,
  PLANS_ADDRESS,
  reportImportProblem,
  skipFromImport,
  tripInboxAddress,
  loadSenderEmails,
  MAX_SENDER_EMAILS,
  removeSenderEmail,
  sendSenderCode,
  verifySenderEmail,
  type SenderEmail,
  type EmailImport,
} from '@/lib/email-import';
import { openExternal } from '@/lib/award-ideas';
import { copyText } from '@/lib/share';
import type { ItineraryItem, Trip, User } from '@/lib/types';

/** What an import that can't be added says, in one line. */
const NOTICE: Partial<Record<EmailImport['status'], (imp: EmailImport) => string>> = {
  processing: () => 'Reading this email…',
  not_travel: (i) => `No booking found in this email${i.files.length ? `. Its ${fileCount(i)} ${i.files.length === 1 ? 'is' : 'are'} in Files` : ''}.`,
  no_credits: (i) => `Not read: you're out of Travel credits${i.files.length ? `. Its ${fileCount(i)} ${i.files.length === 1 ? 'is' : 'are'} in Files` : ''}.`,
  needs_plan: (i) => `Reading booking emails comes with Explorer and Jetsetter${i.files.length ? `. Its ${fileCount(i)} ${i.files.length === 1 ? 'is' : 'are'} in Files` : ''}.`,
  failed: () => 'Something went wrong reading this email. Try forwarding it again.',
  rejected: (i) => `Not added: ${i.fromEmail} isn't the account email of anyone planning this trip. Forward it from the email you sign in with.`,
};
/** The same notes for a file read with AI on the Files tab (api/file-read.ts). */
const FILE_NOTICE: Partial<Record<EmailImport['status'], (imp: EmailImport) => string>> = {
  processing: () => 'Reading this file…',
  not_travel: (i) =>
    i.files.some((f) => f.idDocument)
      ? 'This looks like a passport or ID, so nothing was copied from it. Keep passport details in Travel documents instead, and think about removing the file.'
      : 'No booking found in this file.',
  no_credits: () => 'Not read: you’re out of Travel credits.',
  needs_plan: () => 'Reading files with AI comes with Explorer and up.',
  failed: () => 'Something went wrong reading this file. Try again from Files.',
};
/** Places from a shared link or screenshots (api/link-read.ts). */
const LINK_NOTICE: Partial<Record<EmailImport['status'], (imp: EmailImport) => string>> = {
  processing: () => 'Finding the places in this…',
  not_travel: () => 'No places found in this. Try a screenshot that shows the caption or the place names.',
  no_credits: () => 'Not read: you’re out of Travel credits.',
  failed: () => 'Something went wrong reading this. Try again from + Add → From a link.',
};
const noticeFor = (i: EmailImport) => (i.source === 'file' ? FILE_NOTICE : i.source === 'link' ? LINK_NOTICE : NOTICE)[i.status];
const sourceName = (i: EmailImport) => i.subject || (i.source === 'file' ? 'Uploaded file' : i.source === 'link' ? 'Shared link' : 'Forwarded email');
const fileCount = (i: EmailImport) => `${i.files.length} file${i.files.length === 1 ? '' : 's'}`;

/**
 * Plans found in forwarded emails, waiting above the itinerary for a planner to add them (each, or all at
 * once) or skip them. Also one-line notes for emails that couldn't be read. Nothing shows when there's none.
 */
export function EmailImports({
  imports,
  user,
  existing,
  onChange,
}: {
  imports: EmailImport[];
  user: User;
  /** The trip's plans, to mark ones that look already added. */
  existing: ItineraryItem[];
  onChange: (next: EmailImport | null, id: string) => void;
}) {
  const theme = useTheme();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  /** The import whose "Something wrong?" box is open, and the ones already reported. */
  const [reporting, setReporting] = useState<string | null>(null);
  const [reported, setReported] = useState<string[]>([]);
  const shown = imports.filter((i) => (i.status === 'ready' && pendingIndexes(i).length) || noticeFor(i));
  if (!shown.length) return null;

  const run = async (key: string, work: () => Promise<void>) => {
    setBusy(key);
    setError(null);
    try {
      await work();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong.');
    } finally {
      setBusy(null);
    }
  };
  const dismiss = (imp: EmailImport) => run(`${imp.id}:x`, async () => {
    await dismissImport(imp);
    onChange(null, imp.id);
  });

  return (
    <View style={{ gap: Spacing.two }}>
      {shown.map((imp) => {
        const report = (
          <ReportProblem
            imp={imp}
            open={reporting === imp.id}
            done={reported.includes(imp.id)}
            onOpen={() => setReporting(reporting === imp.id ? null : imp.id)}
            onSent={() => {
              setReported([...reported, imp.id]);
              setReporting(null);
            }}
          />
        );
        if (imp.status !== 'ready') {
          const canReport = imp.source === 'email' && (imp.status === 'not_travel' || imp.status === 'failed');
          return (
            <View key={imp.id} style={{ gap: Spacing.one }}>
            <View style={[styles.notice, { borderColor: theme.backgroundSelected }]}>
              <ThemedText type="small" themeColor="textSecondary" style={{ flex: 1 }}>
                <ThemedText type="smallBold">{sourceName(imp)}</ThemedText> · {noticeFor(imp)!(imp)}
                {imp.files.some((f) => f.idDocument) ? (
                  <>
                    {' '}
                    <Link href="/settings/travel" style={{ color: Accent, fontWeight: '600' }}>
                      Travel documents →
                    </Link>
                  </>
                ) : null}
              </ThemedText>
              {canReport && !reported.includes(imp.id) ? (
                <Pressable onPress={() => setReporting(reporting === imp.id ? null : imp.id)} hitSlop={8} accessibilityRole="button">
                  <ThemedText type="small" themeColor="textSecondary">
                    It was a booking?
                  </ThemedText>
                </Pressable>
              ) : null}
              {imp.status === 'processing' ? (
                <ActivityIndicator size="small" color={Accent} />
              ) : (
                <Pressable onPress={() => dismiss(imp)} hitSlop={8} accessibilityRole="button" accessibilityLabel="Dismiss">
                  <ThemedText type="small" themeColor="textSecondary">
                    ✕
                  </ThemedText>
                </Pressable>
              )}
            </View>
            {canReport ? report : null}
            </View>
          );
        }
        const pending = pendingIndexes(imp);
        return (
          <Card key={imp.id} style={{ gap: Spacing.two }}>
            <View style={styles.head}>
              <View style={{ flex: 1, gap: 2 }}>
                <ThemedText type="smallBold">
                  {imp.source === 'file'
                    ? `From your file: ${sourceName(imp)}`
                    : imp.source === 'link'
                      ? `From ${imp.fromEmail ? 'your link' : 'your screenshots'}: ${sourceName(imp)}`
                      : `From your email: ${imp.subject || 'Forwarded booking'}`}
                  {imp.source === 'link' && /^https?:\/\//.test(imp.fromEmail) ? (
                    <>
                      {' '}
                      <ThemedText type="smallBold" onPress={() => openExternal(imp.fromEmail)} style={{ color: Accent }} accessibilityRole="link">
                        Open ↗
                      </ThemedText>
                    </>
                  ) : null}
                </ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  {(imp.summary || `${pending.length} ${imp.source === 'link' ? 'place' : 'plan'}${pending.length === 1 ? '' : 's'} found`).replace(/\.$/, '')}
                  {imp.files.length && imp.source === 'email' ? ` · ${fileCount(imp)} saved` : ''}. {imp.source === 'link' ? 'Check them, then add the ones you like to Ideas.' : 'Check them, then add.'}
                  {imp.files[0]?.renamedFrom ? ` Renamed from “${imp.files[0].renamedFrom}”.` : ''}
                </ThemedText>
              </View>
              {imp.source === 'email' && !reported.includes(imp.id) ? (
                <Pressable onPress={() => setReporting(reporting === imp.id ? null : imp.id)} hitSlop={8} accessibilityRole="button">
                  <ThemedText type="small" themeColor="textSecondary">
                    Something wrong?
                  </ThemedText>
                </Pressable>
              ) : null}
              <Pressable onPress={() => dismiss(imp)} hitSlop={8} accessibilityRole="button">
                <ThemedText type="small" themeColor="textSecondary">
                  {busy === `${imp.id}:x` ? 'Dismissing…' : 'Dismiss'}
                </ThemedText>
              </Pressable>
            </View>
            {imp.source === 'email' ? report : null}
            {pending.map((n) => {
              const e = imp.items[n];
              const input = emailItemInput(e);
              const item: ItineraryItem = { ...input, id: `email-${imp.id}-${n}`, tripId: imp.tripId ?? '', createdBy: user.id };
              const cost = emailItemCost(e);
              const already = existing.some(
                (i) =>
                  (!!input.details.confirmation && i.details.confirmation === input.details.confirmation && i.day === input.day) ||
                  (i.title.trim().toLowerCase() === item.title.toLowerCase() && (i.day ?? null) === (item.day ?? null)),
              );
              const key = `${imp.id}:${n}`;
              return (
                <View key={key} style={{ gap: Spacing.one }}>
                  <ItemRow item={item} cost={cost ? { ...cost, perPerson: false, itemId: item.id, tripId: item.tripId } : undefined} />
                  <View style={styles.actions}>
                    <ThemedText type="small" themeColor="textSecondary" style={{ flex: 1 }}>
                      {imp.source === 'link' ? (item.details.location ? `Goes to Ideas · ${item.details.location}` : 'Goes to Ideas') : item.day ? formatDay(item.day) : 'No date found'}
                      {(e.files ?? []).length ? ` · ${(e.files ?? []).length === 1 ? (imp.source === 'file' ? 'file goes on this plan' : 'ticket attached') : `${e.files.length} files attached`}` : ''}
                      {already ? ' · looks like it’s already on the trip' : ''}
                    </ThemedText>
                    <Pressable
                      onPress={() => run(key + 's', async () => onChange(await skipFromImport(imp, n), imp.id))}
                      disabled={!!busy}
                      hitSlop={6}
                      accessibilityRole="button">
                      <ThemedText type="small" themeColor="textSecondary">
                        Skip
                      </ThemedText>
                    </Pressable>
                    <Pressable
                      onPress={() => run(key, async () => onChange(await addFromImport(imp, [n]), imp.id))}
                      disabled={!!busy}
                      hitSlop={6}
                      accessibilityRole="button">
                      <ThemedText type="small" style={{ color: Accent, fontWeight: '700' }}>
                        {busy === key ? 'Adding…' : '+ Add'}
                      </ThemedText>
                    </Pressable>
                  </View>
                </View>
              );
            })}
            {pending.length > 1 ? (
              <View style={{ alignSelf: 'flex-start' }}>
                <Button
                  label={busy === `${imp.id}:all` ? 'Adding…' : `Add all ${pending.length}${imp.source === 'link' ? ' to Ideas' : ''}`}
                  disabled={!!busy}
                  onPress={() => run(`${imp.id}:all`, async () => onChange(await addFromImport(imp, pending), imp.id))}
                />
              </View>
            ) : null}
          </Card>
        );
      })}
      <ErrorText message={error} />
    </View>
  );
}

/** Trip settings: the trip's own email address, and how forwarding works. Explorer and up (EMAIL_IMPORT_PLANS). */
export function EmailInboxCard({ trip, user }: { trip: Trip; user: User }) {
  const paid = EMAIL_IMPORT_PLANS.includes(user.plan);
  const [address, setAddress] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [senders, setSenders] = useState<string[]>([]);
  useEffect(() => {
    if (!paid) return;
    let live = true;
    void loadSenderEmails().then((list) => live && setSenders(list.filter((e) => e.verified).map((e) => e.email)));
    return () => {
      live = false;
    };
  }, [paid]);

  useEffect(() => {
    if (!paid) return;
    let live = true;
    tripInboxAddress(trip.id, trip.title)
      .then((a) => live && setAddress(a))
      .catch((e) => live && setError(e instanceof Error ? e.message : 'Couldn’t load the address.'));
    return () => {
      live = false;
    };
  }, [paid, trip.id, trip.title]);

  const copy = async (text: string) => {
    if (await copyText(text)) {
      setCopied(text);
      setTimeout(() => setCopied(null), 2000);
    }
  };
  const reset = async () => {
    setConfirmReset(false);
    try {
      setAddress(await tripInboxAddress(trip.id, trip.title, true));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Couldn’t make a new address.');
    }
  };

  return (
    <Card style={{ gap: Spacing.two }}>
      <ThemedText type="smallBold">Add plans by email</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        Forward flight, hotel, tour and ticket confirmations to this trip&apos;s address. We read them with AI, save their PDFs and photos to the trip, and show the plans
        at the top of the itinerary for you to check and add. Each email uses a few Travel credits.
      </ThemedText>
      {!paid ? (
        <ThemedText type="small">
          Comes with Explorer and Jetsetter.{' '}
          <Link href="/pricing" style={{ color: Accent, fontWeight: '700' }}>
            See plans
          </Link>
        </ThemedText>
      ) : (
        <>
          <CopyField
            label="This trip's address"
            value={address}
            copied={copied === address}
            onCopy={() => address && copy(address)}
            extra={{ icon: 'refresh', label: 'Get a new address', text: 'New address', onPress: () => setConfirmReset(true) }}
          />
          <ThemedText type="small" themeColor="textSecondary">
            Forward from {user.email || 'the email you sign in with'}
            {senders.length ? ` or ${senders.join(', ')}` : ''}. We only read mail from the emails of people planning this trip, and co-planners can forward from theirs.{' '}
            <Link href="/settings/account" style={{ color: Accent, fontWeight: '700' }}>
              {senders.length ? 'Manage emails' : 'Add another email'}
            </Link>
          </ThemedText>
          <CopyField label="Any trip" value={PLANS_ADDRESS} copied={copied === PLANS_ADDRESS} onCopy={() => copy(PLANS_ADDRESS)} />
          <ThemedText type="small" themeColor="textSecondary">
            Send a booking here and we&apos;ll file it in your trip whose dates fit, or start a new one.
          </ThemedText>
          {confirmReset ? (
            <View style={{ gap: Spacing.two }}>
              <ThemedText type="small">Make a new address for this trip? The old one stops working, so update anything that forwards to it.</ThemedText>
              <Row style={{ alignItems: 'center' }}>
                <Button label="Yes, new address" size="sm" variant="danger" onPress={reset} />
                <Button label="Cancel" size="sm" variant="tertiary" onPress={() => setConfirmReset(false)} />
              </Row>
            </View>
          ) : null}
        </>
      )}
      <ErrorText message={error} />
    </Card>
  );
}

/** An address in a box that reads as something to copy, with a Copy button. */
export function CopyField({
  label,
  value,
  copied,
  onCopy,
  extra,
}: {
  label: string;
  value: string | null;
  copied: boolean;
  onCopy: () => void;
  /** A small icon link on the label line (e.g. refresh for a new address), with a tooltip. */
  extra?: { icon: LineIconName; label: string; text?: string; onPress: () => void };
}) {
  const theme = useTheme();
  return (
    <View style={{ gap: Spacing.one }}>
      <View style={styles.copyLabelRow}>
        <ThemedText type="small" themeColor="textSecondary" style={{ flexShrink: 1 }}>
          {label}
        </ThemedText>
        {extra ? (
          <Pressable
            onPress={extra.onPress}
            accessibilityRole="button"
            accessibilityLabel={extra.label}
            // @ts-expect-error title is a web-only prop that react-native-web passes to the DOM
            title={extra.label}
            hitSlop={6}
            style={({ pressed }) => [styles.copyExtra, { opacity: pressed ? 0.6 : 1 }]}>
            <LineIcon name={extra.icon} color={theme.textSecondary} size={13} />
            {extra.text ? (
              <ThemedText type="small" themeColor="textSecondary">
                {extra.text}
              </ThemedText>
            ) : null}
          </Pressable>
        ) : null}
      </View>
      <View style={[styles.copyBox, { borderColor: theme.backgroundSelected, backgroundColor: theme.background }]}>
        {/* One line, cut with … : people copy it rather than type it. */}
        <ThemedText selectable numberOfLines={1} style={styles.copyText}>
          {value ?? 'Loading…'}
        </ThemedText>
        <Pressable
          onPress={onCopy}
          disabled={!value}
          accessibilityRole="button"
          accessibilityLabel={`Copy ${label}`}
          style={({ pressed }) => [styles.copyBtn, { backgroundColor: copied ? Accent : theme.backgroundSelected, opacity: pressed ? 0.8 : 1 }]}>
          <ThemedText type="smallBold" style={copied ? { color: '#ffffff' } : undefined}>
            {copied ? '✓ Copied' : 'Copy'}
          </ThemedText>
        </Pressable>
      </View>
    </View>
  );
}

/**
 * Settings: extra emails someone forwards bookings from (up to 2), each confirmed with a code we email to it.
 * Without one, email import only reads mail from their sign-in email.
 */
export function SenderEmails({ user }: { user: User }) {
  const theme = useTheme();
  const [list, setList] = useState<SenderEmail[] | null>(null);
  const [email, setEmail] = useState('');
  const [codeFor, setCodeFor] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);

  const reload = () => loadSenderEmails().then(setList);
  useEffect(() => {
    let live = true;
    void loadSenderEmails().then((l) => live && setList(l));
    return () => {
      live = false;
    };
  }, []);

  const run = async (key: string, work: () => Promise<void>) => {
    setBusy(key);
    setError(null);
    setNote(null);
    try {
      await work();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong.');
    } finally {
      setBusy(null);
    }
  };
  const send = (address: string) =>
    run(`send:${address}`, async () => {
      await sendSenderCode(address);
      setCodeFor(address.trim().toLowerCase());
      setCode('');
      setEmail('');
      setNote(`We sent a 6-digit code to ${address.trim().toLowerCase()}.`);
      await reload();
    });
  const verify = () =>
    run('verify', async () => {
      if (!codeFor) return;
      if (await verifySenderEmail(codeFor, code)) {
        setNote(`${codeFor} is confirmed. Bookings you forward from it now work.`);
        setCodeFor(null);
        setCode('');
        await reload();
      } else setError('That code isn’t right. Check the email and try again.');
    });
  const remove = (e: SenderEmail) =>
    run(`remove:${e.id}`, async () => {
      await removeSenderEmail(e.id);
      if (codeFor === e.email) setCodeFor(null);
      await reload();
    });

  const room = (list?.length ?? 0) < MAX_SENDER_EMAILS;
  const input = [styles.input, { borderColor: theme.backgroundSelected, color: theme.text }];
  return (
    <View style={{ gap: Spacing.two }}>
      <ThemedText type="small" themeColor="textSecondary">
        Forwarding bookings to a trip works from {user.email || 'your sign-in email'}. Add up to {MAX_SENDER_EMAILS} more, like a work or personal address.
      </ThemedText>
      {list?.map((e) => (
        <View key={e.id} style={styles.senderRow}>
          <ThemedText style={{ flex: 1 }} numberOfLines={1}>
            {e.email}
          </ThemedText>
          {e.verified ? (
            <ThemedText type="small" style={{ color: Accent, fontWeight: '700' }}>
              ✓ Confirmed
            </ThemedText>
          ) : (
            <Pressable onPress={() => setCodeFor(e.email)} hitSlop={6} accessibilityRole="button">
              <ThemedText type="small" style={{ color: Accent, fontWeight: '700' }}>
                Enter code
              </ThemedText>
            </Pressable>
          )}
          <Pressable onPress={() => remove(e)} disabled={!!busy} hitSlop={6} accessibilityRole="button" accessibilityLabel={`Remove ${e.email}`}>
            <ThemedText type="small" themeColor="textSecondary">
              Remove
            </ThemedText>
          </Pressable>
        </View>
      ))}
      {codeFor ? (
        <View style={{ gap: Spacing.two }}>
          <ThemedText type="small">Code sent to {codeFor}</ThemedText>
          <Row style={{ alignItems: 'center' }}>
            <TextInput
              value={code}
              onChangeText={(t) => setCode(t.replace(/\D/g, '').slice(0, 6))}
              placeholder="123456"
              placeholderTextColor={theme.textSecondary}
              keyboardType="number-pad"
              autoComplete="one-time-code"
              onSubmitEditing={verify}
              style={[input, { width: 120, letterSpacing: 4, fontFamily: Fonts.mono }]}
            />
            <Button label={busy === 'verify' ? 'Checking…' : 'Confirm'} onPress={verify} disabled={code.length !== 6 || !!busy} />
            <Pressable onPress={() => send(codeFor)} disabled={!!busy} hitSlop={6} accessibilityRole="button">
              <ThemedText type="small" themeColor="textSecondary">
                {busy === `send:${codeFor}` ? 'Sending…' : 'Send again'}
              </ThemedText>
            </Pressable>
          </Row>
        </View>
      ) : null}
      {room && list !== null ? (
        <Row style={{ alignItems: 'center' }}>
          <TextInput
            value={email}
            onChangeText={setEmail}
            placeholder="you@work.com"
            placeholderTextColor={theme.textSecondary}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            maxLength={254}
            onSubmitEditing={() => email.trim() && send(email)}
            style={[input, { flex: 1, minWidth: 180 }]}
          />
          <Button label={busy?.startsWith('send:') ? 'Sending…' : 'Send code'} onPress={() => send(email)} disabled={!email.trim() || !!busy} />
        </Row>
      ) : null}
      {note ? (
        <ThemedText type="small" themeColor="textSecondary">
          {note}
        </ThemedText>
      ) : null}
      <ErrorText message={error} />
    </View>
  );
}

/**
 * "Something wrong?" under a forwarded email's card: a line about what the AI missed or got wrong. It goes to
 * Admin → Reliability with the email's subject and status, so misreads can be fixed in the reading rules.
 */
function ReportProblem({ imp, open, done, onOpen, onSent }: { imp: EmailImport; open: boolean; done: boolean; onOpen: () => void; onSent: () => void }) {
  const theme = useTheme();
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (done) {
    return (
      <ThemedText type="small" themeColor="textSecondary" style={{ paddingHorizontal: Spacing.one }}>
        Thanks. We’ll look at what went wrong with this email.
      </ThemedText>
    );
  }
  if (!open) return null;
  const send = async () => {
    setBusy(true);
    setError(null);
    try {
      await reportImportProblem(imp.id, text);
      setText('');
      onSent();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'That didn’t send.');
    } finally {
      setBusy(false);
    }
  };
  return (
    <View style={{ gap: Spacing.two }}>
      <Row style={{ flexWrap: 'wrap' }}>
        <TextInput
          value={text}
          onChangeText={setText}
          placeholder={imp.status === 'ready' ? 'What did we get wrong? (wrong date, missing hotel…)' : 'What was in it? (a flight, a hotel…)'}
          placeholderTextColor={theme.textSecondary}
          maxLength={500}
          accessibilityLabel="What went wrong"
          onSubmitEditing={send}
          style={[styles.input, { flex: 1, minWidth: 200, color: theme.text, borderColor: theme.backgroundSelected }]}
        />
        <Button label={busy ? 'Sending…' : 'Send'} variant="secondary" onPress={send} disabled={busy} />
        <Pressable onPress={onOpen} hitSlop={8} accessibilityRole="button">
          <ThemedText type="small" themeColor="textSecondary">
            Cancel
          </ThemedText>
        </Pressable>
      </Row>
      <ErrorText message={error} />
    </View>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.three },
  actions: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, paddingHorizontal: Spacing.one },
  notice: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, borderWidth: 1, borderRadius: 12, paddingVertical: Spacing.two, paddingHorizontal: Spacing.three },
  copyBox: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, borderWidth: 1, borderRadius: 10, paddingLeft: Spacing.three, padding: 4 },
  // minWidth 0 + one line keep a long address from pushing the Copy button off a phone screen.
  copyText: { flex: 1, minWidth: 0, fontFamily: Fonts.mono, fontSize: 14 },
  copyLabelRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.two },
  copyExtra: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  copyBtn: { borderRadius: 7, paddingVertical: 6, paddingHorizontal: Spacing.three },
  senderRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  input: { borderWidth: 1, borderRadius: Spacing.two, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two, fontSize: 16 },
});
