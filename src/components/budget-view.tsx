import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { Accent, AccentTint, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import {
  COMMON_CURRENCIES,
  costLabel,
  formatMoney,
  type ItemCost,
  saveTripBudget,
  setItemCost,
  summarize,
  type TripBudget,
  tripCurrency,
  useRates,
} from '@/lib/budget';
import { formatDay } from '@/lib/dates';
import { categoryOf, itemTime } from '@/lib/item-types';
import type { Category, ItineraryItem, Trip } from '@/lib/types';

import { ItemIcon } from './item-icon';
import { ThemedText } from './themed-text';
import { Chip } from './ui';

const LABELS: Record<Category, string> = { travel: 'Travel', stay: 'Stays', activity: 'Activities', other: 'Other' };

/**
 * What the trip costs: the total (and per person), how it splits across travel, stays and activities,
 * and every item with a price box, so filling in a budget is a quick pass down one list.
 * Only the trip's planners see this.
 */
export function BudgetView({
  trip,
  items,
  costs,
  budget,
  planners,
  missingTables,
  onOpen,
  onError,
}: {
  trip: Trip;
  items: ItineraryItem[];
  costs: ItemCost[];
  budget: TripBudget | null;
  /** How many people plan the trip: the default number of travellers. */
  planners: number;
  missingTables?: boolean;
  onOpen: (item: ItineraryItem) => void;
  onError: (message: string | null) => void;
}) {
  const theme = useTheme();
  const currency = tripCurrency(budget, costs);
  const travellers = budget?.travellers ?? Math.max(1, planners);
  const target = budget?.target ?? null;
  const needsRates = costs.some((c) => c.currency !== currency);
  const rates = useRates(currency, needsRates);
  const sum = summarize(items, costs, currency, travellers, rates);
  const [targetDraft, setTargetDraft] = useState<string | null>(null);

  const save = (patch: Partial<TripBudget>) =>
    saveTripBudget({ tripId: trip.id, currency, travellers, target, ...patch }).then(
      () => onError(null),
      (e: Error) => onError(e.message),
    );

  const ordered = [...items].sort((a, b) => `${a.day ?? '9999'}${itemTime(a)}`.localeCompare(`${b.day ?? '9999'}${itemTime(b)}`));
  const maxCat = Math.max(1, ...sum.byCategory.map((c) => c.total ?? 0));
  const totalText =
    sum.total !== null ? formatMoney(sum.total, currency) : sum.byCurrency.map((c) => formatMoney(c.amount, c.currency)).join(' + ');
  const spentShare = target && sum.total !== null ? Math.min(1, sum.total / target) : null;

  return (
    <View style={{ gap: Spacing.four }}>
      {missingTables ? (
        <View style={[styles.notice, { backgroundColor: theme.backgroundElement }]}>
          <ThemedText type="small">
            Prices need a quick database update before they can be saved: run budget.sql in the Supabase SQL Editor.
          </ThemedText>
        </View>
      ) : null}

      {/* The total, big and simple. */}
      <View style={[styles.hero, { backgroundColor: theme.backgroundElement }]}>
        <ThemedText type="small" themeColor="textSecondary" style={styles.kicker}>
          Trip cost
        </ThemedText>
        <ThemedText style={styles.total}>{sum.priced ? totalText : formatMoney(0, currency)}</ThemedText>
        {sum.priced && sum.total !== null && travellers > 1 ? (
          <ThemedText themeColor="textSecondary">
            {formatMoney(sum.total / travellers, currency)} per person · {travellers} travellers
          </ThemedText>
        ) : null}
        {target ? (
          <View style={{ gap: Spacing.one, marginTop: Spacing.two }}>
            <View style={[styles.bar, { backgroundColor: theme.backgroundSelected }]}>
              <View
                style={[styles.barFill, { width: `${(spentShare ?? 0) * 100}%`, backgroundColor: sum.total !== null && sum.total > target ? '#D93F3F' : Accent }]}
              />
            </View>
            <ThemedText type="small" themeColor="textSecondary">
              {sum.total === null
                ? `Budget ${formatMoney(target, currency)}`
                : sum.total > target
                  ? `${formatMoney(sum.total - target, currency)} over your ${formatMoney(target, currency)} budget`
                  : `${formatMoney(target - sum.total, currency)} left of ${formatMoney(target, currency)}`}
            </ThemedText>
          </View>
        ) : null}
        <ThemedText type="small" themeColor="textSecondary" style={{ marginTop: Spacing.one }}>
          {sum.priced
            ? `${sum.priced} of ${items.length} ${items.length === 1 ? 'item' : 'items'} priced`
            : 'Add prices below, or on any item, to see what the trip costs.'}
          {sum.converted && rates ? ` · other currencies at today's rates (${rates.date})` : ''}
          {sum.converted && !rates && sum.total === null ? ' · totals stay in each currency until rates load' : ''}
        </ThemedText>
      </View>

      {/* Where the money goes. */}
      {sum.priced ? (
        <View style={{ gap: Spacing.two }}>
          {sum.byCategory
            .filter((c) => c.count)
            .map((c) => (
              <View key={c.category} style={styles.catRow}>
                <ThemedText type="small" style={styles.catLabel}>
                  {categoryOf(c.category).icon} {LABELS[c.category]}
                </ThemedText>
                <View style={[styles.bar, styles.catBar, { backgroundColor: theme.backgroundElement }]}>
                  <View style={[styles.barFill, { width: `${((c.total ?? 0) / maxCat) * 100}%`, backgroundColor: Accent }]} />
                </View>
                <ThemedText type="smallBold" style={styles.catAmount}>
                  {c.total !== null ? formatMoney(c.total, currency) : '—'}
                </ThemedText>
              </View>
            ))}
        </View>
      ) : null}

      {/* Every item with a price box. */}
      <View>
        <ThemedText type="smallBold" style={{ fontSize: 16, marginBottom: Spacing.one }}>
          Prices
        </ThemedText>
        {ordered.map((item) => (
          <PriceRow
            key={item.id}
            item={item}
            cost={costs.find((c) => c.itemId === item.id)}
            currency={currency}
            onOpen={() => onOpen(item)}
            onError={onError}
          />
        ))}
        {ordered.length === 0 ? (
          <ThemedText themeColor="textSecondary">Nothing on the trip yet.</ThemedText>
        ) : null}
      </View>

      {/* Settings. */}
      <View style={[styles.settings, { borderColor: theme.backgroundSelected }]}>
        <View style={styles.setting}>
          <ThemedText type="smallBold">Show totals in</ThemedText>
          <View style={styles.chips}>
            {[...new Set([currency, ...COMMON_CURRENCIES])].map((c) => (
              <Chip key={c} label={c} selected={c === currency} onPress={() => save({ currency: c })} />
            ))}
          </View>
        </View>
        <View style={styles.setting}>
          <ThemedText type="smallBold">Travellers</ThemedText>
          <View style={styles.stepper}>
            <Step label="−" onPress={() => travellers > 1 && save({ travellers: travellers - 1 })} />
            <ThemedText type="smallBold" style={{ minWidth: 24, textAlign: 'center' }}>
              {travellers}
            </ThemedText>
            <Step label="+" onPress={() => travellers < 50 && save({ travellers: travellers + 1 })} />
            <ThemedText type="small" themeColor="textSecondary">
              Per-person prices count once for each.
            </ThemedText>
          </View>
        </View>
        <View style={styles.setting}>
          <ThemedText type="smallBold">Budget (optional)</ThemedText>
          <TextInput
            value={targetDraft ?? (target ? String(target) : '')}
            onChangeText={setTargetDraft}
            onBlur={() => {
              if (targetDraft === null) return;
              const n = Number(targetDraft.replace(/[^0-9.]/g, ''));
              setTargetDraft(null);
              void save({ target: targetDraft.trim() && n > 0 ? n : null });
            }}
            placeholder={`e.g. 5000 ${currency}`}
            placeholderTextColor={theme.textSecondary}
            keyboardType="decimal-pad"
            style={[styles.input, { color: theme.text, borderColor: theme.backgroundSelected, width: 180 }]}
          />
        </View>
      </View>
    </View>
  );
}

/** One item with its price, editable in place. Enter or leaving the box saves it; clearing it removes the price. */
function PriceRow({
  item,
  cost,
  currency,
  onOpen,
  onError,
}: {
  item: ItineraryItem;
  cost?: ItemCost;
  currency: string;
  onOpen: () => void;
  onError: (message: string | null) => void;
}) {
  const theme = useTheme();
  const [draft, setDraft] = useState<string | null>(null);
  const cur = cost?.currency ?? currency;
  const commit = () => {
    if (draft === null) return;
    const text = draft.replace(/[^0-9.]/g, '');
    setDraft(null);
    const amount = text ? Number(text) : null;
    if (amount === (cost?.amount ?? null)) return;
    setItemCost(item.tripId, item.id, amount === null || !Number.isFinite(amount) ? null : { amount, currency: cur, perPerson: cost?.perPerson ?? false }).then(
      () => onError(null),
      (e: Error) => onError(e.message),
    );
  };
  return (
    <View style={[styles.priceRow, { borderColor: theme.backgroundSelected }]}>
      <Pressable onPress={onOpen} style={styles.priceItem} accessibilityRole="button">
        <View style={[styles.icon, { backgroundColor: AccentTint }]}>
          <ItemIcon item={item} size={14} />
        </View>
        <View style={{ flex: 1 }}>
          <ThemedText type="small" numberOfLines={1} style={{ fontWeight: '600' }}>
            {item.title}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
            {item.day ? formatDay(item.day) : 'Idea'}
            {cost?.perPerson ? ` · ${costLabel(cost)}` : ''}
          </ThemedText>
        </View>
      </Pressable>
      <View style={styles.priceBox}>
        <ThemedText type="small" themeColor="textSecondary">
          {cur}
        </ThemedText>
        <TextInput
          value={draft ?? (cost ? String(cost.amount) : '')}
          onChangeText={setDraft}
          onBlur={commit}
          onSubmitEditing={commit}
          placeholder="—"
          placeholderTextColor={theme.textSecondary}
          keyboardType="decimal-pad"
          accessibilityLabel={`Price of ${item.title}`}
          style={[styles.input, styles.priceInput, { color: theme.text, borderColor: theme.backgroundSelected }]}
        />
      </View>
    </View>
  );
}

function Step({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={styles.step} accessibilityRole="button" accessibilityLabel={label === '+' ? 'More travellers' : 'Fewer travellers'}>
      <ThemedText type="smallBold" style={{ color: Accent, fontSize: 18 }}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  notice: { borderRadius: 12, padding: Spacing.three },
  hero: { borderRadius: 18, padding: Spacing.four, gap: 2 },
  kicker: { fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.6 },
  total: { fontSize: 40, lineHeight: 48, fontWeight: '800', fontVariant: ['tabular-nums'] },
  bar: { height: 6, borderRadius: 3, overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 3 },
  catRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  catLabel: { width: 120 },
  catBar: { flex: 1, height: 8 },
  catAmount: { width: 96, textAlign: 'right', fontVariant: ['tabular-nums'] },
  priceRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, paddingVertical: Spacing.two, borderBottomWidth: 1 },
  priceItem: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  icon: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  priceBox: { flexDirection: 'row', alignItems: 'center', gap: Spacing.one },
  input: { borderWidth: 1, borderRadius: 8, paddingHorizontal: Spacing.two, paddingVertical: Spacing.one + 2, fontSize: 15 },
  priceInput: { width: 96, textAlign: 'right', fontVariant: ['tabular-nums'] },
  settings: { borderTopWidth: 1, paddingTop: Spacing.three, gap: Spacing.three },
  setting: { gap: Spacing.one },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.one },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, flexWrap: 'wrap' },
  step: { width: 34, height: 34, borderRadius: 17, borderWidth: 1.5, borderColor: Accent, alignItems: 'center', justifyContent: 'center' },
});
