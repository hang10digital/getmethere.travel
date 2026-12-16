import { Link, router, type Href } from 'expo-router';
import { useMemo, useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, TextInput, useWindowDimensions, View } from 'react-native';

import { Answer, NumberField, parseAmount, pointsStyles, ToolCard } from '@/components/points-ui';
import { LineIcon } from '@/components/line-icon';
import { ThemedText } from '@/components/themed-text';
import { SideCard } from '@/components/trip-overview';
import { ToolLink } from '@/components/trip-tools';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import {
  availableCurrencies,
  convert,
  countriesUsing,
  currencyName,
  currencyPlace,
  everydayAmounts,
  formatCurrency,
  rateLine,
  ratesDayLabel,
  ratesSourceLine,
  searchCurrencies,
  unitLine,
  useRates,
  type Rates,
} from '@/lib/currency';

/**
 * The currency converter (src/lib/currency.ts) on screen: the full tool for /how-to/currency, the
 * everyday-amounts cheat sheet, and the small money card on trips abroad.
 */

export const converterHref = (from?: string, to?: string) =>
  `/how-to/currency${from && to ? `?from=${from}&to=${to}` : ''}` as Href;

/** "Rates from Mon, Dec 15 · European Central Bank reference rates", with the credit link the free source asks for. */
export function RatesNote({ rates, codes, short }: { rates: Rates; codes: string[]; short?: boolean }) {
  const theme = useTheme();
  const source = ratesSourceLine(rates, codes);
  const credit = source.startsWith('ExchangeRate');
  return (
    <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12, lineHeight: 17 }}>
      Rates from {ratesDayLabel(rates.date)}
      {short ? '' : ` · ${source.replace('ExchangeRate-API and ', '')}`}
      {!short && credit ? (
        <>
          {' · '}
          <ThemedText
            type="small"
            style={{ fontSize: 12, color: theme.textSecondary, textDecorationLine: 'underline' }}
            onPress={() => void Linking.openURL('https://www.exchangerate-api.com')}>
            Rates by Exchange Rate API
          </ThemedText>
        </>
      ) : null}
    </ThemedText>
  );
}

/** One currency: a pill with its code and name; tap to search all of them by code, name or country. */
export function CurrencyPicker({ label, value, onChange, codes }: { label: string; value: string; onChange: (c: string) => void; codes: string[] }) {
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const found = useMemo(() => (open ? searchCurrencies(q, codes) : []), [open, q, codes]);
  const pick = (c: string) => {
    onChange(c);
    setOpen(false);
    setQ('');
  };
  return (
    <View style={{ gap: 6, flexGrow: 1, flexBasis: 220, maxWidth: 360 }}>
      <ThemedText type="small" themeColor="textSecondary">
        {label}
      </ThemedText>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${currencyName(value)}. Change`}
        onPress={() => setOpen((o) => !o)}
        style={[styles.pick, { borderColor: open ? Accent : theme.backgroundSelected, backgroundColor: theme.background }]}>
        <ThemedText type="smallBold" style={{ fontSize: 16 }}>
          {value}
        </ThemedText>
        <ThemedText themeColor="textSecondary" style={{ flexShrink: 1, flexGrow: 1 }} numberOfLines={1}>
          {currencyName(value)}
        </ThemedText>
        <ThemedText themeColor="textSecondary">{open ? '▴' : '▾'}</ThemedText>
      </Pressable>
      {open ? (
        <View style={[styles.menu, { borderColor: theme.backgroundSelected, backgroundColor: theme.background }]}>
          <TextInput
            value={q}
            onChangeText={(t) => setQ(t.slice(0, 40))}
            autoFocus
            placeholder="Search: yen, THB, Mexico…"
            placeholderTextColor={theme.textSecondary}
            accessibilityLabel={`Search currencies for ${label}`}
            style={[styles.search, { color: theme.text, borderColor: theme.backgroundSelected }]}
            onSubmitEditing={() => found[0] && pick(found[0])}
          />
          <ScrollView style={{ maxHeight: 260 }} keyboardShouldPersistTaps="handled" nestedScrollEnabled>
            {found.length ? (
              found.slice(0, 60).map((c) => {
                const where = countriesUsing(c);
                return (
                  <Pressable
                    key={c}
                    onPress={() => pick(c)}
                    accessibilityRole="button"
                    accessibilityLabel={currencyName(c)}
                    style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [
                      styles.option,
                      (pressed || hovered || c === value) && { backgroundColor: theme.backgroundElement },
                    ]}>
                    <ThemedText type="smallBold" style={{ width: 42 }}>
                      {c}
                    </ThemedText>
                    <View style={{ flexShrink: 1 }}>
                      <ThemedText type="small" numberOfLines={1}>
                        {currencyName(c)}
                      </ThemedText>
                      {where.length > 1 || (where[0] && !currencyName(c).startsWith(where[0].split(' ')[0])) ? (
                        <ThemedText type="small" themeColor="textSecondary" numberOfLines={1} style={{ fontSize: 12 }}>
                          {where.length > 3 ? `${where.slice(0, 3).join(', ')} +${where.length - 3}` : where.join(', ')}
                        </ThemedText>
                      ) : null}
                    </View>
                  </Pressable>
                );
              })
            ) : (
              <ThemedText type="small" themeColor="textSecondary" style={{ padding: Spacing.two }}>
                No currency matches “{q}”.
              </ThemedText>
            )}
          </ScrollView>
        </View>
      ) : null}
    </View>
  );
}

/** The full converter: amount, from, swap, to, the answer, and both rates. */
export function CurrencyConverter({ from, to, amount, onChange }: { from: string; to: string; amount: string; onChange: (next: { from?: string; to?: string; amount?: string }) => void }) {
  const theme = useTheme();
  const { loading, rates } = useRates();
  if (!rates)
    return (
      <ToolCard title="Currency converter" note="Live mid-market rates, updated every day.">
        <ThemedText type="small" themeColor="textSecondary">
          {loading ? 'Getting today’s rates…' : 'We couldn’t get exchange rates just now. Check your connection and try again.'}
        </ThemedText>
      </ToolCard>
    );
  const codes = availableCurrencies(rates);
  const n = parseAmount(amount);
  const out = convert(rates, n, from, to);
  return (
    <ToolCard title="Currency converter" note="Mid-market rates: what banks trade at, before any card or exchange fees.">
      <View style={pointsStyles.fields}>
        <NumberField label="Amount" value={amount} onChange={(v) => onChange({ amount: v })} placeholder="100" width={150} />
      </View>
      <View style={styles.pair}>
        <CurrencyPicker label="From" value={from} codes={codes} onChange={(c) => onChange({ from: c })} />
        <Pressable
          onPress={() => onChange({ from: to, to: from })}
          accessibilityRole="button"
          accessibilityLabel="Swap currencies"
          hitSlop={8}
          style={({ pressed }) => [styles.swap, { borderColor: theme.backgroundSelected, backgroundColor: pressed ? theme.backgroundElement : theme.background }]}>
          <LineIcon name="swap" color={theme.text} size={18} />
        </Pressable>
        <CurrencyPicker label="To" value={to} codes={codes} onChange={(c) => onChange({ to: c })} />
      </View>
      {n > 0 && out !== null ? (
        <Answer big={`${formatCurrency(n, from, { exact: true })} = ${formatCurrency(out, to, { exact: true })}`} lines={[rateLine(rates, from, to), rateLine(rates, to, from)].filter((l): l is string => !!l)} />
      ) : (
        <ThemedText type="small" themeColor="textSecondary">
          {n > 0 ? 'We don’t have a rate for that currency today.' : 'Type an amount to convert it.'}
        </ThemedText>
      )}
      <RatesNote rates={rates} codes={[from, to]} />
    </ToolCard>
  );
}

/** Everyday amounts both ways, to screenshot before a trip: "฿100 = $2.85" and "$10 = ฿351". */
export function CheatSheet({ home, local }: { home: string; local: string }) {
  const theme = useTheme();
  const narrow = useWindowDimensions().width < 560;
  const { rates } = useRates();
  if (!rates || home === local || convert(rates, 1, home, local) === null) return null;
  const table = (a: string, b: string) => (
    <View style={[styles.sheet, { borderColor: theme.backgroundSelected }]}>
      <View style={[styles.sheetRow, { backgroundColor: theme.backgroundElement }]}>
        <ThemedText type="smallBold" style={styles.cell}>
          {a}
        </ThemedText>
        <ThemedText type="smallBold" style={[styles.cell, styles.right]}>
          {b}
        </ThemedText>
      </View>
      {everydayAmounts(rates, a).map((x, k) => (
        <View key={x} style={[styles.sheetRow, k % 2 ? { backgroundColor: theme.backgroundElement + '80' } : null]}>
          <ThemedText type="small" style={styles.cell}>
            {formatCurrency(x, a)}
          </ThemedText>
          <ThemedText type="small" style={[styles.cell, styles.right, { fontVariant: ['tabular-nums'] }]}>
            {formatCurrency(convert(rates, x, a, b) ?? 0, b, { exact: true })}
          </ThemedText>
        </View>
      ))}
    </View>
  );
  return (
    <View style={{ gap: Spacing.two }}>
      <View style={[styles.sheets, narrow && { flexDirection: 'column' }]}>
        {table(local, home)}
        {table(home, local)}
      </View>
      <RatesNote rates={rates} codes={[home, local]} short />
    </View>
  );
}

/**
 * Trips abroad: the local money against the viewer's own currency (their display preference). Wide
 * screens get a side card with a quick converter; phones a single line in the trip tools.
 */
export function TripMoney({ currencies, countries, home, compact }: { currencies: string[]; countries: string[]; home: string; compact?: boolean }) {
  const { rates } = useRates();
  const shown = rates ? currencies.filter((c) => convert(rates, 1, c, home) !== null).slice(0, 3) : [];
  if (!rates || !shown.length) return null;
  if (compact) {
    const c = shown[0];
    return (
      <ToolLink
        icon="banknote"
        label={unitLine(rates, c, home) ?? c}
        hint="Opens the currency converter"
        onPress={() => router.push(converterHref(c, home))}
      />
    );
  }
  return (
    <SideCard id="money" title={shown.length > 1 ? 'Local money' : `Money · ${currencyName(shown[0])}`}>
      <View style={{ gap: Spacing.three }}>
        {shown.map((c) => (
          <QuickConvert key={c} rates={rates} local={c} home={home} place={shown.length > 1 ? currencyPlace(c, countries) : undefined} />
        ))}
        <View style={styles.cardFoot}>
          <RatesNote rates={rates} codes={[home, ...shown]} short />
          <Link href={converterHref(shown[0], home)} asChild>
            <Pressable accessibilityRole="link" hitSlop={6}>
              <ThemedText type="small" style={{ color: Accent, fontWeight: '600' }}>
                Converter →
              </ThemedText>
            </Pressable>
          </Link>
        </View>
      </View>
    </SideCard>
  );
}

/** "€ [20] = $21.60" with the rate under it; typing either side works out the other. */
function QuickConvert({ rates, local, home, place }: { rates: Rates; local: string; home: string; place?: string }) {
  const theme = useTheme();
  const [side, setSide] = useState<'local' | 'home'>('local');
  const [text, setText] = useState('');
  const n = parseAmount(text);
  const other = n > 0 ? convert(rates, n, side === 'local' ? local : home, side === 'local' ? home : local) : null;
  const box = (code: string, mine: boolean) => (
    <View style={[styles.mini, { borderColor: mine ? Accent : theme.backgroundSelected, backgroundColor: theme.background }]}>
      <ThemedText type="small" themeColor="textSecondary" style={{ fontWeight: '700' }}>
        {code}
      </ThemedText>
      <TextInput
        value={mine ? text : other !== null ? String(Math.round(other * 100) / 100) : ''}
        onChangeText={(t) => {
          setSide(code === local ? 'local' : 'home');
          setText(t.replace(/[^\d.,]/g, '').slice(0, 12));
        }}
        inputMode="decimal"
        keyboardType="decimal-pad"
        placeholder={code === local ? '100' : formatCurrency(convert(rates, 100, local, home) ?? 0, home).replace(/[^\d.,]/g, '')}
        placeholderTextColor={theme.textSecondary}
        accessibilityLabel={`Amount in ${currencyName(code)}`}
        style={[styles.miniInput, { color: theme.text }]}
      />
    </View>
  );
  return (
    <View style={{ gap: 6 }}>
      {place ? <ThemedText type="smallBold">{place}</ThemedText> : null}
      <View style={styles.miniRow}>
        {box(local, side === 'local')}
        <ThemedText themeColor="textSecondary">=</ThemedText>
        {box(home, side === 'home')}
      </View>
      <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
        {[unitLine(rates, local, home), unitLine(rates, home, local)].filter(Boolean).join(' · ')}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  pick: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, height: 44 },
  menu: { borderWidth: 1, borderRadius: 12, padding: Spacing.two, gap: Spacing.two },
  search: { borderWidth: 1, borderRadius: 8, paddingHorizontal: 10, height: 38, fontSize: 15 },
  option: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, paddingHorizontal: Spacing.two, paddingVertical: 7, borderRadius: 8 },
  pair: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-start', gap: Spacing.three },
  swap: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, alignItems: 'center', justifyContent: 'center', marginTop: 24 },
  sheets: { flexDirection: 'row', gap: Spacing.three },
  sheet: { flex: 1, borderWidth: 1, borderRadius: 12, overflow: 'hidden' },
  sheetRow: { flexDirection: 'row', paddingHorizontal: Spacing.three, paddingVertical: 7 },
  cell: { flex: 1 },
  right: { textAlign: 'right' },
  cardFoot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.two, flexWrap: 'wrap' },
  miniRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  mini: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderRadius: 10, paddingHorizontal: 10, height: 40, minWidth: 0 },
  miniInput: { flex: 1, minWidth: 0, fontSize: 15, height: 38, outlineStyle: 'none' } as object,
});
