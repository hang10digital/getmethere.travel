import { useState } from 'react';
import { View } from 'react-native';

import { Callout, InfoTable, PointList } from '@/components/article-ui';
import { RatesNote } from '@/components/currency-ui';
import { ResourcesTabs } from '@/components/resources-tabs';
import { ThemedText } from '@/components/themed-text';
import { Stat, ToolPage } from '@/components/tool-page';
import { Chip, Field, Row, Screen } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { convert, currencyName, formatCurrency, POPULAR_CURRENCIES, useRates } from '@/lib/currency';
import { usePageMeta } from '@/lib/page-meta';
import { usePrefs } from '@/lib/prefs';

/**
 * The two defaults we use, from Visa's own consumer page "What is a foreign transaction fee?" (visa.com, read
 * 16 December 2026): issuers can add 1% to 3% to purchases abroad, and its worked example of paying in your own
 * currency at the till (dynamic currency conversion) costs $116 instead of $110, about 5.5% more. Everything
 * else here is the reader's own numbers; rates are today's mid-market rates from /api/rates.
 */
const PAYING_ABROAD_SOURCE = { name: 'Visa: What is a foreign transaction fee?', url: 'https://www.visa.com/en-us/personal/cards/what-is-a-foreign-transaction-fee', checked: '16 December 2026' };
const DEFAULT_FEE = '3';
const DEFAULT_DCC = '5.5';

const num = (s: string) => Math.max(0, Number(s.replace(',', '.').replace(/[^\d.]/g, '')) || 0);

/**
 * Resources → Tools → Paying abroad: what a purchase or cash withdrawal abroad really costs you, card with or without
 * a foreign transaction fee, paying in your own currency at the till, or cash from an ATM, side by side.
 */
export default function PayingAbroadTool() {
  usePageMeta({ title: 'Paying abroad: card fees, ATM fees and “pay in dollars?” compared', description: 'See what a purchase abroad really costs on a card with or without foreign transaction fees, if you pay in your own currency at the till, or with cash from an ATM.' });
  const home = usePrefs().currency || 'USD';
  const { rates, loading } = useRates();
  const [local, setLocal] = useState(home === 'EUR' ? 'GBP' : 'EUR');
  const [amount, setAmount] = useState('200');
  const [fee, setFee] = useState(DEFAULT_FEE);
  const [dcc, setDcc] = useState(DEFAULT_DCC);
  const [atmLocal, setAtmLocal] = useState('0');
  const [atmHome, setAtmHome] = useState('0');
  const a = num(amount);
  const base = rates ? convert(rates, a, local, home) : null;
  const atmExtra = rates ? (convert(rates, num(atmLocal), local, home) ?? 0) : 0;
  const money = (v: number) => formatCurrency(v, home);
  const rows =
    base !== null
      ? [
          { label: 'Card with no foreign transaction fee, paying in ' + local, cost: base },
          { label: `Card with a ${num(fee)}% foreign transaction fee`, cost: base * (1 + num(fee) / 100) },
          { label: `Paying in ${home} at the till (about ${num(dcc)}% worse rate)`, cost: base * (1 + num(dcc) / 100) },
          { label: `Cash from an ATM (your bank’s ${num(fee)}% fee and ATM fees)`, cost: (base + atmExtra) * (1 + num(fee) / 100) + num(atmHome) },
        ]
      : [];
  const best = rows.length ? Math.min(...rows.map((r) => r.cost)) : 0;
  const worst = rows.length ? Math.max(...rows.map((r) => r.cost)) : 0;
  const choices = [...new Set([local, ...POPULAR_CURRENCIES])].filter((c) => c !== home).slice(0, 12);
  return (
    <Screen>
      <ResourcesTabs active="tools" />
      <ToolPage
        title="Paying abroad"
        intro="What a purchase abroad really costs, by card, by cash, or paying in your own money."
        notes={
          <>
            <Callout kind="tip" title="Always say no to your own currency" text={`When a card machine or ATM asks “Pay in ${home}?”, choose ${currencyName(local)} (local currency). Your card’s rate is almost always better than the shop’s.`} />
            <ThemedText type="small" themeColor="textSecondary">
              Starting figures from {PAYING_ABROAD_SOURCE.name} (read {PAYING_ABROAD_SOURCE.checked}): card issuers can add 1% to 3% abroad, and its own pay-in-your-currency example costs about 5.5% more. Change them to match your card.
            </ThemedText>
            <PointList icon="link" items={['[Money abroad: cards, cash and fees](/how-to/money-abroad)', '[Cards with no foreign transaction fee](/how-to/no-foreign-fee-cards)', '[Currency converter](/how-to/currency)']} />
          </>
        }>
        <View style={{ gap: Spacing.two }}>
          <ThemedText type="smallBold">Their money</ThemedText>
          <Row style={{ gap: Spacing.two, flexWrap: 'wrap' }}>
            {choices.map((c) => (
              <Chip key={c} label={c} selected={c === local} onPress={() => setLocal(c)} />
            ))}
          </Row>
        </View>
        <Row style={{ gap: Spacing.three, flexWrap: 'wrap' }}>
          <View style={{ width: 160 }}>
            <Field label={`Price (${local})`} value={amount} onChangeText={setAmount} keyboardType="decimal-pad" maxLength={10} />
          </View>
          <View style={{ width: 160 }}>
            <Field label="Your card’s fee (%)" value={fee} onChangeText={setFee} keyboardType="decimal-pad" maxLength={4} />
          </View>
          <View style={{ width: 170 }}>
            <Field label="Till’s markup (%)" value={dcc} onChangeText={setDcc} keyboardType="decimal-pad" maxLength={4} />
          </View>
        </Row>
        <Row style={{ gap: Spacing.three, flexWrap: 'wrap' }}>
          <View style={{ width: 160 }}>
            <Field label={`ATM fee (${local})`} value={atmLocal} onChangeText={setAtmLocal} keyboardType="decimal-pad" maxLength={6} />
          </View>
          <View style={{ width: 250 }}>
            <Field label={`Your bank’s ATM fee (${home})`} value={atmHome} onChangeText={setAtmHome} keyboardType="decimal-pad" maxLength={6} />
          </View>
        </Row>
        {rows.length ? (
          <View style={{ gap: Spacing.three }}>
            <Row style={{ gap: Spacing.four, flexWrap: 'wrap' }}>
              <Stat big={money(best)} label="Cheapest way" />
              <Stat big={money(worst - best)} label="Extra you’d pay the worst way" />
            </Row>
            <InfoTable head={['How you pay', `Costs you (${home})`, 'Extra']} rows={rows.map((r) => [r.label, money(r.cost), r.cost - best < 0.005 ? 'Cheapest' : `+${money(r.cost - best)}`])} />
            {rates ? <RatesNote rates={rates} codes={[local, home]} short /> : null}
          </View>
        ) : (
          <ThemedText themeColor="textSecondary">{loading ? 'Loading today’s rates…' : 'Rates didn’t load just now. Try again in a minute.'}</ThemedText>
        )}
      </ToolPage>
    </Screen>
  );
}
