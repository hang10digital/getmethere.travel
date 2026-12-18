import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import { Action, AdminNav, Stat, StatGrid, Tag } from '@/components/admin-ui';
import { ThemedText } from '@/components/themed-text';
import { Button, Card, ErrorText, Screen, Segmented } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { useTheme } from '@/hooks/use-theme';
import { formatDate } from '@/lib/admin';
import { downloadCsv, loadAllPayments, loadStripeRecent, refundCharge, today, toCsv, type RecordedPayment, type StripeRecent } from '@/lib/admin-tools';
import { formatMoney, PAYMENT_STATUS } from '@/lib/payments';

type View_ = 'recorded' | 'stripe';

/**
 * Admin → Payments: every payment we've recorded (what people see in Billing history: Stripe, Apple, Google,
 * manual and test), and Stripe's own list of charges with Refund. Both download as CSV. Stripe parts say so
 * plainly until STRIPE_SECRET_KEY is set.
 */
export default function AdminPayments() {
  const [view, setView] = useState<View_>('recorded');
  return (
    <Screen>
      <AdminNav title="Payments" intro="Money in and out. Refunds and cancelling a subscription are also on each person's page." />
      <Segmented<View_>
        options={[
          { value: 'recorded', label: 'Recorded payments' },
          { value: 'stripe', label: 'Stripe charges' },
        ]}
        value={view}
        onChange={setView}
        accessibilityLabel="Which payments"
      />
      {view === 'recorded' ? <Recorded /> : <StripeCharges />}
    </Screen>
  );
}

function Recorded() {
  const [rows, setRows] = useState<RecordedPayment[] | null>(null);
  const { error } = useLoad(() => loadAllPayments(2000).then(setRows), 'all-payments');
  const [csvError, setCsvError] = useState<string | null>(null);
  const real = (rows ?? []).filter((p) => p.provider !== 'test');
  const sum = (list: RecordedPayment[]) => list.reduce((n, p) => n + p.amount_cents - p.refunded_cents, 0);
  const since = (days: number) => real.filter((p) => Date.now() - Date.parse(p.created_at) < days * 86400000);
  const refunds = real.reduce((n, p) => n + p.refunded_cents, 0);

  const exportCsv = () => {
    setCsvError(null);
    try {
      downloadCsv(
        `getmethere-payments-${today()}.csv`,
        toCsv(
          ['Date', 'Receipt', 'Name', 'Email', 'What', 'Kind', 'Plan', 'Credits', 'Amount', 'Tax', 'Refunded', 'Currency', 'Status', 'Paid with', 'Reference'],
          (rows ?? []).map((p) => [
            p.created_at.slice(0, 10),
            `GMT-${String(p.receipt_no).padStart(6, '0')}`,
            p.user_name,
            p.user_email,
            p.description,
            p.kind,
            p.plan,
            p.credits,
            (p.amount_cents / 100).toFixed(2),
            (p.tax_cents / 100).toFixed(2),
            (p.refunded_cents / 100).toFixed(2),
            p.currency.toUpperCase(),
            p.status,
            p.provider,
            p.provider_ref,
          ]),
        ),
      );
    } catch (e) {
      setCsvError((e as Error).message);
    }
  };

  return (
    <>
      <StatGrid>
        <Stat label="Last 30 days" value={formatMoney(sum(since(30)))} note={`${since(30).length} ${since(30).length === 1 ? 'payment' : 'payments'}`} />
        <Stat label="This year" value={formatMoney(sum(since(365)))} note="last 365 days" />
        <Stat label="All time" value={formatMoney(sum(real))} note={`${real.length} ${real.length === 1 ? 'payment' : 'payments'}`} />
        <Stat label="Refunded" value={formatMoney(refunds)} />
      </StatGrid>
      <View style={{ flexDirection: 'row', gap: Spacing.two, alignItems: 'center' }}>
        <Button label="Download CSV" icon="↓" variant="secondary" onPress={exportCsv} disabled={!rows?.length} />
        <ThemedText type="small" themeColor="textSecondary">
          Test payments are left out of the totals but included in the file.
        </ThemedText>
      </View>
      <ErrorText message={error ?? csvError} />
      {rows && !rows.length ? (
        <Card>
          <ThemedText type="small" themeColor="textSecondary">
            No payments yet. Once Stripe checkout is live, each payment lands here and in the person&apos;s Billing history.
          </ThemedText>
        </Card>
      ) : null}
      <PaymentTable
        rows={(rows ?? []).map((p) => ({
          key: p.id,
          date: p.created_at,
          who: p.user_name || p.user_email || 'Deleted account',
          userId: p.user_id,
          what: p.description,
          amount: formatMoney(p.amount_cents, p.currency),
          tags: [p.provider === 'test' ? 'Test' : p.provider, ...(p.status !== 'paid' ? [PAYMENT_STATUS[p.status as keyof typeof PAYMENT_STATUS] ?? p.status] : [])],
        }))}
      />
    </>
  );
}

function StripeCharges() {
  const [data, setData] = useState<StripeRecent | null>(null);
  const [version, setVersion] = useState(0);
  const { error, loading } = useLoad(() => loadStripeRecent().then(setData), `stripe-recent:${version}`);
  const [actError, setActError] = useState<string | null>(null);

  if (loading && !data)
    return (
      <ThemedText type="small" themeColor="textSecondary">
        Loading…
      </ThemedText>
    );
  if (error) return <ErrorText message={error} />;
  if (!data?.connected)
    return (
      <Card style={{ gap: Spacing.two }}>
        <ThemedText type="smallBold">Stripe isn&apos;t connected yet</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          Add STRIPE_SECRET_KEY in Vercel (Stripe → Developers → API keys) and redeploy. This list then shows Stripe&apos;s last 100 charges with Refund, and each
          person&apos;s page shows their charges and subscriptions with Refund and Cancel. Admin → Status shows when it&apos;s on.
        </ThemedText>
      </Card>
    );

  const exportCsv = () => {
    try {
      downloadCsv(
        `getmethere-stripe-${today()}.csv`,
        toCsv(
          ['Date', 'Charge', 'Name', 'Email', 'Description', 'Amount', 'Refunded', 'Currency', 'Status', 'Card', 'Payment intent'],
          data.charges.map((c) => [c.at.slice(0, 10), c.id, c.name, c.email, c.description, (c.amountCents / 100).toFixed(2), (c.refundedCents / 100).toFixed(2), c.currency.toUpperCase(), c.status, c.card, c.paymentIntent]),
        ),
      );
    } catch (e) {
      setActError((e as Error).message);
    }
  };

  return (
    <>
      <View style={{ flexDirection: 'row', gap: Spacing.two, alignItems: 'center', flexWrap: 'wrap' }}>
        <Tag label={data.live ? 'Live mode' : 'Test mode'} tone={data.live ? 'accent' : 'danger'} />
        <Button label="Download CSV" icon="↓" variant="secondary" onPress={exportCsv} disabled={!data.charges.length} />
      </View>
      <ErrorText message={actError} />
      {!data.charges.length ? (
        <ThemedText type="small" themeColor="textSecondary">
          No charges yet.
        </ThemedText>
      ) : null}
      <PaymentTable
        rows={data.charges.map((c) => ({
          key: c.id,
          date: c.at,
          who: c.name || c.email || '–',
          what: c.description ?? 'Payment',
          amount: formatMoney(c.amountCents, c.currency),
          tags: [...(c.card ? [c.card] : []), ...(c.status !== 'succeeded' ? [c.status === 'partly_refunded' ? `Refunded ${formatMoney(c.refundedCents, c.currency)}` : c.status] : [])],
          action:
            c.status === 'succeeded' || c.status === 'partly_refunded' ? (
              <Action
                label="Refund"
                tone="danger"
                confirm={`Tap again: refund ${formatMoney(c.amountCents - c.refundedCents, c.currency)}`}
                onPress={async () => {
                  setActError(null);
                  try {
                    await refundCharge(c.id);
                    setVersion((v) => v + 1);
                  } catch (e) {
                    setActError((e as Error).message);
                  }
                }}
              />
            ) : undefined,
        }))}
      />
    </>
  );
}

function PaymentTable({ rows }: { rows: { key: string; date: string; who: string; userId?: string; what: string; amount: string; tags: string[]; action?: React.ReactNode }[] }) {
  const theme = useTheme();
  if (!rows.length) return null;
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
      <View style={{ minWidth: 760, width: '100%' }}>
        {rows.map((r) => (
          <View key={r.key} style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.three, paddingVertical: Spacing.two, borderBottomWidth: 1, borderColor: theme.backgroundElement }}>
            <ThemedText type="small" themeColor="textSecondary" style={{ width: 96 }}>
              {formatDate(r.date)}
            </ThemedText>
            {r.userId ? (
              <Pressable onPress={() => router.push(`/admin/users/${r.userId}`)} accessibilityRole="link" style={{ flex: 1.2 }}>
                <ThemedText type="smallBold" numberOfLines={1}>
                  {r.who}
                </ThemedText>
              </Pressable>
            ) : (
              <ThemedText type="smallBold" numberOfLines={1} style={{ flex: 1.2 }}>
                {r.who}
              </ThemedText>
            )}
            <ThemedText type="small" numberOfLines={1} style={{ flex: 2 }}>
              {r.what}
            </ThemedText>
            <ThemedText type="smallBold" style={{ width: 90, textAlign: 'right' }}>
              {r.amount}
            </ThemedText>
            <View style={{ flexDirection: 'row', gap: Spacing.one, width: 170, flexWrap: 'wrap' }}>
              {r.tags.map((t) => (
                <Tag key={t} label={t} tone={t === 'Test' ? 'danger' : undefined} />
              ))}
            </View>
            <View style={{ width: 70 }}>{r.action}</View>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}
