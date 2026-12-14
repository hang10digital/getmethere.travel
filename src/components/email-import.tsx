import { Link } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { ItemRow } from '@/components/item-row';
import { ThemedText } from '@/components/themed-text';
import { Button, Card, ErrorText, Row } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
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
  skipFromImport,
  tripInboxAddress,
  type EmailImport,
} from '@/lib/email-import';
import { copyText } from '@/lib/share';
import type { ItineraryItem, Trip, User } from '@/lib/types';

/** What an import that can't be added says, in one line. */
const NOTICE: Partial<Record<EmailImport['status'], (imp: EmailImport) => string>> = {
  processing: () => 'Reading this email…',
  not_travel: (i) => `No booking found in this email${i.files.length ? `. Its ${fileCount(i)} ${i.files.length === 1 ? 'is' : 'are'} in Files` : ''}.`,
  no_credits: (i) => `Not read: you're out of AI credits${i.files.length ? `. Its ${fileCount(i)} ${i.files.length === 1 ? 'is' : 'are'} in Files` : ''}.`,
  needs_plan: (i) => `Reading booking emails comes with paid plans${i.files.length ? `. Its ${fileCount(i)} ${i.files.length === 1 ? 'is' : 'are'} in Files` : ''}.`,
  failed: () => 'Something went wrong reading this email. Try forwarding it again.',
  rejected: (i) => `Not added: ${i.fromEmail} isn't the account email of anyone planning this trip. Forward it from the email you sign in with.`,
};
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
  const shown = imports.filter((i) => (i.status === 'ready' && pendingIndexes(i).length) || NOTICE[i.status]);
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
        if (imp.status !== 'ready') {
          return (
            <View key={imp.id} style={[styles.notice, { borderColor: theme.backgroundSelected }]}>
              <ThemedText type="small" themeColor="textSecondary" style={{ flex: 1 }}>
                <ThemedText type="smallBold">{imp.subject || 'Forwarded email'}</ThemedText> · {NOTICE[imp.status]!(imp)}
              </ThemedText>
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
          );
        }
        const pending = pendingIndexes(imp);
        return (
          <Card key={imp.id} style={{ gap: Spacing.two }}>
            <View style={styles.head}>
              <View style={{ flex: 1, gap: 2 }}>
                <ThemedText type="smallBold">From your email: {imp.subject || 'Forwarded booking'}</ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  {imp.summary || `${pending.length} plan${pending.length === 1 ? '' : 's'} found`}
                  {imp.files.length ? ` · ${fileCount(imp)} saved` : ''}. Check them, then add.
                </ThemedText>
              </View>
              <Pressable onPress={() => dismiss(imp)} hitSlop={8} accessibilityRole="button">
                <ThemedText type="small" themeColor="textSecondary">
                  {busy === `${imp.id}:x` ? 'Dismissing…' : 'Dismiss'}
                </ThemedText>
              </Pressable>
            </View>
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
                      {item.day ? formatDay(item.day) : 'No date found'}
                      {(e.files ?? []).length ? ` · ${(e.files ?? []).length === 1 ? 'ticket attached' : `${e.files.length} files attached`}` : ''}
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
                  label={busy === `${imp.id}:all` ? 'Adding…' : `Add all ${pending.length}`}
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

/** Trip settings: the trip's own email address, and how forwarding works. Paid plans only. */
export function EmailInboxCard({ trip, user }: { trip: Trip; user: User }) {
  const paid = EMAIL_IMPORT_PLANS.includes(user.plan);
  const [address, setAddress] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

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
    if (!confirmReset) return setConfirmReset(true);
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
        at the top of the itinerary for you to check and add. Each email uses a few AI credits.
      </ThemedText>
      {!paid ? (
        <ThemedText type="small">
          Comes with paid plans.{' '}
          <Link href="/pricing" style={{ color: Accent, fontWeight: '700' }}>
            See plans
          </Link>
        </ThemedText>
      ) : (
        <>
          <View style={styles.address}>
            <ThemedText selectable style={{ flex: 1, fontWeight: '600' }}>
              {address ?? 'Loading…'}
            </ThemedText>
            {address ? (
              <Pressable onPress={() => copy(address)} hitSlop={8} accessibilityRole="button">
                <ThemedText type="small" style={{ color: Accent, fontWeight: '700' }}>
                  {copied === address ? 'Copied' : 'Copy'}
                </ThemedText>
              </Pressable>
            ) : null}
          </View>
          <ThemedText type="small" themeColor="textSecondary">
            Send from {user.email || 'the email you sign in with'}: we only read mail from the account email of people planning this trip. Co-planners can forward to the
            same address from theirs.
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            For any trip, you can also forward to{' '}
            <ThemedText type="small" style={{ fontWeight: '600' }} selectable>
              {PLANS_ADDRESS}
            </ThemedText>{' '}
            and we&apos;ll file it in the trip whose dates fit, or start a new one.{' '}
            <ThemedText type="small" style={{ color: Accent, fontWeight: '700' }} onPress={() => copy(PLANS_ADDRESS)}>
              {copied === PLANS_ADDRESS ? 'Copied' : 'Copy'}
            </ThemedText>
          </ThemedText>
          <Row style={{ alignItems: 'center' }}>
            <Pressable onPress={reset} hitSlop={6} accessibilityRole="button">
              <ThemedText type="small" themeColor="textSecondary">
                {confirmReset ? 'Tap again: the old address will stop working' : 'Get a new address'}
              </ThemedText>
            </Pressable>
          </Row>
        </>
      )}
      <ErrorText message={error} />
    </Card>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.three },
  actions: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, paddingHorizontal: Spacing.one },
  notice: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, borderWidth: 1, borderRadius: 12, paddingVertical: Spacing.two, paddingHorizontal: Spacing.three },
  address: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
});
