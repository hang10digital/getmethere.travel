import { router, useLocalSearchParams, type Href } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { ArticleColumns, articleStyles, Faq, GlanceBox, PointList, Rich, Steps, type ArticleSection, type GlanceFact } from '@/components/article-ui';
import { CheatSheet, CurrencyConverter } from '@/components/currency-ui';
import { BackLink } from '@/components/hero-top';
import { LineIcon } from '@/components/line-icon';
import { heading, ThemedText } from '@/components/themed-text';
import { Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { currencyName } from '@/lib/currency';
import { usePageMeta } from '@/lib/page-meta';
import { usePrefs } from '@/lib/prefs';

/**
 * /how-to/currency: the currency converter, a tool on the How-tos tab (the articles live at /how-to/<id>).
 * Free daily rates through our cached /api/rates route (src/lib/currency.ts). `?from=EUR&to=USD&amount=50`
 * presets it, e.g. from a trip's money card; the page keeps the URL in step so it can be shared.
 */

const CODE = /^[A-Z]{3}$/;
const code = (v: string | undefined) => (v && CODE.test(v.toUpperCase()) ? v.toUpperCase() : undefined);

const GLANCE: GlanceFact[] = [
  { icon: 'refresh', label: 'Updated', value: 'Every weekday' },
  { icon: 'globe', label: 'Currencies', value: '160+' },
  { icon: 'banknote', label: 'Rate type', value: 'Mid-market' },
  { icon: 'wifi', label: 'Offline', value: 'Last rates kept' },
];

const STEPS = [
  { title: 'Type the amount', text: 'The price on the menu, the taxi fare, or what is in your wallet.' },
  { title: 'Pick both currencies', text: 'Search by code, name or country: “yen”, “THB” or “Mexico” all work. Tap the arrows to swap them.' },
  { title: 'Keep the cheat sheet', text: 'The everyday amounts table below is worth a screenshot before you go, for quick sums at the till.' },
];

const TIPS = [
  '**Always pay in the local currency.** When a card machine or ATM offers to charge you in your own currency, say no: that “dynamic currency conversion” often costs 3 to 8% more than your bank’s rate.',
  '**Use a card with no foreign transaction fee.** Many cards add about 3% to every purchase abroad. Ours are compared in [Credit cards](/rewards/cards).',
  '**Skip airport exchange desks.** Their rates are usually the worst in town. An ATM at the airport, from a real bank, is almost always cheaper.',
  '**Take out cash in bigger, fewer withdrawals.** ATM fees are often per withdrawal, so one larger amount beats several small ones.',
  '**These are mid-market rates.** Your bank or card will be a little worse, usually 0 to 3%. Exchange desks can be 5 to 15% worse.',
];

const FAQ = [
  { q: 'Where do the rates come from?', a: 'The European Central Bank’s daily reference rates for about 30 major currencies, and ExchangeRate-API for the rest. Both update once a day on working days.' },
  { q: 'Why is my bank’s rate different?', a: 'Banks and card networks add a margin on top of the mid-market rate, and some add a foreign transaction fee too. The rate here is the fair middle price to compare them against.' },
  { q: 'Does it work without signal?', a: 'Yes, once you have opened it. The last rates are kept on your device and the page says which day they are from.' },
];

export default function CurrencyConverterScreen() {
  const params = useLocalSearchParams<{ from?: string; to?: string; amount?: string }>();
  const prefs = usePrefs();
  const theme = useTheme();
  const width = useWindowDimensions().width;
  const home = prefs.currency || 'USD';
  const [state, setState] = useState(() => {
    const to = code(params.to) ?? home;
    const from = code(params.from) ?? (to === 'EUR' ? 'USD' : 'EUR');
    return { from, to, amount: params.amount?.replace(/[^\d.,]/g, '').slice(0, 12) || '100' };
  });
  usePageMeta({
    title: 'Currency converter',
    description: 'Convert 160+ currencies with today’s mid-market rates, plus an everyday amounts cheat sheet for your trip and tips to avoid bad exchange rates.',
  });

  const change = (next: { from?: string; to?: string; amount?: string }) => {
    const s = { ...state, ...next };
    setState(s);
    router.setParams({ from: s.from, to: s.to, amount: s.amount || undefined });
  };
  // The cheat sheet puts "their money" on the left: whichever side isn't the viewer's own currency.
  const local = state.from === home ? state.to : state.from;
  const mine = local === state.from ? state.to : state.from;

  // Phones get the converter straight under the title; the reading layout follows.
  const wide = width >= 1000;
  const tool = <CurrencyConverter from={state.from} to={state.to} amount={state.amount} onChange={change} />;
  const sections: ArticleSection[] = [
    ...(wide ? [{ id: 'tool', heading: '', body: tool }] : []),
    ...(wide ? [] : [{ id: 'glance', heading: '', body: <GlanceBox facts={GLANCE} twoUp={width >= 500} /> }]),
    ...(local !== mine
      ? [
          {
            id: 'everyday-amounts',
            heading: `Everyday amounts: ${currencyName(local)}`,
            body: <CheatSheet home={mine} local={local} />,
          },
        ]
      : []),
    { id: 'how-to-use-it', heading: 'How to use it', body: <Steps items={STEPS} /> },
    { id: 'pay-less-abroad', heading: 'Pay less abroad', body: <PointList items={TIPS} icon="banknote" /> },
    { id: 'questions', heading: 'Questions', body: <Faq items={FAQ} /> },
  ];

  return (
    <Screen>
      <BackLink parent={{ label: 'How-tos', href: '/how-to' as Href }} title="Currency converter" />
      <View style={styles.head}>
        <View style={[styles.disc, width < 600 && styles.discSmall, { backgroundColor: theme.backgroundElement }]}>
          <LineIcon name="banknote" color={Accent} size={width < 600 ? 20 : 26} />
        </View>
        <View style={{ gap: 2, flexShrink: 1 }}>
          <ThemedText style={[styles.kicker, { color: theme.textSecondary }]}>Travel tool</ThemedText>
          <ThemedText {...heading(1)} type="title" style={width < 600 ? styles.titleSmall : undefined}>
            Currency converter
          </ThemedText>
        </View>
      </View>

      {wide ? null : tool}
      <ArticleColumns
        intro={<Rich text="What things really cost on your trip, in money you think in. Today’s rates for 160+ currencies, a cheat sheet of everyday amounts, and how to avoid paying over the odds when you swap money." style={articleStyles.dek} />}
        glance={wide ? GLANCE : undefined}
        sections={sections}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  disc: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  discSmall: { width: 44, height: 44, borderRadius: 22 },
  titleSmall: { fontSize: 32, lineHeight: 38 },
  kicker: { fontSize: 13, lineHeight: 16, fontWeight: '700', letterSpacing: 0.6, textTransform: 'uppercase' },
});
