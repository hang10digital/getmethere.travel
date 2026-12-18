import { Link, Redirect, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Tag } from '@/components/pricing-ui';
import { ThemedText } from '@/components/themed-text';
import { Button, ErrorText, Screen } from '@/components/ui';
import { Accent, Danger, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { usePageMeta } from '@/lib/page-meta';
import { formatMoney, getPayment, type Payment } from '@/lib/payments';
import { printHtml } from '@/lib/print-html';
import { receiptHtml, receiptNumber, receiptRows, receiptTotals } from '@/lib/receipt';
import { selectAuthReady, selectCurrentUser, useStore } from '@/lib/store';

/** One receipt from Billing history, with Print / save as PDF. Only your own payments can be opened. */
export default function ReceiptScreen() {
  usePageMeta({ title: 'Receipt' });
  const theme = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const user = useStore(selectCurrentUser);
  const authReady = useStore(selectAuthReady);
  const [p, setP] = useState<Payment | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (!user || !id) return;
    let live = true;
    getPayment(id)
      .then((r) => live && setP(r))
      .catch(() => live && setP(null));
    return () => {
      live = false;
    };
  }, [user, id]);

  if (!authReady) return null;
  if (!user) return <Redirect href="/sign-in" />;

  const print = async () => {
    if (!p) return;
    setError(null);
    try {
      await printHtml(receiptHtml(p, { name: user.name, email: user.email }), `getmethere receipt ${receiptNumber(p)}`);
    } catch (e) {
      setError((e as Error).message);
    }
  };

  return (
    <Screen>
      <View style={styles.wrap}>
        <Link href="/settings/account" asChild>
          <Pressable hitSlop={8}>
            <ThemedText type="small" style={{ color: Accent }}>
              ← Plan & billing
            </ThemedText>
          </Pressable>
        </Link>
        {p === undefined ? (
          <ThemedText type="small" themeColor="textSecondary">
            Loading…
          </ThemedText>
        ) : p === null ? (
          <ThemedText themeColor="textSecondary">We couldn&apos;t find this receipt. It may belong to another account.</ThemedText>
        ) : (
          <View style={[styles.card, { borderColor: theme.backgroundSelected }]}>
            <View style={styles.top}>
              <View style={{ gap: 2 }}>
                <ThemedText type="subtitle">Receipt</ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  {receiptNumber(p)}
                </ThemedText>
              </View>
              <ThemedText style={styles.amount}>{formatMoney(p.amount_cents, p.currency)}</ThemedText>
            </View>
            {p.provider === 'test' ? (
              <View style={{ flexDirection: 'row' }}>
                <ThemedText type="smallBold" style={[styles.test, { color: Danger, borderColor: Danger }]}>
                  Test payment: no money was charged
                </ThemedText>
              </View>
            ) : null}

            <View style={[styles.item, { backgroundColor: theme.backgroundElement }]}>
              <ThemedText type="smallBold" style={{ flex: 1 }}>
                {p.description}
              </ThemedText>
              {p.kind === 'credits' ? <Tag label="Travel credits" /> : p.kind === 'business' ? <Tag label="Business listing" /> : <Tag label="Plan" />}
            </View>

            <View>
              <Row k="Billed to" v={user.email ? `${user.name} · ${user.email}` : user.name} />
              {receiptRows(p).map(([k, v]) => (
                <Row key={k} k={k} v={v} />
              ))}
            </View>
            <View style={[styles.totals, { borderColor: theme.backgroundSelected }]}>
              {receiptTotals(p).map(([k, v], i, a) => (
                <View key={k} style={styles.line}>
                  <ThemedText type={i === a.length - 1 || k === 'Total paid' ? 'smallBold' : 'small'} style={{ flex: 1 }}>
                    {k}
                  </ThemedText>
                  <ThemedText type={k === 'Total paid' ? 'smallBold' : 'small'}>{v}</ThemedText>
                </View>
              ))}
            </View>
            <View style={{ flexDirection: 'row', gap: Spacing.two, flexWrap: 'wrap' }}>
              <Button label="Print or save as PDF" onPress={print} />
              <Button label="Help with this payment" variant="secondary" onPress={() => router.push('/support/contact')} />
            </View>
            <ErrorText message={error} />
          </View>
        )}
      </View>
    </Screen>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  const theme = useTheme();
  return (
    <View style={[styles.line, styles.row, { borderColor: theme.backgroundElement }]}>
      <ThemedText type="small" themeColor="textSecondary" style={{ width: 150 }}>
        {k}
      </ThemedText>
      <ThemedText type="small" style={{ flex: 1 }}>
        {v}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { maxWidth: 640, width: '100%', alignSelf: 'center', gap: Spacing.three },
  card: { borderWidth: 1, borderRadius: 20, padding: Spacing.four, gap: Spacing.three },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: Spacing.three },
  amount: { fontSize: 30, lineHeight: 36, fontWeight: '700' },
  test: { borderWidth: 1, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 4 },
  item: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, borderRadius: 12, padding: Spacing.three },
  line: { flexDirection: 'row', alignItems: 'baseline', gap: Spacing.two },
  row: { paddingVertical: 8, borderBottomWidth: 1 },
  totals: { borderTopWidth: 1, paddingTop: Spacing.two, gap: 6 },
});
