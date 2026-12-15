import { Link } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { CopyField } from '@/components/email-import';
import { ThemedText } from '@/components/themed-text';
import { Button, Card, ErrorText, Row } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatDay } from '@/lib/dates';
import { STATEMENT_PLANS } from '@/lib/plans';
import { copyText } from '@/lib/share';
import { EMAIL_OVERDRAFT, gmailStatementQuery, STATEMENT_SENDERS } from '@/lib/statement-senders';
import type { User } from '@/lib/types';
import { creditsOwed, loadWalletEmails, walletInboxAddress, type WalletEmail } from '@/lib/wallet-statements';

export const STATEMENT_GUIDE = '/rewards/learn/statement-emails';

/** One line for an email that came in for the Wallet. */
function emailLine(e: WalletEmail): string {
  switch (e.status) {
    case 'processing':
      return 'Reading this statement…';
    case 'done':
      return e.statements.length ? `Updated ${e.summary}` : e.gmail ? 'Gmail forwarding confirmation' : 'Done';
    case 'not_travel':
      return e.summary.startsWith('Skipped')
        ? `Skipped “${e.subject || 'an email'}”: no balance in it, so no credits used`
        : `No balance found in “${e.subject || 'an email'}”`;
    case 'no_credits':
      return `Not read: out of Travel credits. Top up and it’ll work next time`;
    case 'needs_plan':
      return 'Not read: balances from email come with Explorer and up';
    case 'rejected':
      return `Skipped mail from ${e.fromEmail}: ${e.summary.toLowerCase() || 'not a rewards program'}`;
    default:
      return 'Something went wrong reading this email. It’ll work with the next statement.';
  }
}

/**
 * The Wallet's "Update balances by email" card: the private address to forward statements to, the Gmail
 * filter text, Gmail's confirmation code when it arrives, and what recent statements changed.
 * Explorer and up (STATEMENT_PLANS); everyone else sees what it does and where to get it.
 */
export function WalletStatements({ user, ids }: { user: User; ids: string[] }) {
  const theme = useTheme();
  const on = STATEMENT_PLANS.includes(user.plan);
  const [address, setAddress] = useState<string | null>(null);
  const [emails, setEmails] = useState<WalletEmail[]>([]);
  const [owed, setOwed] = useState(0);
  const [copied, setCopied] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [open, setOpen] = useState(false);
  // Just the programs in the Wallet, or every program when it's empty; only subjects that statements use.
  const mine = STATEMENT_SENDERS.filter((x) => ids.includes(x.id)).map((x) => x.id);
  const filter = gmailStatementQuery(mine.length ? mine : undefined);

  useEffect(() => {
    if (!on || !open) return;
    let live = true;
    walletInboxAddress()
      .then((a) => live && setAddress(a))
      .catch((e) => live && setError(e instanceof Error ? e.message : 'Couldn’t load your address.'));
    void loadWalletEmails().then((list) => live && setEmails(list));
    void creditsOwed().then((n) => live && setOwed(n));
    return () => {
      live = false;
    };
  }, [on, open]);

  const copy = async (text: string) => {
    if (await copyText(text)) {
      setCopied(text);
      setTimeout(() => setCopied(null), 2000);
    }
  };
  const reset = async () => {
    setConfirmReset(false);
    try {
      setAddress(await walletInboxAddress(true));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Couldn’t make a new address.');
    }
  };

  // Gmail's code, while it's fresh (loadWalletEmails keeps it a day): shown big, since Gmail won't forward until it's typed in.
  const gmail = emails.find((e) => e.gmail)?.gmail ?? null;
  const recent = emails.filter((e) => !e.gmail).slice(0, 4);

  return (
    <Card style={{ gap: Spacing.two }}>
      <Pressable onPress={() => setOpen(!open)} accessibilityRole="button" accessibilityState={{ expanded: open }} style={styles.head}>
        <View style={{ flex: 1, gap: 2 }}>
          <ThemedText type="smallBold">✉️ Update balances by email</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            Set up a mail filter once and your statements keep these balances up to date.
          </ThemedText>
        </View>
        <ThemedText type="smallBold" style={{ color: Accent }}>
          {open ? 'Hide' : 'Set up'}
        </ThemedText>
      </Pressable>
      {!open ? null : !on ? (
        <ThemedText type="small">
          Comes with Explorer and up. Typing balances in stays free.{' '}
          <Link href="/pricing" style={{ color: Accent, fontWeight: '700' }}>
            See plans
          </Link>
          {'  ·  '}
          <Link href={STATEMENT_GUIDE as never} style={{ color: Accent, fontWeight: '700' }}>
            How it works
          </Link>
        </ThemedText>
      ) : (
        <>
          <ThemedText type="small" themeColor="textSecondary">
            Your email passes statements on to your Wallet address. We read only the balance, status and expiry, and don&apos;t keep the email. Mail without a balance
            is skipped for free; a statement uses a few Travel credits.
          </ThemedText>
          {gmail ? (
            <View style={[styles.notice, { borderColor: Accent }]}>
              <ThemedText type="smallBold">Gmail confirmation code{gmail.code ? `: ${gmail.code}` : ''}</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                Gmail{gmail.account ? ` (${gmail.account})` : ''} wants to check it can forward to your Wallet address. Type this code into Gmail&apos;s Forwarding settings and click
                Verify, then make the filter.
              </ThemedText>
            </View>
          ) : null}
          <CopyField label="Your Wallet address" value={address} copied={!!address && copied === address} onCopy={() => address && copy(address)} />
          <CopyField label={mine.length ? 'Gmail filter for your programs’ statements' : 'Gmail filter for statements'} value={filter} copied={copied === filter} onCopy={() => copy(filter)} />
          <Link href={STATEMENT_GUIDE as never}>
            <ThemedText type="small" style={{ color: Accent, fontWeight: '700' }}>
              How to set up the filter in Gmail, Outlook or Apple Mail →
            </ThemedText>
          </Link>
          {owed > 0 ? (
            <ThemedText type="small">
              You&apos;re {owed.toLocaleString('en-US')} Travel credits below zero from reading emails (we allow up to {EMAIL_OVERDRAFT}). They come off your next credits.{' '}
              <Link href="/account/billing?show=credits" style={{ color: Accent, fontWeight: '700' }}>
                Top up
              </Link>
            </ThemedText>
          ) : null}
          {recent.length ? (
            <View style={{ gap: Spacing.one }}>
              <ThemedText type="small" themeColor="textSecondary">
                Recent statements
              </ThemedText>
              {recent.map((e) => (
                <View key={e.id} style={[styles.line, { borderColor: theme.backgroundSelected }]}>
                  <ThemedText type="small" themeColor="textSecondary" style={styles.date}>
                    {formatDay(e.createdAt)}
                  </ThemedText>
                  <ThemedText type="small" style={{ flex: 1 }}>
                    {emailLine(e)}
                  </ThemedText>
                </View>
              ))}
            </View>
          ) : null}
          {confirmReset ? (
            <View style={{ gap: Spacing.two }}>
              <ThemedText type="small">Make a new Wallet address? The old one stops working, so change your mail filter to the new one.</ThemedText>
              <Row style={{ alignItems: 'center' }}>
                <Button label="Yes, new address" variant="danger" onPress={reset} />
                <Button label="Cancel" variant="secondary" onPress={() => setConfirmReset(false)} />
              </Row>
            </View>
          ) : (
            <View style={{ alignSelf: 'flex-start' }}>
              <Button label="Get a new address" variant="tertiary" size="sm" onPress={() => setConfirmReset(true)} />
            </View>
          )}
        </>
      )}
      <ErrorText message={error} />
    </Card>
  );
}

/** "Updated from email · Dec 1" under a balance a statement set. */
export function FromEmailNote({ asOf }: { asOf?: string }) {
  if (!asOf) return null;
  return (
    <ThemedText type="small" themeColor="textSecondary">
      ✉️ Balance updated from email · {formatDay(asOf)}
    </ThemedText>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  notice: { borderWidth: 1, borderRadius: 12, padding: Spacing.three, gap: Spacing.one },
  line: { flexDirection: 'row', gap: Spacing.three, paddingVertical: 6, borderTopWidth: StyleSheet.hairlineWidth },
  date: { width: 110 },
});
