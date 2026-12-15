import { useState } from 'react';
import { TextInput, View } from 'react-native';

import { Action, Tag } from '@/components/admin-ui';
import { ThemedText } from '@/components/themed-text';
import { Card, Chip, ErrorText } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { useTheme } from '@/hooks/use-theme';
import { adminDeleteTestPayment, adminPayments, adminRecordPayment, formatMoney, PAYMENT_STATUS, type Payment, type PaymentKind } from '@/lib/payments';

/**
 * Admin → Users → a person: their payments (what they see in Billing history), and a way to record a test
 * payment (to try receipts) or a manual one (paid some other way). Recording never changes plan or credits:
 * use Plan and Give credits for that.
 */
export function AdminPayments({ userId }: { userId: string }) {
  const theme = useTheme();
  const [rows, setRows] = useState<Payment[]>([]);
  const [version, setVersion] = useState(0);
  const { error } = useLoad(() => adminPayments(userId).then(setRows), `payments:${userId}:${version}`);
  const [kind, setKind] = useState<PaymentKind>('credits');
  const [desc, setDesc] = useState('');
  const [dollars, setDollars] = useState('');
  const [test, setTest] = useState(true);
  const [saveError, setSaveError] = useState<string | null>(null);

  const record = async () => {
    const cents = Math.round(Number(dollars) * 100);
    if (!desc.trim()) return setSaveError('Add what it was for, e.g. "Travel credits: 25,000".');
    if (!(cents >= 0) || dollars.trim() === '') return setSaveError('Enter the amount in dollars, e.g. 10 or 19.00.');
    setSaveError(null);
    try {
      await adminRecordPayment(userId, { kind, description: desc.trim(), cents, test });
      setDesc('');
      setDollars('');
      setVersion((v) => v + 1);
    } catch (e) {
      setSaveError((e as Error).message);
    }
  };

  const input = { borderWidth: 1, borderRadius: 8, borderColor: theme.backgroundSelected, color: theme.text, paddingHorizontal: Spacing.two, paddingVertical: 6 } as const;

  return (
    <Card style={{ gap: Spacing.two }}>
      <ThemedText type="smallBold">Payments</ThemedText>
      <ErrorText message={error} />
      {!error && !rows.length ? (
        <ThemedText type="small" themeColor="textSecondary">
          No payments.
        </ThemedText>
      ) : null}
      {rows.map((p) => (
        <View key={p.id} style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.two, flexWrap: 'wrap' }}>
          <ThemedText type="small" themeColor="textSecondary">
            {new Date(p.created_at).toLocaleDateString()}
          </ThemedText>
          <ThemedText type="small" style={{ flexShrink: 1 }}>
            {p.description}
          </ThemedText>
          <ThemedText type="smallBold">{formatMoney(p.amount_cents, p.currency)}</ThemedText>
          <Tag label={p.provider === 'test' ? 'Test' : p.provider} tone={p.provider === 'test' ? 'danger' : undefined} />
          {p.status !== 'paid' ? <Tag label={PAYMENT_STATUS[p.status]} /> : null}
          {p.provider === 'test' ? (
            <Action
              label="Delete"
              tone="danger"
              confirm="Delete?"
              onPress={async () => {
                await adminDeleteTestPayment(p.id);
                setVersion((v) => v + 1);
              }}
            />
          ) : null}
        </View>
      ))}

      <ThemedText type="small" themeColor="textSecondary" style={{ marginTop: Spacing.two }}>
        Record a payment. Test ones show &quot;no money was charged&quot; on the receipt and can be deleted. This never changes their plan or credits.
      </ThemedText>
      <View style={{ flexDirection: 'row', gap: Spacing.one, flexWrap: 'wrap' }}>
        {(['credits', 'plan', 'business'] as PaymentKind[]).map((k) => (
          <Chip key={k} label={k === 'credits' ? 'Credit pack' : k === 'plan' ? 'Plan' : 'Business listing'} selected={kind === k} onPress={() => setKind(k)} />
        ))}
        <Chip label="Test" selected={test} onPress={() => setTest(true)} />
        <Chip label="Real (paid another way)" selected={!test} onPress={() => setTest(false)} />
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two, alignItems: 'center' }}>
        <TextInput
          value={desc}
          onChangeText={setDesc}
          maxLength={200}
          placeholder="What for, e.g. Traveller plan, 1 year"
          placeholderTextColor={theme.textSecondary}
          accessibilityLabel="What the payment was for"
          style={[input, { flexGrow: 1, minWidth: 220 }]}
        />
        <TextInput
          value={dollars}
          onChangeText={(t) => setDollars(t.replace(/[^\d.]/g, ''))}
          placeholder="$ amount"
          placeholderTextColor={theme.textSecondary}
          inputMode="decimal"
          accessibilityLabel="Amount in dollars"
          style={[input, { width: 110 }]}
        />
        <Action label="Record payment" tone="accent" onPress={record} />
      </View>
      <ErrorText message={saveError} />
    </Card>
  );
}
