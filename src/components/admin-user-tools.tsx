import { useState } from 'react';
import { Platform, TextInput, View } from 'react-native';

import { Action, Tag } from '@/components/admin-ui';
import { Pill } from '@/components/explore-ui';
import { ThemedText } from '@/components/themed-text';
import { Card, ErrorText, Row } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { useTheme } from '@/hooks/use-theme';
import { formatDate } from '@/lib/admin';
import {
  cancelSubscription,
  changeUserEmail,
  changeUserName,
  confirmUserEmail,
  endPlanGrant,
  grantPlan,
  loadPlanGrant,
  loadStripeUser,
  refundCharge,
  resendInvite,
  sendPasswordReset,
  type LinkResult,
  type PlanGrant,
  type StripeUser,
} from '@/lib/admin-tools';
import { LIMITS } from '@/lib/limits';
import { formatMoney } from '@/lib/payments';
import { PLANS, planById } from '@/lib/plans';
import type { PlanId } from '@/lib/types';

function useInput() {
  const theme = useTheme();
  return {
    borderWidth: 1,
    borderRadius: 8,
    borderColor: theme.backgroundSelected,
    backgroundColor: theme.background,
    color: theme.text,
    paddingHorizontal: Spacing.two,
    paddingVertical: 6,
    fontSize: 14,
    minWidth: 220,
  } as const;
}

async function copy(text: string) {
  if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.clipboard) await navigator.clipboard.writeText(text);
}

/** Email, name, password reset, invite again, confirm email. */
export function AccountDetailsCard({
  user,
  onChanged,
}: {
  user: { id: string; email: string; name: string | null; email_confirmed_at: string | null; last_sign_in_at: string | null };
  onChanged: () => void;
}) {
  const theme = useTheme();
  const input = useInput();
  const [email, setEmail] = useState(user.email);
  const [name, setName] = useState(user.name ?? '');
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [link, setLink] = useState<LinkResult | null>(null);
  const [copied, setCopied] = useState(false);

  const run = (what: string, fn: () => Promise<unknown>) => async () => {
    setError(null);
    setDone(null);
    setLink(null);
    try {
      const r = await fn();
      if (r && typeof r === 'object' && 'emailed' in r) {
        const lr = r as LinkResult;
        setLink(lr);
        setDone(lr.emailed ? `${what}: emailed to ${user.email}.` : lr.notes[0] ?? `${what}: link below.`);
      } else {
        setDone(`${what}.`);
        onChanged();
      }
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const neverIn = !user.last_sign_in_at;
  return (
    <Card style={{ gap: Spacing.two }}>
      <ThemedText type="smallBold">Sign-in and contact</ThemedText>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.two, flexWrap: 'wrap' }}>
        <ThemedText type="small" style={{ width: 52 }}>
          Email
        </ThemedText>
        <TextInput value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" maxLength={254} accessibilityLabel="Email" style={input} />
        {email.trim().toLowerCase() !== user.email.toLowerCase() ? (
          <Action label="Save email" tone="accent" confirm="Tap again: they sign in with the new one" onPress={run('Email changed', () => changeUserEmail(user.id, email.trim()))} />
        ) : null}
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.two, flexWrap: 'wrap' }}>
        <ThemedText type="small" style={{ width: 52 }}>
          Name
        </ThemedText>
        <TextInput value={name} onChangeText={setName} maxLength={LIMITS.name} placeholder="No name" placeholderTextColor={theme.textSecondary} accessibilityLabel="Name" style={input} />
        {name.trim() && name.trim() !== (user.name ?? '') ? <Action label="Save name" tone="accent" onPress={run('Name changed', () => changeUserName(user.id, name.trim()))} /> : null}
      </View>
      <Row>
        <Action label="Send password reset" onPress={run('Password reset', () => sendPasswordReset(user.id))} />
        {neverIn ? <Action label="Send invite again" onPress={run('Invite', () => resendInvite(user.id))} /> : null}
        {!user.email_confirmed_at ? <Action label="Mark email confirmed" tone="accent" onPress={run('Email marked confirmed', () => confirmUserEmail(user.id))} /> : null}
      </Row>
      {done ? (
        <ThemedText type="small" themeColor="textSecondary">
          {done}
        </ThemedText>
      ) : null}
      {link?.link ? (
        <View style={{ gap: Spacing.one }}>
          <ThemedText type="small" selectable numberOfLines={2} themeColor="textSecondary">
            {link.link}
          </ThemedText>
          <Row>
            <Action label={copied ? 'Copied' : 'Copy link'} tone="accent" onPress={() => copy(link.link!).then(() => setCopied(true))} />
          </Row>
        </View>
      ) : null}
      <ErrorText message={error} />
    </Card>
  );
}

const inDays = (n: number) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);
const QUICK: { label: string; days: number }[] = [
  { label: '1 month', days: 30 },
  { label: '3 months', days: 91 },
  { label: '6 months', days: 182 },
  { label: '1 year', days: 365 },
];

/** "Explorer free until 1 March": the plan goes back by itself the day after (admin-tools.sql). */
export function PlanGrantCard({ userId, plan, onChanged }: { userId: string; plan: PlanId; onChanged: () => void }) {
  const input = useInput();
  const [version, setVersion] = useState(0);
  const [grant, setGrant] = useState<PlanGrant | null>(null);
  const { error: loadError } = useLoad(() => loadPlanGrant(userId).then(setGrant), `grant:${userId}:${version}`);
  const [pick, setPick] = useState<PlanId>(plan === 'free' ? 'explorer' : plan);
  const [until, setUntil] = useState(inDays(30));
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);

  const save = async () => {
    setError(null);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(until)) return setError('Write the date as YYYY-MM-DD.');
    try {
      await grantPlan(userId, pick, until, note.trim());
      setNote('');
      setVersion((v) => v + 1);
      onChanged();
    } catch (e) {
      setError((e as Error).message);
    }
  };

  return (
    <Card style={{ gap: Spacing.two }}>
      <ThemedText type="smallBold">Give a plan until a date</ThemedText>
      {grant ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.two, flexWrap: 'wrap' }}>
          <Tag label={`${planById(grant.plan).name} until ${formatDate(grant.until)}`} tone="accent" />
          <ThemedText type="small" themeColor="textSecondary" style={{ flexShrink: 1 }}>
            Then back to {planById(grant.revert_to).name}
            {grant.note ? ` · ${grant.note}` : ''}
            {grant.granted_by_name ? ` · by ${grant.granted_by_name}` : ''}
          </ThemedText>
          <Action
            label="End it now"
            tone="danger"
            confirm={`Tap again: back to ${planById(grant.revert_to).name}`}
            onPress={async () => {
              try {
                await endPlanGrant(userId);
                setVersion((v) => v + 1);
                onChanged();
              } catch (e) {
                setError((e as Error).message);
              }
            }}
          />
        </View>
      ) : (
        <ThemedText type="small" themeColor="textSecondary">
          For comps, testers and partners. The day after the last day they go back to the plan they had, unless they&apos;ve paid for a plan since.
        </ThemedText>
      )}
      <Row>
        {PLANS.filter((p) => p.id !== 'free').map((p) => (
          <Pill key={p.id} label={p.name} selected={pick === p.id} onPress={() => setPick(p.id)} />
        ))}
      </Row>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.two, flexWrap: 'wrap' }}>
        {QUICK.map((q) => (
          <Pill key={q.label} label={q.label} selected={until === inDays(q.days)} onPress={() => setUntil(inDays(q.days))} />
        ))}
        <TextInput value={until} onChangeText={setUntil} placeholder="YYYY-MM-DD" accessibilityLabel="Last day" style={{ ...input, minWidth: 120 }} />
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.two, flexWrap: 'wrap' }}>
        <TextInput value={note} onChangeText={setNote} placeholder="Why (only admins see this)" maxLength={200} accessibilityLabel="Why" style={input} />
        <Action label={grant ? 'Change it' : `Give ${planById(pick).name} until ${until}`} tone="accent" onPress={save} />
      </View>
      <ErrorText message={error ?? loadError} />
    </Card>
  );
}

/** Their Stripe charges and subscriptions, with refund and cancel. Says so plainly until Stripe is connected. */
export function StripeUserCard({ userId }: { userId: string }) {
  const input = useInput();
  const [version, setVersion] = useState(0);
  const [data, setData] = useState<StripeUser | null>(null);
  const { error: loadError, loading } = useLoad(() => loadStripeUser(userId).then(setData), `stripe:${userId}:${version}`);
  const [partial, setPartial] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);

  const act = (fn: () => Promise<unknown>) => async () => {
    setError(null);
    try {
      await fn();
      setVersion((v) => v + 1);
    } catch (e) {
      setError((e as Error).message);
    }
  };

  return (
    <Card style={{ gap: Spacing.two }}>
      <ThemedText type="smallBold">Stripe</ThemedText>
      {loading && !data ? (
        <ThemedText type="small" themeColor="textSecondary">
          Loading…
        </ThemedText>
      ) : data && !data.connected ? (
        <ThemedText type="small" themeColor="textSecondary">
          Stripe isn&apos;t connected yet. Once STRIPE_SECRET_KEY is in Vercel, their card payments and subscriptions show here, with Refund and Cancel.
        </ThemedText>
      ) : data?.connected ? (
        <>
          {!data.customers ? (
            <ThemedText type="small" themeColor="textSecondary">
              No Stripe customer with {data.email}.
            </ThemedText>
          ) : null}
          {data.subscriptions.map((s) => (
            <View key={s.id} style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.two, flexWrap: 'wrap' }}>
              <ThemedText type="small">{s.plan}</ThemedText>
              {s.amountCents != null ? (
                <ThemedText type="smallBold">
                  {formatMoney(s.amountCents)}
                  {s.interval ? ` / ${s.interval}` : ''}
                </ThemedText>
              ) : null}
              <Tag label={s.cancelling ? 'Ends at period end' : s.status} tone={s.status === 'active' && !s.cancelling ? 'accent' : undefined} />
              {s.renews ? (
                <ThemedText type="small" themeColor="textSecondary">
                  {s.cancelling ? 'Ends' : 'Renews'} {formatDate(s.renews)}
                </ThemedText>
              ) : null}
              {s.status === 'active' || s.status === 'trialing' ? (
                <>
                  {!s.cancelling ? <Action label="Cancel at period end" confirm="Tap again to cancel at period end" onPress={act(() => cancelSubscription(s.id, false))} /> : null}
                  <Action label="Cancel now" tone="danger" confirm="Tap again: ends today" onPress={act(() => cancelSubscription(s.id, true))} />
                </>
              ) : null}
            </View>
          ))}
          {data.charges.map((c) => {
            const left = c.amountCents - c.refundedCents;
            return (
              <View key={c.id} style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.two, flexWrap: 'wrap' }}>
                <ThemedText type="small" themeColor="textSecondary">
                  {formatDate(c.at)}
                </ThemedText>
                <ThemedText type="small" style={{ flexShrink: 1 }}>
                  {c.description ?? 'Payment'}
                </ThemedText>
                <ThemedText type="smallBold">{formatMoney(c.amountCents, c.currency)}</ThemedText>
                {c.card ? <Tag label={c.card} /> : null}
                {c.status !== 'succeeded' ? <Tag label={c.status === 'partly_refunded' ? `Refunded ${formatMoney(c.refundedCents, c.currency)}` : c.status} tone={c.status === 'failed' ? 'danger' : undefined} /> : null}
                {c.status === 'succeeded' || c.status === 'partly_refunded' ? (
                  <>
                    <Action label={`Refund ${formatMoney(left, c.currency)}`} tone="danger" confirm="Tap again to refund" onPress={act(() => refundCharge(c.id))} />
                    <TextInput
                      value={partial[c.id] ?? ''}
                      onChangeText={(v) => setPartial((p) => ({ ...p, [c.id]: v }))}
                      placeholder="or part, e.g. 5"
                      keyboardType="decimal-pad"
                      accessibilityLabel="Part refund amount"
                      style={{ ...input, minWidth: 110 }}
                    />
                    {partial[c.id] ? (
                      <Action
                        label={`Refund ${partial[c.id]}`}
                        tone="danger"
                        confirm="Tap again to refund"
                        onPress={act(async () => {
                          const cents = Math.round(Number(partial[c.id]) * 100);
                          if (!(cents > 0) || cents > left) throw new Error(`Enter up to ${formatMoney(left, c.currency)}.`);
                          await refundCharge(c.id, cents);
                          setPartial((p) => ({ ...p, [c.id]: '' }));
                        })}
                      />
                    ) : null}
                  </>
                ) : null}
              </View>
            );
          })}
          {data.customers && !data.charges.length && !data.subscriptions.length ? (
            <ThemedText type="small" themeColor="textSecondary">
              No card payments yet.
            </ThemedText>
          ) : null}
        </>
      ) : null}
      <ErrorText message={error ?? loadError} />
    </Card>
  );
}
